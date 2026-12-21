# AgriX release candidate

## Evidence

- Hosted baseline, before the reservation change. A 390 px Edge session authenticated anonymously, uploaded a tomato leaf photo and received HTTP 200 from diagnose, advisory and translate. English guidance contained 430 characters and the Hindi result contained Devanagari. History loaded a private thumbnail and survived reload. Sign-out returned 204 and protected access was gated. Three model calls were made. This establishes connectivity only. It does not validate the diagnosis or exercise the new hosted policies.
- Isolated candidate. Mobile Edge completed registration, sign-out, email login and a real reserved JPEG upload. A local mail catcher received the reset link. The browser used its verification fragment on the local recovery route and updated the password. Configure the exact redirect origin in Auth before release. Physical camera, audio output, hosted SMTP and full candidate Gemini behavior remain unverified.
- Two local anonymous sessions exercised private Storage and concurrent quotas. The large Node upload following a denied transfer timed out locally. The browser JPEG and isolated small PNG test succeeded. Investigate the gateway before rollout. No account or object was deleted.

## Reproduce

Use Node 24, Docker, Deno 2 and npm ci. Run npm run lint, npm test, npm run build and npm audit. The backend job in .github/workflows/ci.yml contains exact Deno and Supabase commands. Use a disposable local project only. The Storage test creates anonymous users and small objects. No model key is needed for CI. Never publish stack status, tokens, signed URLs or raw logs.

## Approval and rollback

1. Hosted metadata showed the authenticated history grant through 20261221125352. The private bucket lacked size and MIME limits. Migration 20261221170532_backend_security_hardening.sql is pending. Confirm migration history and policy drift, snapshot grants, functions, bucket settings and policies, back up database and Storage separately and prove restoration in isolation.
2. Require explicit approval before hosted changes. Rehearse against staging with the candidate functions and matching UI. Keep JWT verification enabled. Configure Auth redirect URLs, mail, anonymous sign-in abuse controls and provider spending limits. Per-user quotas alone cannot cap new anonymous identities.
3. Pause writes during cutover. Apply the reviewed migration in one transaction with stop-on-error. It caps raster uploads at 5 MiB, enforces owner paths and reservations, restricts direct table privileges, retires phone edits and serializes hourly limits of 5 diagnoses, 10 advisories, 10 translations and 20 reservations per user. Old clients cannot reserve and new clients require the RPC. Coordinate all three components.
4. Verify cross-owner denials, valid and invalid uploads, private history, reset links and an approved authenticated English/Hindi journey before reopening writes. Keep production deployment separate from repository approval.
5. On failure abort the transaction. After commit keep writes disabled, restore the prior versioned functions and UI and use a reviewed compensating transaction restoring the captured policies, grants, RPC definitions and bucket limits. Preserve reservation data with access revoked. Verify isolation again before resuming. Never restore over later customer writes or remove Storage rows via SQL.
