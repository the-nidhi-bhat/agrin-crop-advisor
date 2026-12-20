# Security Policy

## Supported project

This repository is maintained as an application prototype. Report suspected vulnerabilities privately to the repository owner rather than opening a public issue.

## Sensitive information

Never commit Supabase service-role keys, Gemini keys, JWTs, database exports, or personal farmer information. Browser configuration is limited to `VITE_SUPABASE_URL` and the public Supabase anon key. Gemini credentials remain in the Supabase Edge Function environment.

## Reporting

Include a clear reproduction, affected file or route, and safe test data. Do not access or modify another user's rows or live data.
