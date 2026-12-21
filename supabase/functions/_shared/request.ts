export type RequestPayloadErrorCode =
  | "invalid-argument"
  | "payload-too-large"
  | "unsupported-media-type";

export class RequestPayloadError extends Error {
  public readonly code: RequestPayloadErrorCode;

  constructor(
    code: RequestPayloadErrorCode,
    message: string,
  ) {
    super(message);
    this.code = code;
  }
}

export async function readJsonObject(
  req: Request,
  maxBytes: number,
): Promise<Record<string, unknown>> {
  const contentType = req.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    throw new RequestPayloadError("unsupported-media-type", "Content-Type must be application/json.");
  }

  const contentLength = req.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) {
      throw new RequestPayloadError("invalid-argument", "Invalid Content-Length.");
    }
    if (!Number.isSafeInteger(Number(contentLength)) || Number(contentLength) > maxBytes) {
      throw new RequestPayloadError("payload-too-large", "Request body exceeds the allowed size.");
    }
  }

  const reader = req.body?.getReader();
  if (!reader) {
    throw new RequestPayloadError("invalid-argument", "Request body must be valid JSON.");
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        throw new RequestPayloadError("payload-too-large", "Request body exceeds the allowed size.");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof RequestPayloadError) throw error;
    throw new RequestPayloadError("invalid-argument", "Request body must be valid JSON.");
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new RequestPayloadError("invalid-argument", "Request body must be valid JSON.");
  }

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new RequestPayloadError("invalid-argument", "Request body must be a JSON object.");
  }

  return value as Record<string, unknown>;
}
