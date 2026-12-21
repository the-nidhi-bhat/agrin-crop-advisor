# Security Policy

## Supported project

This repository is an application prototype undergoing frontend/backend integration. Current security evidence and blockers are recorded in [`docs/verification/BACKEND_SECURITY_VERIFICATION.md`](docs/verification/BACKEND_SECURITY_VERIFICATION.md); do not infer production readiness from a passing local build.

## Sensitive information

Never commit Supabase service-role keys, Gemini keys, JWTs, database exports, or personal farmer information. Browser configuration is limited to `VITE_SUPABASE_URL` and the public Supabase anon key. Gemini credentials remain in the Supabase Edge Function environment.

## Safe verification

Only test systems and accounts you are authorized to use. Do not run destructive tests against hosted Supabase or production deployments. Local test data should be disposable; do not include credentials, user data, signed image URLs, or tokens in test output.

## Reporting

Include a clear reproduction, affected file or route, and safe test data. Do not access or modify another user's rows or live data.
