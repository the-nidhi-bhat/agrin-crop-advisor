// AgriN diagnose Edge Function — port of functions/src/diagnose.ts.
// docs/migration-design.md §7: verify JWT -> rate limit -> image ownership ->
// download + magic-byte/size check -> Gemini vision (secret) -> pending->success/failed.

import "@supabase/functions-js/edge-runtime.d.ts";
import {
  authFromRequest,
  bytesToBase64,
  callGemini,
  corsResponse,
  downloadAndVerify,
  fail,
  httpError,
  ok,
  parseDiagnosisJson,
  rateLimit,
  readJson,
  serviceClient,
} from "../_shared/agrin.ts";
import {
  isOwnedImagePath,
  sanitizeCropName,
  sanitizeLocation,
} from "../_shared/validation.ts";
import { buildDiagnosisPrompt } from "../_shared/prompts.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return corsResponse();

  try {
    const { uid, token } = await authFromRequest(req);
    const body = await readJson(req);

    // Frontend sends imageUrl; schema names it image_path. Accept both.
    const imagePath = typeof body.imagePath === "string" ? body.imagePath : body.imageUrl;
    if (typeof imagePath !== "string" || !imagePath) {
      throw httpError("invalid-argument", "Missing or invalid imageUrl.");
    }
    if (!imagePath.startsWith(`${uid}/`)) {
      throw httpError(
        "permission-denied",
        "The imageUrl does not belong to the authenticated user.",
      );
    }
    if (!isOwnedImagePath(uid, imagePath)) {
      throw httpError("invalid-argument", "Invalid image path.");
    }

    const cropInput = typeof body.crop === "string" ? body.crop : body.cropType;
    const crop = sanitizeCropName(cropInput);
    if (!crop) throw httpError("invalid-argument", "Missing or invalid crop name.");
    const rawLocation = body.location;
    const safeLocation = rawLocation === undefined || rawLocation === null || rawLocation === ""
      ? "Unknown"
      : sanitizeLocation(rawLocation);
    if (!safeLocation) throw httpError("invalid-argument", "Invalid location.");

    // Rate limiting (5/hr) — transactional, server-side (design §8).
    await rateLimit(token, "diagnose", 5);

    const db = serviceClient();

    // LOG ATTEMPT EARLY — pending row so failures stay observable.
    const { data: inserted, error: insertError } = await db
      .from("diagnoses")
      .insert({
        user_id: uid,
        crop,
        image_path: imagePath,
        location: safeLocation,
        status: "pending",
      })
      .select("id")
      .single();
    if (insertError || !inserted) {
      throw httpError("internal", "Failed to record the diagnosis attempt.");
    }
    const diagnosisId = inserted.id;

    try {
      // Storage retrieval + re-verification (magic bytes + size) — belt and braces.
      const { bytes, mime } = await downloadAndVerify(token, uid, imagePath);

      const prompt = buildDiagnosisPrompt(crop, safeLocation);
      const raw = await callGemini(prompt, { mime, base64: bytesToBase64(bytes) });
      const result = parseDiagnosisJson(raw);

      const { data: updated, error: updateError } = await db
        .from("diagnoses")
        .update({
          status: "success",
          disease: result.disease,
          symptoms: result.symptoms,
          advisory_text: result.advisory,
          confidence: result.confidence,
          updated_at: new Date().toISOString(),
        })
        .eq("id", diagnosisId)
        .eq("user_id", uid)
        .select("id")
        .maybeSingle();
      if (updateError || !updated) {
        throw httpError("internal", "Failed to save the diagnosis result.");
      }

      return ok({
        id: diagnosisId,
        disease: result.disease,
        symptoms: result.symptoms,
        advisory: result.advisory,
        confidence: result.confidence,
      });
    } catch (err) {
      const { error: failureUpdateError } = await db
        .from("diagnoses")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", diagnosisId)
        .eq("user_id", uid);
      if (failureUpdateError) {
        console.error(JSON.stringify({ ev: "diagnosis_failure_status_update_failed" }));
      }
      throw err;
    }
  } catch (err) {
    return fail(err);
  }
});