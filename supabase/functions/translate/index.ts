// AgriN translate Edge Function — on-demand Hindi translation. English returns
// the stored advisory unchanged; other target languages are not supported.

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
} from "../_shared/agrin.ts";
import { MAX_ADVISORY_LENGTH } from "../_shared/validation.ts";
import { buildTranslationPrompt } from "../_shared/prompts.ts";

const NATIVE_NAMES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return corsResponse();

  try {
    const { uid, token } = await authFromRequest(req);
    const body = await readJson(req);
    const diagnosisId = body.diagnosisId;
    const language = body.language;

    if (!diagnosisId || typeof diagnosisId !== "string") {
      throw httpError("invalid-argument", "Missing diagnosisId.");
    }
    if (typeof language !== "string" || !Object.hasOwn(NATIVE_NAMES, language)) {
      throw httpError("invalid-argument", "Unsupported language.");
    }

    const diagnosis = await loadOwnDiagnosis(uid, diagnosisId);
    const advisoryText = diagnosis.advisory_text;
    if (!advisoryText || advisoryText.length > MAX_ADVISORY_LENGTH) {
      throw httpError(
        "failed-precondition",
        "Advisory text is missing or exceeds the supported size.",
      );
    }

    // English needs no translation and no Gemini call.
    if (language === "en") {
      return ok({ language, translatedText: advisoryText });
    }

    await rateLimit(token, "translate", 10);

    const target = NATIVE_NAMES[language];
    const prompt = buildTranslationPrompt(advisoryText, target);
    const translatedText = await callGemini(prompt);
    if (
      !translatedText ||
      translatedText.length < 5 ||
      translatedText.length > MAX_ADVISORY_LENGTH
    ) {
      throw httpError("internal", "The translation generated was empty or invalid.");
    }

    return ok({ language, translatedText });
  } catch (err) {
    return fail(err);
  }
});