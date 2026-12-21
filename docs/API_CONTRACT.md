# Backend API contract

All function requests require a Supabase user JWT in `Authorization: Bearer <token>`. Supabase gateway JWT verification is enabled, and each active function revalidates the token with Supabase Auth. JSON requests must use `Content-Type: application/json` and are limited to 16 KiB. Responses are private and marked `Cache-Control: no-store`.

Errors use:

```json
{
  "error": {
    "code": "invalid-argument",
    "message": "A safe, user-facing explanation."
  }
}
```

Unexpected provider, database, and runtime errors return a generic `internal` response. Their raw messages and credentials are not returned to the browser or written to application logs.

## Upload

First call the authenticated Supabase RPC `reserve_upload` with `{ "p_path": "<uid>/<uuid>.jpg" }`. Stop on errors or false (quota reached). Each successful reservation consumes one slot even if transfer fails. It permits a new object at that exact path for ten minutes. Never upsert. The authenticated browser then uploads directly to the private `uploads` bucket with a path of `{userId}/{uuid}.{extension}`, where the extension is 1-12 ASCII letters or digits. The Storage policy in the backend hardening migration allows JPEG, PNG, WebP, GIF, AVIF, BMP, HEIC/HEIF, and TIFF; files up to 5 MiB; and at most 20 uploads per user per hour. This policy is not active in a hosted project until the migration is applied.

History access uses the user's JWT and owner-only RLS. Signed thumbnail URLs expire after five minutes and must not be logged or persisted by the frontend.

## `diagnose`

`POST /functions/v1/diagnose`

```json
{
  "imagePath": "<owner-scoped storage path>",
  "crop": "Jute",
  "location": "Optional"
}
```

`imageUrl` is accepted as a compatibility alias for `imagePath`. The path must be a single UUID-named object in the authenticated user's folder. The function downloads it through the user's Storage permissions and rechecks file signature and size before sending it to Gemini. Crop names are not restricted to a preset list; they are normalized, allow Unicode crop names, and are limited to 80 characters. Location is optional and limited to 80 characters.

Quota: 5 requests per authenticated user per hour.

Success response:

```json
{
  "id": "<diagnosis UUID>",
  "disease": "Likely condition, Healthy, or Unrecognized",
  "symptoms": "Visible findings and uncertainty",
  "advisory": "Cautious next steps",
  "confidence": "High"
}
```

`confidence` may be `null` when the model does not return a supported confidence label. The result is a prediction, not a confirmed agricultural diagnosis.

## `advisory`

`POST /functions/v1/advisory`

```json
{ "diagnosisId": "<owner-scoped diagnosis UUID>" }
```

Quota: 10 requests per authenticated user per hour. The function loads only the caller's diagnosis, treats stored model output as untrusted context, and persists the resulting advisory to that diagnosis.

Success response:

```json
{ "status": "success", "advisory": "…", "weather": null }
```

## `translate`

`POST /functions/v1/translate`

```json
{ "diagnosisId": "<owner-scoped diagnosis UUID>", "language": "hi" }
```

Only `en` and `hi` are accepted. English returns the stored advisory without an AI call. Hindi translation is generated on demand and is limited to 10 requests per user per hour.

Success response:

```json
{ "language": "hi", "translatedText": "…" }
```

## `deliver`

The legacy function remains configured with JWT verification but is retired. Authenticated calls return HTTP 409 with `failed-precondition` because SMS delivery is not configured. It does not call Gemini, store a simulated delivery status, or return a phone number.

The frontend must remove `deliver` from the scan journey and use `translate` when Hindi guidance is requested. It must remove the phone-number field and simulated-SMS status UI.

## Frontend integration checklist

- Use `imagePath` for the private Storage object path.
- Provide custom crop entry and send the selected value as `crop`.
- Limit the file picker to the documented raster MIME types and 5 MiB, then derive a safe filename extension from the file type.
- Offer only English and Hindi in the language selector.
- Call `translate` for Hindi results; do not call `deliver`.
- Do not show SMS delivery controls or ask for a phone number.
- Treat `Unrecognized`, missing confidence, and all API errors as real result states; never infer a disease or confidence in the client.
- Keep diagnosis IDs and signed URLs scoped to the current session; do not use them to bypass owner RLS.
