# AgriX | Crop health guidance in English and Hindi

[![CI](https://github.com/the-nidhi-bhat/agrin-crop-advisor/actions/workflows/ci.yml/badge.svg)](https://github.com/the-nidhi-bhat/agrin-crop-advisor/actions/workflows/ci.yml)
[Website](https://agrin-crop-advisor.vercel.app) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API_CONTRACT.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

![AgriX landing page](docs/screenshots/overview.jpg)

**Release candidate.** The browser requires the upload reservation migration. Read the [release checks and rollout plan](docs/RELEASE.md) before deploying.

AgriX turns a photo of an affected crop leaf into plain-language guidance a farmer can act on — in the language they actually read. Built for small-scale Indian farming, it runs entirely in the web browser with a server-side AI core: you choose a crop, photograph a leaf, and AgriX explains what it likely is and what to do next, then keeps every scan in a private history you can monitor over time.

One calm loop:

**Scan → Understand → Act → Monitor**

- **Scan** — choose a crop and photograph an affected leaf.
- **Understand** — a plain-language read on the likely condition, with a confidence label only when the AI model provides one.
- **Act** — step-by-step, action-oriented guidance you can follow with locally available resources.
- **Monitor** — every scan is saved to your private Crop Health history, grouped by crop.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38BDF8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?logo=google&logoColor=white)

---

## Why AgriX

When a crop starts failing, a small farm's options are slow and uncertain: guess from memory, wait for an expert who may be far away, or treat blindly. The hardest step is the first one — *what is wrong with this plant?*

AgriX shortens precisely that step. It turns a visible, photographable problem (leaf spots, curling, discolouration, wilting) into an honest, actionable read: what the photo shows, what to do next, and what to monitor. Every answer stays attached to that crop's private history, so patterns become visible over the season — and guidance is delivered in the language the farmer reads, not the language a model defaulted to.

---

## How AgriX Works

1. **Choose a crop** — choose a preset or enter a custom crop name; the diagnosis API accepts a validated custom crop name without a fixed crop allowlist.
2. **Photograph an affected leaf** — validated, previewed, and stored privately.
3. **AI analyzes the image** — server-side, with the crop as context.
4. **Understand the likely condition** — disease name, what the photo shows, confidence when available.
5. **Receive practical guidance** — clear, actionable treatment steps.
6. **Choose a guidance language** — the backend translation API accepts English and Hindi only. Speech is a browser feature and depends on a compatible installed voice.
7. **Monitor the crop** — every scan is saved to Crop Health and grouped by crop.

```mermaid
flowchart LR
    A["Choose crop"] --> B["Photograph leaf"]
    B --> C["AI-assisted assessment"]
    C --> D["Understand"]
    D --> E["Action-oriented guidance"]
    E --> F["Choose language"]
    F --> G["Crop Health history"]
```

---

## Product Highlights

### AI-assisted crop assessment

Photo-based assessment runs through Google Gemini **on the server**. The browser only ever sends the image and receives the result — it never touches the AI key.

### Action-oriented guidance

Every result is structured the way a farmer needs it: **what the photo shows**, **what to do now**, and **what to monitor**. Guidance stays practical and locally actionable.

### English and Hindi backend guidance

The backend translation Edge Function accepts only **English (`en`) and Hindi (`hi`)**. English returns the stored advisory; Hindi is generated on demand.

### Device voice guidance

When a matching voice is installed on the device, guidance can be read aloud with the browser's speech synthesis — and when one isn't, AgriX says so rather than reading in the wrong language.

### Crop Health

Saved scans are grouped by crop along a per-crop timeline, so a farmer can track how
each crop is doing over time. With two or more scans, an honest **Earlier / Latest**
comparison appears side by side. Only real scan rows are shown — nothing is fabricated.

### Farmer-friendly reading

Every result can be shown in **Simple view** — the same honest data in short sentences,
plain words, and big actions: *What AgriX found*, *What you may notice*, *Do now*, and
*Keep watching*. First-time visitors and judges can flip between Detailed and Simple
from Settings with one click.

### Private by design

Supabase Auth, a private Storage bucket, Row-Level Security, and owner-scoped image paths. Every scan belongs to exactly one account.

### Honest AI boundaries

No invented confidence levels, no fabricated weather, no fake SMS receipts, no guaranteed diagnosis. If the AI service is slow or busy, the app says so — and suggests a retry.

First-time visitors can scan immediately: AgriX auto-creates a private session account (no sign-up wall), while standard email sign-in provides continuity across devices.

---

## Architecture at a Glance

```mermaid
flowchart LR
    subgraph CLIENT["Client"]
        B["React + Vite app"]
        T["Browser speech synthesis<br/>(Web Speech API)"]
        H["Crop Health view<br/>(direct RLS reads)"]
    end

    subgraph SUPABASE["Supabase"]
        A["Auth · email/password + JWT"]
        S[("Private Storage 'uploads'<br/>{user}/{uuid}.{ext}")]
        E["Edge Functions · Deno<br/>verify_jwt = true"]
        D["diagnose"]
        AD["advisory"]
        TR["translate"]
        P[("PostgreSQL · Row-Level Security<br/>diagnoses · profiles · rate_limits")]
    end

    subgraph AI["AI"]
        G["Google Gemini API<br/>gemini-3.5-flash-lite"]
    end

    B -->|"authenticate"| A
    B -->|"upload leaf photo"| S
    B -->|"invoke with JWT"| E

    E --> D
    E --> AD
    E --> TR

    D -->|"vision: image + crop context"| G
    AD -->|"advisory prompt"| G
    TR -->|"translate advisory"| G

    D -->|"insert / update rows"| P
    AD -->|"update advisory_text"| P

    E -->|"structured JSON result"| B
    B -->|"read own rows (RLS)"| P
    B -->|"short-lived signed URLs"| S
    B -->|"speak guidance"| T
```

**Gemini requests are made server-side through Supabase Edge Functions. The browser never receives the Gemini API key or service-role key.** The browser uses only the public Supabase anon key plus the user's JWT; every Edge Function is `verify_jwt = true`.

- **Images** are stored in a **private Storage bucket** at `{user.id}/{uuid}.{ext}` — the owner folder is enforced by Storage policies, and the file is re-verified (magic bytes, size) by the server after upload.
- **Database access is protected by Row-Level Security.** Browsers may only read their own rows; writes happen inside Edge Functions after ownership checks.
- **User requests carry authenticated context.** Public anon-key access is paired with a real Supabase JWT session, and `auth.uid()` (never a client-supplied value) is used for all ownership decisions — guarded against IDOR.
- **AI results return to the browser through the application backend** as validated, structured JSON, not raw model output.

---

## Google Technologies

**Google Gemini API — `gemini-3.5-flash-lite`** is the AI engine at the heart of AgriX, invoked from Supabase Edge Functions:

- **`diagnose`** sends the uploaded crop image (with crop context and location) to Gemini Vision, which returns a strict JSON diagnosis: disease, visible symptoms, treatment advisory, and a confidence label (`High | Medium | Low`) only when the model provides one.
- **`advisory`** asks Gemini for a focused, plain-language treatment plan the farmer can start with locally available resources.
- **`translate`** asks Gemini to translate that advisory on demand into the reader's chosen language (English returns the stored advisory directly, with no AI call).
- `deliver` is retired. It returns HTTP 409 because no SMS provider is configured; it does not call Gemini, store a simulated receipt, or expose a phone number.

Gemini API credentials remain **server-side** — injected through the Edge Function environment, never shipped to the browser.

Gemini is what turns a photo of a leaf into "here is what it likely is, and what to do." That image understanding — grounded in the crop the farmer names — is the entire value of the product, and it is the **only** Google technology used. No Firebase, no Vertex AI, no Google Cloud, no Maps.

---

## Security & Privacy

| Boundary | What AgriX does |
|---|---|
| **Authentication** | Supabase Auth with email/password; sessions persist as JWTs; sign-in, sign-up, password reset, and sign-out. |
| **JWT-protected functions** | All four Edge Functions run with `verify_jwt = true`; the user id always comes from the verified token, never from the request body. |
| **Row-Level Security** | `diagnoses`, `profiles`, and `rate_limits` are RLS-enforced — users can only reach their own rows. |
| **Private Storage** | Images live in a private `uploads` bucket; policies allow access only inside the owner's folder. |
| **Image validation** | **Twice.** The browser checks type and size (≤ 5 MB) before upload; the Edge Function re-downloads and re-verifies magic bytes and size server-side. |
| **Ownership checks / IDOR protection** | Every resource read (diagnosis, image, advisory) re-verifies ownership against `auth.uid()` before any action. |
| **Server-side AI credentials** | The Gemini key exists only in the gitignored Edge Function environment. |
| **Rate limiting** | Transactional per-user quotas (diagnose 5/hr, advisory 10/hr, Hindi translation 10/hr, image upload 20/hr) enforced in PostgreSQL. |
| **Input validation** | Request bodies are bounded; custom crop and location text is normalized; image paths and content signatures are verified; translation targets are allowlisted. |
| **No committed credentials** | `.env`, `.env.local`, Edge Function `.env`, and logs are gitignored; the repo contains no real secrets. |

---

## AI Safety / Honesty

AgriX is **AI-assisted crop care, not a professional agricultural diagnostic system**. That boundary is treated as a design principle, not a disclaimer:

- Confidence labels are shown **only when the model provides one** — never synthesized.
- Weather is **never fabricated** — weather context is deliberately absent rather than guessed.
- SMS delivery is **unavailable** — no provider is configured, and the endpoint returns a clear error without pretending to send anything.
- Spoken guidance never silently substitutes a wrong-language voice — if no matching device voice exists, the Play control is disabled with a clear note.
- AI failures (busy model, quota, timeout) are **surfaced honestly** with a retry path — never masked as a fake result.
- Before applying anything, AgriX **recommends confirming with a local agricultural extension officer**.

---

## Supported Crops

The interface supports presets and Unicode custom names. The diagnosis API accepts other validated crop names too; the generic vision pipeline is not a crop-specific disease database and has not been ground-truth validated for every crop.

| Crop | Tip for a useful scan |
|---|---|
| Tomato | Leaf spots, curling, or fruit damage |
| Chili | Spots or curling on leaves and fruit |
| Paddy | Leaf blades with spots or discolouration |
| Cotton | Leaf spots, wilting, or boll damage |
| Soybean | Leaf spots, yellowing, or wilt |
| Wheat | Streaks, rust pustules, or leaf discolouration |
| Maize | Ragged lesions or discoloured streaks on leaves |
| Groundnut | Circular leaf spots or yellowing |
| Sugarcane | Striped or reddened lesions on leaves |
| Onion | Blotches, yellowing leaf tips, or rot |

>The frontend custom-crop selector is part of the separate frontend integration. Selecting or naming a crop does **not** guarantee that every disease affecting it is covered.

---

## Languages

The backend translation contract supports exactly **English and Hindi**:

| Language | Native name | UI | AI advisory translation | Device voice |
|---|---|---|---|---|
| English | English | Supported | ✓ (no AI call needed) | only when a compatible voice is installed |
| Hindi | हिन्दी | Supported | ✓ | only when a compatible Hindi voice is installed |

There is an important distinction:

- **UI language** — English and Hindi.
- **AI advisory translation** — the backend translates guidance on demand into Hindi; English returns the stored advisory unchanged.
- **Device voice** — spoken guidance uses the browser's speech synthesis (Web Speech API) with the best matching installed voice. **Spoken audio is only offered when a matching voice exists on the device** — AgriX never reads guidance silently in a wrong language.

---

## Try a scan

Open the scanner, select a crop or enter its local name, and choose a clear leaf photo. Include the affected edge and healthy tissue. If the result is uncertain, retake the photo in daylight. Switch to Hindi for translated guidance or use the speaker control when a matching device voice is available.

| Crop selection in Hindi | Example assessment in English |
| --- | --- |
| <img src="docs/screenshots/scan-hi.jpg" width="300" alt="Hindi crop and photo controls"> | <img src="docs/screenshots/example-report.jpg" width="300" alt="Illustrative report with low confidence"> |

These release candidate captures use a simulated report. The hosted site may run an older version until [release checks](docs/RELEASE.md) pass.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript + Vite 8 |
| Styling | Tailwind CSS 4 (dark mode via CSS variables) |
| Icons | lucide-react |
| Backend | Supabase (Auth, Storage, PostgreSQL, Edge Functions) |
| Database | PostgreSQL 17 |
| Auth | Supabase Auth (email/password, JWT, RLS) |
| Storage | Supabase Storage (private bucket) |
| Edge Functions | Supabase Edge Functions · Deno 2 |
| AI | Google Gemini API (`gemini-3.5-flash-lite`), server-side only |
| TTS | Web Speech API (device voices) |
| Routing | react-router-dom |
| Testing | Vitest + React Testing Library, oxlint |

---

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Upload fails before analysis | Check the session, 5 MiB limit, supported raster type and reservation migration. |
| Guidance is unavailable | Check server-side Gemini configuration and quota. Avoid repeated submissions. |
| Reset link opens the wrong site | Match the Auth redirect allowlist to the frontend origin and recovery route. |
| History appears empty | Check the signed-in identity. Guest history belongs to the original session. |

## Local Development

### Prerequisites

- **Node.js 24**
- **Docker Desktop** (for the local Supabase stack)
- **Supabase CLI** (included with npm ci)
- A **Google Gemini API key** for real AI calls (optional — everything else works without it)

### 1. Install dependencies

```bash
npm ci
```

### 2. Start the local Supabase stack

```bash
npx supabase start
```

This boots Postgres, Auth, Storage, the Edge Functions runtime, and Studio, and applies the migrations in `supabase/migrations/`.

### 3. Add the Gemini API key (server-side)

Edge Functions read it from `supabase/functions/.env` (gitignored); `supabase start` loads it automatically:

```
GEMINI_API_KEY="your-real-gemini-api-key"
```

### 4. Configure the frontend

Copy `.env.example` to `.env.local` (gitignored) and fill in the values from your local stack:

```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<your anon key — from `npx supabase status -o env`>
```

The anon key is public by design. **Never put service-role or Gemini credentials in frontend environment variables.**

### 5. Run the app

```bash
npm run dev
```

Open `http://localhost:5173`.

### Other useful commands

```bash
npx supabase status            # URLs + keys for the running local stack
npm run test                   # unit + component tests (Vitest)
npm run lint                   # oxlint
npm run build                  # type-check (tsc -b) + production build
```

---

## Environment Variables

| Variable | Belongs in | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env.local` (browser) | Supabase instance URL, e.g. `http://127.0.0.1:54321` locally |
| `VITE_SUPABASE_ANON_KEY` | `.env.local` (browser) | Public anon key for the Supabase client |
| `GEMINI_API_KEY` | `supabase/functions/.env` (server only) | Gemini key used by Edge Functions; **never** a Vite/browser variable |

Real values are never committed — `.env.local` and `supabase/functions/.env` are gitignored.

---

## Testing & Verification

Backend, database, build, and dependency verification results are tracked in [`docs/verification/BACKEND_SECURITY_VERIFICATION.md`](docs/verification/BACKEND_SECURITY_VERIFICATION.md). Passing local tests do not establish that the hosted Supabase or Gemini integration is configured.

---

## Project Structure

```
src/
  lib/                 # supabase client, crops, languages, strings, translation
  hooks/               # useAuth, useLanguage, useTTS, useCropHealth, useTheme
  components/
    ui/                # shared primitives (Button, Card, Field, Badge…)
    layout/            # AppLayout, Brand
    auth/              # SignedOutGate
    scan/              # CropSelector, UploadZone, ScanResult
    settings/          # LanguageSelector
  pages/               # Landing, Scan, Health, Settings, Auth
supabase/
  config.toml          # local stack configuration
  migrations/          # SQL schema, RLS, rate-limit RPC
  functions/           # edge functions: diagnose / advisory / translate; deliver is retired
    _shared/agrin.ts   # auth, rate-limit, Gemini, request, and response helpers
    .env               # server-side Gemini key (gitignored)
docs/
  migration-design.md  # Firebase → Supabase migration history
  screenshots/         # app screenshots
```

---

## Limitations

- **Not a substitute for professional diagnosis.** Results are advisory; always confirm treatment with a local agricultural extension officer.
- **AI output can be imperfect.** Gemini reads the photo and can be wrong or uncertain; confidence is shown only when the model provides it.
- **Voice depends on the device.** Speech is browser-side; a compatible English or Hindi voice must be installed, otherwise playback must be unavailable with an honest explanation.
- **No weather or climate advisories** — deliberately left unimplemented rather than fabricated.
- **Crop support is selectable, generic-pipeline processing** — not an exhaustive per-crop disease database.
- **Gemini free-tier quota** affects how often real scans can run; the app surfaces this honestly with a retry path.
- **SMS delivery is unavailable.** No provider is connected; the retired endpoint returns HTTP 409 without storing a simulated receipt.

- **Live backend verification is pending.** The hosted project still needs the candidate migration, functions and a post-rollout smoke test.
- **Deletion and retention are limited.** User-owned diagnosis rows cascade with account removal, but there is no user-facing deletion workflow for associated Storage objects; do not claim complete data erasure.

---

## License

MIT — see [`LICENSE`](LICENSE).

## Disclaimer

AgriX provides AI-assisted crop guidance for general care. Results are advisory and not a professional or definitive agricultural diagnosis. Local conditions, soil, and weather differ — always confirm any treatment with a local agricultural extension officer before applying it.