# AgriN Feature Matrix

| Feature | Status | Data/source | Limitation |
|---|---|---|---|
| Leaf photo upload | Backend hardened; migration not applied | Private Storage; max 5 MiB; owner path, raster MIME, per-user quota | Hosted policy must be applied and verified; current UI integration pending |
| Crop selection | Frontend integration pending | Current UI has 10 presets; backend accepts a validated custom crop name | Generic AI is not ground-truth validated for every crop |
| AI diagnosis | Implemented; live branch verification pending | Gemini vision Edge Function | Advisory only; may be uncertain or unavailable |
| Treatment advisory | Implemented; live branch verification pending | Gemini Edge Function with owner-scoped diagnosis context | Confirm with an agricultural extension officer |
| Language translation | Backend limited to English and Hindi | English returns stored text; Hindi uses Gemini | Current UI still exposes legacy options until frontend integration |
| Device voice | Frontend integration pending | Browser Web Speech API only | Verify matching English/Hindi voices per device; the backend does not provide speech |
| Crop history | RLS owner policy; grant migration included | Supabase PostgreSQL + RLS | Migrations must be applied; only the authenticated owner can read records |
| Email account | Implemented; hosted verification pending | Supabase Auth | Email confirmation/provider settings are project-dependent |
| Anonymous session | Configured locally; hosted verification pending | Supabase anonymous Auth | Hosted project must enable anonymous sign-ins |
| Password recovery | Implemented; hosted verification pending | Supabase Auth | Hosted SMTP/template configuration is environment-dependent |
| SMS | Unavailable | Retired `deliver` endpoint returns HTTP 409 | No provider configured; no simulated receipt |
| Weather | Not implemented | Intentionally absent | No fabricated weather data |
| Market prices | Not implemented | No source | Not part of verified current scope |

