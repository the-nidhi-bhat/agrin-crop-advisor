# AgriN Architecture

## Runtime

- React 19 and TypeScript in Vite
- React Router for public and authenticated routes
- Supabase Auth, Storage, PostgreSQL, Row-Level Security, and Edge Functions
- Google Gemini invoked only by server-side Deno functions

## Client boundaries

The browser sends an image path and crop context to the Supabase backend. The Gemini API key is never present in browser bundles. Supabase RLS protects direct database reads and Storage access. Edge Functions verify the JWT, ownership, rate limits, image signatures, and result shapes.

## Main flow

1. AuthProvider obtains or creates an authenticated session.
2. The browser validates a selected image and uploads it below a signed-in user's folder.
3. `diagnose` verifies the JWT and image, creates a pending row, calls Gemini vision, and updates the row.
4. `advisory` loads the owner-scoped diagnosis and creates practical guidance.
5. `translate` translates guidance only for an allowlisted language.
6. `deliver` records an explicitly simulated SMS status.
7. Crop Health reads only owner-scoped diagnosis rows and signed image URLs.

## Configuration

Required browser variables are:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Required server secret:

- `GEMINI_API_KEY`

