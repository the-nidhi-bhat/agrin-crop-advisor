# Historical backend review before integration

See [current evidence and open release gates](../RELEASE.md). The findings below reflect the earlier backend branch.

# Backend security verification

This report covers the isolated branch `copilot/agrix-backend-security-final`. It does not claim that hosted Supabase, Gemini, or the separately maintained frontend has been deployed or verified.

## Findings summary

The specialist security-review agent reported no confirmed vulnerabilities in its read-only review of the current branch diff. Independent implementation work adds defensive controls for bounded inputs, owner-scoped paths and database updates, model prompt boundaries, error redaction, request quotas, and browser security headers.

## OWASP-oriented code controls

| Control | Code-level result | Boundary |
|---|---|---|
| SQL injection | Supabase query builder and a fixed-parameter, fixed-endpoint SQL quota function; no user-built SQL statements | Requires local DB execution for migration validation |
| XSS | Model output is returned as JSON/plain text; source search found no unsafe HTML rendering sink | Browser CSP response is not yet verified on a deployment |
| CSRF | Edge requests require an explicit bearer JWT; browser auth is not cookie-based and CORS does not allow credentials | Stolen bearer tokens remain sensitive |
| SSRF | No user-supplied URL is fetched; image reads use an owner-scoped Storage path and Gemini uses the SDK's fixed endpoint | Hosted Storage authorization is not tested |
| CORS | Wildcard origin is intentional for bearer-token API calls and is not treated as an authorization control | Any app-specific origin restriction requires deployment configuration |
| Cache / data exposure | Edge responses include `Cache-Control: no-store`; signed image URLs expire after five minutes | Production CDN behavior remains unverified |
| Quotas | Fixed per-user limits exist for uploads, diagnoses, advisories, and Hindi translation | Multiple anonymous accounts can evade per-user limits; hosted Auth IP limits were not tested |
| Retention | Account deletion cascades database rows | Storage-object cleanup and user-facing deletion are not implemented |

## Verification matrix

| Area | Status | Evidence / limitation |
|---|---|---|
| Authenticated Edge Function access | Partial | Deno tests pass for missing, invalid/expired, and valid JWT handling; hosted Auth verification is blocked |
| Cross-user diagnosis reads | Blocked | Owner-only RLS and a pgTAP regression test are included; local database is unreachable because Docker is unavailable |
| Cross-user image reads | Blocked | Private bucket and owner-folder policies are present; Storage denial test requires the local/hosted Supabase stack |
| Upload validation and quota | Partial | Path/MIME unit tests pass; migration adds UUID paths, raster MIME, max 5 MiB, and 20 uploads/user/hour but is not applied |
| Request-size/type validation | Pass (unit) | Tests cover invalid content types, JSON shapes, malformed bodies, and oversized streams |
| Rate-limit concurrency and quotas | Blocked | Atomic insert/row locking and fixed quotas are implemented; pgTAP execution requires local PostgreSQL |
| Prompt-injection handling | Partial | Unit tests confirm image/model data is framed as untrusted; no live Gemini adversarial test was run |
| Gemini integration and key secrecy | Blocked | No hosted requests were made; the Gemini key is read only from server-side `GEMINI_API_KEY` |
| Error and log redaction | Pass (unit) | Deno test confirms unexpected error details are not returned; logs omit provider/database messages and user content |
| Browser security headers | Partial | PR preview returns HTTP 200 with CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, and Permissions-Policy; production behavior remains unverified |
| Secret exposure in repository/history | Pass (pattern scan) | Scanned 362 unique history blobs and 126 current tracked/untracked source files, excluding environment files and build/dependency directories; no credential-pattern matches. No non-example environment files are tracked. The example environment file contains public Supabase configuration placeholders only. This is a targeted pattern scan, not provider-side credential validation. |
| Dependency audit | Pass | `npm audit` and `npm audit --omit=dev` report 0 vulnerabilities |
| Frontend compatibility | Blocked | Separate frontend work must remove legacy languages, phone/SMS UI, and `deliver` invocation; see `docs/API_CONTRACT.md` |
| Data deletion / retention | Blocked | No user-facing workflow deletes private Storage objects when an account is removed |

## Local checks

| Check | Result |
|---|---|
| `npm run test -- --pool=forks --maxWorkers=2 --reporter=dot` | PASS — 14 files, 130 tests |
| `npm run build` | PASS — TypeScript check and Vite production build |
| `npm run lint` | PASS |
| `npx deno test --config supabase/functions/diagnose/deno.json --allow-env supabase/functions/_shared/agrin_test.ts` | PASS — 2 Edge Function auth/error tests |
| `npx deno check` on diagnose, advisory, translate, deliver | PASS — all four functions |
| `npm audit --audit-level=high` and production-only audit | PASS — 0 vulnerabilities |
| Redacted secret scan | PASS — 362 history blobs and 126 current source files scanned; no credential-pattern matches; environment files excluded |
| `npx supabase test db` | BLOCKED — local database connection refused at `127.0.0.1:54322`; Docker daemon unavailable |
| Local browser smoke at 390 px | PASS — external theme initializer loaded; no horizontal overflow; user sees a readable Supabase-unavailable state |
| PR preview security headers | PASS — HTTPS preview returned HTTP 200 with the configured CSP and security headers; preview only, not production |
| Hosted Supabase/Gemini acceptance | BLOCKED — no hosted calls or production changes authorized in this pass |

## Deployment and data boundary

No hosted migrations, Edge Functions, credentials, or production settings were changed. The new database migration must be reviewed and explicitly applied in a controlled environment before the upload quota and rate-limit changes are active. It also grants authenticated `SELECT` on `diagnoses`; the existing owner-only RLS policy remains the row boundary.

No Gemini calls were made for this branch. Real service acceptance, invalid/expired JWTs, Storage cross-user denial, hosted RLS, and production response headers remain unverified until authorized after branch integration.
