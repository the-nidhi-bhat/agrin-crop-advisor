# AgriN Godmode Audit

> Historical snapshot of an earlier branch. Do not treat its feature classifications or test counts as current release evidence. See [`BACKEND_SECURITY_VERIFICATION.md`](verification/BACKEND_SECURITY_VERIFICATION.md) and [`API_CONTRACT.md`](API_CONTRACT.md).

## Baseline

- Repository: `the-nidhi-bhat/agrin-crop-advisor`
- Working branch: `codex/agrix-production-readiness`
- Product: AgriN, a React/Vite crop-health companion backed by Supabase and Google Gemini.
- Baseline verification: 13 test files and 122 tests passed; production build passed; lint completed with warnings.

## Feature classification

| Area | Classification | Evidence |
|---|---|---|
| Crop photo scan | COMPLETE / external dependency | Browser upload, server-side image verification, Gemini diagnosis, advisory, and stored history |
| Nine-language UI | COMPLETE | Nine UI dictionaries and persisted language selection |
| On-demand guidance translation | COMPLETE / external dependency | Dedicated Edge Function with allowlisted target languages |
| Device text-to-speech | COMPLETE / device dependent | Web Speech API with voice matching and honest fallback |
| Crop Health history | COMPLETE | RLS-protected diagnosis rows, per-crop grouping, and signed image URLs |
| Anonymous-first scan session | PARTIAL / configuration fixed | App provisions an anonymous Supabase user; local config now enables anonymous sign-ins |
| Email authentication | COMPLETE | Sign-in, sign-up, password reset, sign-out, and recovery handling |
| SMS delivery | MOCKED | UI and backend explicitly label delivery as simulated; no SMS provider is wired |
| Weather intelligence | MISSING | Weather context is intentionally omitted and remains `null` |
| Market intelligence | NOT APPLICABLE | No market workflow exists in the repository or requirements |
| Accessibility | PARTIAL | Semantic controls and live states exist; broader automated WCAG verification remains |
| CI/CD | PARTIAL | Deployment configuration exists, but no repository CI workflow was found |

## Broken or incomplete findings

1. Local Supabase configuration disabled anonymous sign-ins even though first-run auth requires them.
2. Missing browser Supabase environment variables produced an opaque client setup failure.
3. Optional phone input had no boundary validation.
4. Route-level code splitting was absent, contributing to a 906 KB initial JavaScript chunk.
5. Baseline lint reported avoidable regex, catch, and React effect warnings.

