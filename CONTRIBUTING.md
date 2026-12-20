# Contributing

## Development

1. Install Node.js 24 and Docker Desktop.
2. Run `npm ci`.
3. Start Supabase with `npx supabase start`.
4. Copy `.env.example` to `.env.local` and configure the local Supabase values.
5. Run `npm run dev`.

## Verification

Before opening a pull request, run:

```bash
npm run lint
npm test
npm run build
npm audit --omit=dev
```

Do not commit `.env`, `.env.local`, Supabase service-role keys, Gemini keys, database exports, or personal farmer data.
