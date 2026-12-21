# Security Policy

## Supported project

This repository is an application prototype undergoing frontend/backend integration. Current security evidence and blockers are recorded in [the release record](docs/RELEASE.md); do not infer production readiness from a passing local build.

## Sensitive information

Never commit Supabase service-role keys, Gemini keys, JWTs, database exports, or personal farmer information. Browser configuration is limited to `VITE_SUPABASE_URL` and the public Supabase anon key. Gemini credentials remain in the Supabase Edge Function environment.

## Safe verification

Only test systems and accounts you are authorized to use. Do not run destructive tests against hosted Supabase or production deployments. Local test data should be disposable; do not include credentials, user data, signed image URLs, or tokens in test output.

## Reporting

Include a clear reproduction, affected file or route, and safe test data. Do not access or modify another user's rows or live data.

## Account removal

There is no self-service deletion endpoint. Verify the requester and exact Auth UUID through a trusted channel. Block new sessions and wait for existing tokens and signed URLs to expire. Inventory all private objects under that UUID recursively, including orphan uploads. With separate deletion authorization, remove only those objects via the Storage API in batches, verify the prefix is empty and only then remove the Auth account via the admin API. Verify related rows and remaining objects. Stop on errors and retain a restricted audit record. Never delete Storage metadata directly. See [Supabase Storage schema guidance](https://supabase.com/docs/guides/storage/schema/design).
