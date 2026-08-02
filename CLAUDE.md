# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

BDকৃষিবিদ (BD Krishibid) — a Bengali-first, voice-enabled smart-farming PWA for Bangladeshi farmers. Next.js 14 (App Router) + React 18, TypeScript, Tailwind. Three user roles (farmer / officer / admin), an AI crop assistant + vision disease diagnosis, market prices, expert consultations, a seed store, and a live IoT irrigation controller (ESP32). Designed icon-first for low-literacy users on low-end Android phones.

The npm package name is `agriconnect-bd`; the product/brand is "BD Krishibid".

## Commands

```bash
npm run dev      # dev server at http://localhost:3000
npm run build    # production build
npm start        # serve the production build
npm run lint     # next lint (ESLint) — the only static check
```

- **No test framework is configured** — no tests, no runner, no `test` script. Don't hunt for one; verify changes by building and exercising the UI.
- `strict` is **off** in `tsconfig.json` (`allowJs`, loose types), so `build` will miss many type errors.
- Path alias: `@/*` → repo root (e.g. `@/lib/supabase`).
- ESP32 firmware in `iot/esp32_krishibid/` is flashed with the Arduino IDE (needs the `ArduinoJson` and `DHT` libraries). `.clangd` exists only to give that `.ino` file C++ IDE tooling.

## The core pattern: everything has a keyless "mock mode"

This is the single most important thing to understand. **The whole app runs with zero environment variables** — every external dependency degrades to a local fallback, detected by the *absence* of its env vars. When adding a feature that touches an external service, implement both the real path and the mock path, or you break keyless runs.

| Concern | Flag (file) | Real backend | Mock fallback |
|---|---|---|---|
| Database | `isMockMode` (`lib/supabase.ts`) | Supabase | `localStorage` (browser) |
| AI chat/vision | `isAiMockMode` (`lib/anthropic.ts`) | OpenAI / OpenRouter / OpenModel / Anthropic | keyword-matched canned Bengali text |
| Image upload | `isCloudinaryMockMode` (`lib/cloudinary.ts`) | Cloudinary | returns the base64 data-URI unchanged |
| IoT state | `isMockMode` (`lib/iot.ts`) | Supabase `agri_iot` row | `iot_state.json` at repo root (gitignored) |
| Weather | key presence (`app/api/weather`, `app/api/irrigation`) | OpenWeatherMap | hardcoded 7-day Bengali forecast |

Each flag is just `!envVar`. The shape inside every function is `if (!isMockMode && supabase) { …real… } else { …local… }`, and the real path also try/catches back to the mock path on error.

## Data layer — `lib/supabase.ts`

All persistence goes through the exported **`mockDb`** object; UI and API routes never call Supabase directly. It declares every entity interface (`User`, `Consultation`, `Diagnosis`, `SeedOrder`, …) plus async CRUD methods that branch on `isMockMode` internally. In mock mode data lives in `localStorage` under keys mirroring the tables (`agri_users`, `agri_consultations`, …), seeded on first load from the `SEED_*` constants in this same file. Those constants must stay in sync with **`supabase_schema.sql`**, the source of truth for the real schema (all tables prefixed `agri_`, RLS **disabled**, demo users/officers/prices/seeds inlined).

- IDs are client-generated prefixed strings (`farmer-…`, `c-…`, `diag-…`) via `Math.random`, **not** UUIDs.
- Only the Supabase **anon** key is used (client and API routes share one client); with RLS off this is a demo-grade posture, not production security.

## AI abstraction — `lib/anthropic.ts` (the name is misleading)

Despite the filename this is a **multi-provider** layer. Provider is chosen by env-key priority: `OPENAI_API_KEY` → `OPENROUTER_API_KEY` → `OPENMODEL_API_KEY` → `ANTHROPIC_API_KEY`. The first three are called over the OpenAI-compatible `/chat/completions` REST shape via `fetch` (per-provider base URLs); only the pure-Anthropic path uses the `@anthropic-ai/sdk` client. Model names come from `CHAT_MODEL` / `VISION_MODEL` env vars with per-provider defaults.

- `SYSTEM_PROMPT` defines "AgriGPT", a Bengali agricultural expert — **all AI output is expected in Bengali**.
- Crop-doctor vision (`app/api/diagnose`) tells the model to return strict JSON and parses it by slicing between the first `{` and last `}`.
- Mock mode returns keyword-matched Bengali text (`getMockChatResponse`, `getMockDiagnosisResponse`).

## Auth & role-based routing — `lib/AuthContext.tsx`

Auth is **entirely client-side; there is no backend auth and no middleware.** Login is phone + OTP where the OTP is hardcoded `"1234"`; an unknown phone falls through to a registration step. The user object is persisted to `localStorage` (`agri_current_user`).

Routing is convention-based on path prefix:
- `/farmer/*`, `/officer/*`, `/admin/*` — one tree per role. `/` is the marketing landing; `/(auth)/login` is public.
- The route "guard" is a `useEffect` in `AuthContext` that redirects unauthenticated users to `/login` and bounces users who wander into another role's prefix.
- There are **no per-role `layout.tsx` files** — the single `app/layout.tsx` renders one `Header` + `BottomNav` that swap nav items by `user.role`. All 21 `page.tsx` files are `"use client"`.

## i18n & UX conventions

- Localization is a **custom** context (`lib/LanguageContext.tsx`), **not** `next-intl` (which is in `package.json` but unused). Call `t("dot.path")` against `locales/bn.json` / `en.json`; default locale is `bn`, persisted to `localStorage`.
- Inconsistency to know: many components **bypass `t()`** and inline `locale === "bn" ? "…" : "…"` ternaries. Match whichever style the file you're editing already uses.
- The design targets low-literacy rural users: `globals.css` enforces a 16px min font and `.tap` = 48px touch targets; brand green is `#1D9E75`; `font-bangla` = Hind Siliguri (loaded via Google Fonts in `layout.tsx`).

## Voice — `components/VoiceButton.tsx`

Uses the browser **Web Speech API** (no server TTS/STT). The component handles speech-to-text (`bn-BD`); the exported helpers `speak()` / `stopSpeaking()` handle text-to-speech. Several deliberate workarounds live here: `cleanTextForSpeech` strips markdown and rewrites numeric ranges to "থেকে" before speaking; a global `window.__activeUtterance` prevents a Chrome/Safari GC bug; a `setTimeout(100)` after `cancel()` avoids the cancel/speak same-tick freeze; and a custom `SPEECH_STATE_EVENT` window event syncs play/stop state across components.

## IoT irrigation loop

Firmware `iot/esp32_krishibid/esp32_krishibid.ino` POSTs `{device_id, moisture, temperature, humidity}` to `/api/iot` every 5s (the endpoint URL is **hardcoded to the Vercel production host**). The server (`lib/iot.ts`) stores state and, in `"auto"` mode, computes pump state with **hysteresis** — pump ON when `moisture < threshold`, OFF when `moisture ≥ threshold + 10`, hold in between — then returns the desired `{pump, aux}`, which the device mirrors onto its relays. `/api/iot/control` handles manual/UI control. A device is "online" if `last_seen` is within 30s. There is a single device, id `esp32_01`.

## Route / endpoint map

- Pages: `app/(auth)/login`, `app/farmer/{chat,doctor,irrigation,iot,history,prices,consult,seeds}`, `app/officer/{schedule,consultations,prescribe/[id]}`, `app/admin/{users,officers,prices,seeds,works}`.
- API (`app/api/`): `chat`, `diagnose` (vision), `weather`, `irrigation`, `prices/analyze`, `officers`, `consultations` (+ `[id]/prescription`), `iot` (+ `control`). Consultation booking auto-simulates a paid bKash payment.

## Environment variables

`.env.example` is **incomplete** — it lists only `ANTHROPIC_API_KEY` and `OPENWEATHER_API_KEY`. The code also reads: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENROUTER_API_KEY`, `OPENMODEL_API_KEY`, `OPENMODEL_BASE_URL`, `CHAT_MODEL`, `VISION_MODEL`. All are optional — absence just triggers the relevant mock mode above.

## Gotchas

- **`README.md` is an outdated "Showcase Edition."** Its route table (`/chat`, `/crop-doctor`, `/tracker`, `/profit`, `/outbreak`) predates the role-nested structure and lists features (tracker, profit calculator) that don't exist in the current app. Trust the code, not the README, for routes.
- `app/api/test-image-base64/route.ts` is dead debug code with a hardcoded Windows path — don't model new routes on it.
- `lib/marketData.ts` and `lib/products.ts` hold legacy demo constants (English-keyed `MARKET_PRICES`, `OFFICERS`, `OUTBREAKS`) partly superseded by the `agri_market_prices` table; `recommendFor(key)` still maps diagnosis keys to Daraz buy-links.
- Bengali numerals (০–৯) appear literally in seed data (e.g. `germination_rate: "৯৮%"`, slot times) — they are display strings, not numbers.
- The three `BDKrishibid_*.md` files are presentation/demo scripts, not developer docs.
