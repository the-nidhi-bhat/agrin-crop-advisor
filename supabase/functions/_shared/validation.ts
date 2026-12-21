export const MAX_CROP_NAME_LENGTH = 80;
export const MAX_LOCATION_LENGTH = 80;
export const MAX_ADVISORY_LENGTH = 4_000;
const SAFE_IMAGE_MIME_TYPES = new Set([
  "image/avif",
  "image/bmp",
  "image/gif",
  "image/heic",
  "image/heif",
  "image/jpeg",
  "image/png",
  "image/tiff",
  "image/webp",
]);

export interface DiagnosisResult {
  disease: string;
  symptoms: string;
  advisory: string;
  confidence: "High" | "Medium" | "Low" | null;
}

function normalizePromptLabel(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;

  const normalized = value
    .normalize("NFKC")
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, " ")
    .replace(/[^\p{L}\p{M}\p{N}\s,.'()&/+-]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();

  if (
    !normalized ||
    Array.from(normalized).length > maxLength ||
    !/[\p{L}\p{N}]/u.test(normalized)
  ) {
    return null;
  }

  return normalized;
}

export function sanitizeCropName(value: unknown): string | null {
  return normalizePromptLabel(value, MAX_CROP_NAME_LENGTH);
}

export function sanitizeLocation(value: unknown): string | null {
  return normalizePromptLabel(value, MAX_LOCATION_LENGTH);
}

export function isOwnedImagePath(uid: string, imagePath: string): boolean {
  const prefix = `${uid}/`;
  if (!imagePath.startsWith(prefix)) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{1,12}$/i
    .test(imagePath.slice(prefix.length));
}

export function isAllowedImageMime(mime: string): boolean {
  return SAFE_IMAGE_MIME_TYPES.has(mime);
}

export function parseDiagnosisJson(raw: string): DiagnosisResult {
  if (raw.length > 12_000) {
    throw new Error("AI response exceeded the allowed size.");
  }

  const cleaned = raw.trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  let value: unknown;
  try {
    value = JSON.parse(cleaned);
  } catch {
    throw new Error("AI response was not valid JSON.");
  }

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("AI response did not contain a diagnosis object.");
  }

  const result = value as Record<string, unknown>;
  const disease = typeof result.disease === "string" ? result.disease.trim() : "";
  const symptoms = typeof result.symptoms === "string" ? result.symptoms.trim() : "";
  const advisory = typeof result.advisory === "string" ? result.advisory.trim() : "";

  if (
    !disease ||
    disease.length > 120 ||
    !symptoms ||
    symptoms.length > 1_200 ||
    !advisory ||
    advisory.length > MAX_ADVISORY_LENGTH
  ) {
    throw new Error("AI response was missing required fields or exceeded field limits.");
  }

  const confidenceLevels = ["High", "Medium", "Low"] as const;
  const confidence = confidenceLevels.find(
    (level) => String(result.confidence ?? "").toLowerCase() === level.toLowerCase(),
  );

  return { disease, symptoms, advisory, confidence: confidence ?? null };
}
