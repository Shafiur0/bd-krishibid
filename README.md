# 🌾 BDকৃষিবিদ (BD Krishibid) — কৃষকের ডিজিটাল সঙ্গী

An AI-powered, Bangla-first, voice-enabled smart-farming platform for Bangladeshi farmers. Designed icon-first for low-literacy users on low-end Android phones, it connects farmers with an AI agronomist, agriculture officers, live market data, and a real IoT irrigation controller.

> **Note:** The npm package is named `agriconnect-bd`; the product/brand is **BD Krishibid**.

## Overview

BD Krishibid is a role-based Progressive Web App with three user types:

- **👨‍🌾 Farmer** — chat with an AI agronomist, diagnose crop disease from a photo, get irrigation and market advice, monitor an IoT field device, book experts, and buy seeds.
- **🧑‍🔬 Officer (Agriculture Scientist)** — manage consultation slots, review farmer bookings, and issue digital prescriptions.
- **🛡️ Admin** — manage users, verify officers, update market prices, curate the seed catalog, and audit specialist activity.

A key design goal: **the app runs end-to-end with zero configuration.** Every external service (database, AI, image hosting, weather, IoT) has a built-in offline fallback, so you can clone and run it immediately, then progressively enable real integrations by adding API keys.

## ✨ Features

| Feature | Route | Description |
|---|---|---|
| 🤖 AgriGPT (এগ্রিজিপিটি) | `/farmer/chat` | Bangla AI farming assistant with voice input and text-to-speech |
| 🩺 Crop Doctor (ফসল ডাক্তার) | `/farmer/doctor` | Snap a leaf photo → AI vision diagnoses disease, severity, and medicine |
| 💧 Smart Irrigation (সেচ পরামর্শ) | `/farmer/irrigation` | Weather- and soil-moisture-aware watering advice |
| 📡 IoT Monitor (আইওটি খামার) | `/farmer/iot` | Real-time soil moisture / temp / humidity + remote pump control |
| 📈 Market Prices (বাজার দর) | `/farmer/prices` | District prices, trend graph, and AI "best time to sell" analysis |
| 👥 Expert Consult (বিশেষজ্ঞ পরামর্শ) | `/farmer/consult` | Book an agriculture officer (simulated bKash payment) |
| 🌱 Seed Store (বীজ বাজার) | `/farmer/seeds` | Browse and order certified seeds (COD / bKash) |
| 📜 History (সেবার ইতিহাস) | `/farmer/history` | Past diagnoses, prescriptions, and bookings |
| 🧑‍🔬 Officer console | `/officer/*` | Slot scheduling, consultation queue, digital prescriptions |
| 🛡️ Admin console | `/admin/*` | Users, officer verification, prices, seeds, specialist activity |

Every farmer screen supports the 🎤 voice button and 🔊 "listen" playback for non-readers.

## 🧱 Tech Stack

- **Framework:** Next.js 14 (App Router) + React 18, TypeScript
- **Styling:** Tailwind CSS, Hind Siliguri (Bangla webfont), lucide-react icons
- **Charts:** Recharts
- **Database:** Supabase (PostgreSQL) — *optional*
- **AI:** Anthropic Claude, OpenAI, OpenRouter, or any OpenAI-compatible endpoint — *optional*
- **Image hosting:** Cloudinary — *optional*
- **Weather:** OpenWeatherMap — *optional*
- **Voice:** Browser Web Speech API (speech-to-text + text-to-speech), Bangla `bn-BD`
- **IoT firmware:** ESP32 (Arduino / C++) with soil-moisture and DHT sensors
- **Hosting:** Vercel

## 🏗️ Architecture

The most important thing to understand is the **keyless "mock mode"** pattern: each external dependency is enabled only when its environment variables are present, and otherwise falls back to a local implementation. This is why the app runs with no setup.

| Concern | Enabled by | Fallback when unset |
|---|---|---|
| Database | `NEXT_PUBLIC_SUPABASE_*` | Browser `localStorage` (seeded with demo data) |
| AI chat & vision | any AI key (see below) | Keyword-matched canned Bangla responses |
| Image upload | `CLOUDINARY_*` | Returns the image as a base64 data-URI |
| IoT state | `NEXT_PUBLIC_SUPABASE_*` | `iot_state.json` file at the project root |
| Weather | `OPENWEATHER_API_KEY` | Hardcoded 7-day Bangla forecast |

**Data layer.** All persistence flows through a single `mockDb` object in `lib/supabase.ts`; UI and API routes never call Supabase directly. Each method branches internally on whether Supabase is configured. In offline mode, `localStorage` keys mirror the database tables (all prefixed `agri_`) and are seeded from constants that shadow `supabase_schema.sql`.

**AI abstraction.** `lib/anthropic.ts` is a multi-provider layer (despite its name). It selects a provider by key priority — OpenAI → OpenRouter → OpenModel → Anthropic — calling the first three over the OpenAI-compatible REST API and Anthropic via its SDK. Models are configurable via `CHAT_MODEL` / `VISION_MODEL`.

**Auth & routing.** Authentication is client-side only (no backend session, no middleware). Login uses a phone number + a fixed demo OTP; the user is stored in `localStorage`. Routes are namespaced by role (`/farmer`, `/officer`, `/admin`) and guarded by a redirect effect in `lib/AuthContext.tsx`.

**IoT loop.** An ESP32 posts sensor readings to `/api/iot` every 5 seconds. In "auto" mode the server decides pump on/off using moisture-threshold hysteresis and returns the desired relay states, which the device applies. The UI can also control the device manually via `/api/iot/control`.

## 📁 Project Structure

```
app/
  layout.tsx            Root layout: role-aware header + bottom nav, providers
  page.tsx              Public marketing landing page
  (auth)/login/         Phone + OTP login / registration
  farmer/               Farmer pages (chat, doctor, irrigation, iot, …)
  officer/              Officer pages (schedule, consultations, prescribe)
  admin/                Admin pages (users, officers, prices, seeds, works)
  api/                  Route handlers (chat, diagnose, weather, iot, …)
components/             BottomNav, PageHeader, VoiceButton
lib/                    supabase (mockDb), anthropic (AI), iot, cloudinary,
                        AuthContext, LanguageContext, static seed data
locales/               bn.json, en.json (custom i18n dictionaries)
iot/esp32_krishibid/    ESP32 Arduino firmware (.ino)
supabase_schema.sql     Full PostgreSQL schema + seed data
```

## 🚀 Getting Started

### Prerequisites

- **Node.js ≥ 18.17** (Node 20 LTS recommended) and **npm**
- Git
- *(Optional)* A Supabase project and API keys for AI / Cloudinary / OpenWeatherMap

Check your versions:

```bash
node -v
npm -v
```

> Don't have Node? Install it from [nodejs.org](https://nodejs.org) (Windows installer or macOS `.pkg`), or use a version manager — [nvm-windows](https://github.com/coreybutler/nvm-windows) on Windows, [nvm](https://github.com/nvm-sh/nvm) on Linux/macOS.

### 1. Clone and install

```bash
git clone <repository-url>
cd bd-krishibid
npm install
```

### 2. Configure environment (optional)

Create a local env file from the example. **This step is optional** — skip it to run in full offline/demo mode.

**Linux / macOS:**

```bash
cp .env.example .env.local
```

**Windows (Command Prompt):**

```cmd
copy .env.example .env.local
```

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env.local
```

Then open `.env.local` and fill in any keys you have (see [Environment Variables](#-environment-variables)). `.env.local` is git-ignored.

### 3. Set up the database (optional)

To use Supabase instead of `localStorage`, create a project at [supabase.com](https://supabase.com), open the **SQL Editor**, paste the contents of `supabase_schema.sql`, and run it. This creates all `agri_*` tables and seeds demo data. Then set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.

### 4. Run the app

```bash
npm run dev      # development server → http://localhost:3000
```

For a production build:

```bash
npm run build
npm start
```

The commands above are identical on Windows, Linux, and macOS.

## 🔑 Demo Login

The app ships with seeded demo accounts. On the login screen, enter one of the phone numbers below and the OTP **`1234`**:

| Role | Phone | Name |
|---|---|---|
| 👨‍🌾 Farmer | `01711111111` | আব্দুর রহমান |
| 🧑‍🔬 Officer | `01722222222` | কৃষিবিদ রফিকুল ইসলাম |
| 🧑‍🔬 Officer | `01722222223` | কৃষিবিদ সালমা আক্তার |
| 🛡️ Admin | `01733333333` | সোহেল রানা |

Any other 11-digit number starts the registration flow.

> ⚠️ The fixed OTP and client-side auth exist for demonstration only and are **not** production-secure.

## 🔧 Environment Variables

All variables are **optional**; each unlocks a real integration and otherwise falls back to mock behavior.

| Variable | Enables |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase database (with the anon key below) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase database |
| `ANTHROPIC_API_KEY` | Claude chat + vision |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` | OpenAI (or compatible) chat + vision |
| `OPENROUTER_API_KEY` | OpenRouter models |
| `OPENMODEL_API_KEY` / `OPENMODEL_BASE_URL` | OpenModel endpoint |
| `CHAT_MODEL` / `VISION_MODEL` | Override the default model names |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary image hosting |
| `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary image hosting |
| `OPENWEATHER_API_KEY` | Live weather for irrigation advice |

**AI provider priority:** if several AI keys are set, the app uses the first available in this order — OpenAI → OpenRouter → OpenModel → Anthropic.

## 📡 IoT Hardware Setup (ESP32)

The smart-irrigation firmware lives in `iot/esp32_krishibid/esp32_krishibid.ino`.

**Hardware:** ESP32 DevKit V1, capacitive soil-moisture sensor, DHT22 (temperature/humidity), 2-channel relay (water pump + auxiliary).

**Wiring:** soil sensor → GPIO 34, pump relay → GPIO 25, aux relay → GPIO 26, DHT → GPIO 4.

**Flash it:**

1. Open the `.ino` file in the Arduino IDE.
2. Install the **ArduinoJson** and **DHT sensor** libraries (Library Manager).
3. Set your Wi-Fi `ssid` / `password` and the `serverUrl` — it defaults to the hosted Vercel endpoint; point it at your own deployment, or at `http://<your-computer-ip>:3000/api/iot` for local testing.
4. Calibrate `DRY_VALUE` / `WET_VALUE` for your sensor, then upload.

The device posts moisture/temperature/humidity every 5 seconds and applies the pump/aux relay states returned by the server.

## ☁️ Deployment

Deploy to **Vercel** (recommended): import the repo, add your environment variables in the project settings, and deploy. The app also runs on any Node host via `npm run build && npm start`.

## 📜 Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint via `next lint` |

## 📝 Notes

- There is currently no automated test suite; verify changes by building and exercising the UI.
- Deeper architecture notes for contributors live in `CLAUDE.md`.
- The `BDKrishibid_*.md` files are presentation and user-manual documents for showcasing the project.
