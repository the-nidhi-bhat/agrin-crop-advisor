# AgriX Architecture

## Runtime

- React 19 and TypeScript in Vite
- React Router for public and authenticated routes
- Supabase Auth, Storage, PostgreSQL, Row-Level Security, and Edge Functions
- Google Gemini invoked only by server-side Deno functions

## Client boundaries

The browser sends an image path and crop context to the Supabase backend. The Gemini API key is never present in browser bundles. Supabase RLS protects direct database reads and Storage access. Edge Functions verify the JWT, ownership, rate limits, image signatures, and result shapes.

## Main flow

1. AuthProvider obtains or creates an authenticated session.
2. The browser calls reserve_upload to charge one slot and bind a ten-minute reservation to the exact path. It then uploads a selected image below a signed-in user's folder; the bucket and Storage policy enforces owner path, raster MIME, a 5 MiB cap, and a per-user upload quota.
3. `diagnose` verifies the JWT and image, creates a pending row, calls Gemini vision, and updates the row.
4. `advisory` loads the owner-scoped diagnosis and creates practical guidance.
5. `translate` returns English directly or translates to Hindi only.
6. Crop Health reads only owner-scoped diagnosis rows and short-lived signed image URLs.

`deliver` is retired and returns HTTP 409 (`failed-precondition`) because no SMS provider is configured. It does not call Gemini, persist simulated delivery, or return a phone number.

The active Edge Functions bound JSON request bodies, validate object paths and model output, hide provider/database error details, and mark private JSON responses `no-store`. Prompts treat image text and stored model output as untrusted data.

Database migrations enforce per-user quotas atomically for uploads, diagnoses, advisories, and translations. The rate-limit RPC accepts only fixed endpoint/quota pairs; it cannot be called with arbitrary endpoint names or larger quotas.

## Configuration

Required browser variables are:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Required server secret:

- `GEMINI_API_KEY`

