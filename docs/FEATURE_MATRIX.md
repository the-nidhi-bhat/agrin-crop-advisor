# AgriN Feature Matrix

| Feature | Status | Data/source | Limitation |
|---|---|---|---|
| Leaf photo upload | Complete | Supabase Storage; 5 MB client/server limit | Requires authentication and storage permissions |
| Crop selection | Complete | 10 locally defined crops | Not every disease for every crop is covered |
| AI diagnosis | Complete | Gemini vision Edge Function | Advisory only; may be uncertain or unavailable |
| Treatment advisory | Complete | Gemini text Edge Function | Requires validation by a local agricultural officer |
| Language translation | Complete | Gemini Edge Function | Translation can be unavailable or rate-limited |
| Device voice | Complete | Browser Web Speech API | Voice availability depends on installed device voices |
| Crop history | Complete | Supabase PostgreSQL + RLS | Limited to the authenticated owner |
| Email account | Complete | Supabase Auth | Email confirmation/provider settings are project-dependent |
| Anonymous session | Complete with local configuration fix | Supabase anonymous Auth | Local cloud settings must enable anonymous sign-ins |
| Password recovery | Complete | Supabase Auth | Hosted SMTP/template configuration is environment-dependent |
| SMS | Mocked | Local status object only | No real delivery provider |
| Weather | Not implemented | Intentionally absent | No fabricated weather data |
| Market prices | Not implemented | No source | Not part of verified current scope |

