// AgriN advisory Edge Function — port of functions/src/advisory.ts.
// docs/migration-design.md §7: verify JWT -> load own diagnosis (ownership) ->
// rate limit -> Gemini advisory -> update advisory_text.
// Mocked weather is deliberately NOT used (design §7, §13 "stop pretending"):
// weather_context stays null, response weather is null.

import "@supabase/functions-js/edge-runtime.d.ts";
import {
  authFromRequest,
  callGemini,
  corsResponse,
  fail,
  httpError,
  loadOwnDiagnosis,
  ok,
  rateLimit,
  readJson,
  serviceClient,
} from "../_shared/agrin.ts";
import { MAX_ADVISORY_LENGTH } from "../_shared/validation.ts";
import { buildAdvisoryPrompt } from "../_shared/prompts.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return corsResponse();

  try {
    const { uid, token } = await authFromRequest(req);
    const body = await readJson(req);
    const diagnosisId = body.diagnosisId;
    if (!diagnosisId || typeof diagnosisId !== "string") {
      throw httpError("invalid-argument", "Missing diagnosisId.");
    }

    // Ownership + context first, so rate-limit slots aren't burned on foreign ids.
    const diagnosis = await loadOwnDiagnosis(uid, diagnosisId);
    const planted = diagnosis.crop || "crops";
    const issue = diagnosis.disease || "Unknown disease";

    await rateLimit(token, "advisory", 10);

    const prompt = buildAdvisoryPrompt(
      planted,
      diagnosis.location || "unknown",
      issue,
    );
    const advisoryText = await callGemini(prompt);
    if (
      !advisoryText ||
      advisoryText.length < 10 ||
      advisoryText.length > MAX_ADVISORY_LENGTH
    ) {
      throw httpError("internal", "The AI generated an empty or invalid advisory.");
    }

    const { data: updated, error: updateError } = await serviceClient()
      .from("diagnoses")
      .update({
        advisory_text: advisoryText,
        weather_context: null, // no fabricated weather
        updated_at: new Date().toISOString(),
      })
      .eq("id", diagnosisId)
      .eq("user_id", uid)
      .select("id")
      .maybeSingle();
    if (updateError || !updated) {
      throw httpError("internal", "Failed to save the advisory.");
    }

    return ok({
      status: "success",
      advisory: advisoryText,
      weather: null,
    });
  } catch (err) {
    return fail(err);
  }
});