# 🌾 BDকৃষিবিদ (BD Krishibid) — কৃষকের ডিজিটাল সঙ্গী

AI-powered, Bangla-first, voice-enabled smart farming platform for Bangladeshi farmers (Showcase Edition).
Designed icon-first for low-literacy users on low-end Android phones.

## Features

| Page | Bangla | What it does |
|------|--------|--------------|
| `/chat` | এগ্রিজিপিটি | AI farming assistant (Claude) with voice input + text-to-speech |
| `/crop-doctor` | ফসল ডাক্তার | Snap a leaf photo → Claude Vision diagnoses disease + suggests fertilizer/medicine |
| `/tracker` | ফসল ট্র্যাকার | Crop health & height journal with a progress graph (saved in browser) |
| `/irrigation` | সেচ পরামর্শ | 7-day weather forecast → simple Bangla watering advice |
| `/profit` | লাভ ক্যালকুলেটর | Cost vs. income profit calculator |
| `/prices` | বাজার দর | Market prices, 6-month trend graph, best-market advice |
| `/consult` | বিশেষজ্ঞ পরামর্শ | Book an agriculture officer (mock bKash payment) |
| `/outbreak` | রোগ মানচিত্র | District-wise disease outbreak alerts |

Every screen supports the 🎤 voice button and 🔊 "listen" playback for non-readers.

## Tech stack

- **Next.js 14** (App Router) + **React 18**
- **Tailwind CSS** for styling
- **Recharts** for graphs
- **lucide-react** icons
- **Web Speech API** for Bangla voice in/out
- **Claude API** (chat + vision) and **OpenWeatherMap** (forecast)

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your keys (optional)
npm run dev                  # http://localhost:3000
```

### Environment variables (both optional)

```
ANTHROPIC_API_KEY=    # enables real AgriGPT chat + Crop Doctor vision
OPENWEATHER_API_KEY=  # enables real irrigation forecast
```

Without keys the app still runs fully — chat, diagnosis and weather fall back to
built-in Bangla demo responses, so nothing hard-crashes.

## Build for production

```bash
npm run build
npm start
```

## Project structure

```
app/
  page.js              Home (service grid)
  layout.js            Root layout + bottom nav + Bangla font
  chat|crop-doctor|... Feature pages
  api/                 chat, diagnose, weather route handlers
components/            BottomNav, PageHeader, VoiceButton
lib/                   features, marketData, products (seeded data)
public/manifest.json   PWA manifest
```
