# BDকৃষিবিদ (BD Krishibid) 🌾
> **কৃষকের ডিজিটাল সঙ্গী (The Farmer's Digital Companion)**  
> *An AI-powered, bilingual, voice-enabled smart farming platform bridging the gap between farmers, agriculture experts, and real-time market data in Bangladesh.*

---

## 🛑 1. The Problem
Agriculture is the livelihood backbone of Bangladesh, yet rural and smallholder farmers face massive barriers to modern agricultural support:
* **Delayed Crop Diagnostics:** Plant disease outbreaks (e.g., late blight, pests) spread fast, but access to agricultural officers is delayed or non-existent in remote villages.
* **Low Tech-Literacy & Language Barriers:** Most modern tools use text-heavy English interfaces, making them inaccessible for low-literacy or elderly farmers.
* **Inability to Consult Certified Experts:** Accessing verified agricultural scientists is difficult, and there is no simple way to book them or receive verified, written prescriptions.
* **Market Price Insecurity:** Middlemen often exploit the lack of transparent, real-time crop pricing across districts, reducing farmers' profit margins.

---

## 🌱 2. The Solution (BDকৃষিবিদ)
**BDকৃষিবিদ** addresses these challenges by offering a cohesive ecosystem tailored for low-literacy users, with distinct workflows for Farmers, Agriculture Officers, and Admins:

* **AI Crop Doctor (ফসল ডাক্তার):** Farmers upload a leaf photo, and the platform uses Vision AI to diagnose the disease, indicate severity with visual badges, suggest treatments, and track crop health history over time using interactive graphs.
* **Bilingual, Voice-First Interface:** Built icon-first to accommodate low-literacy levels. With **AgriGPT (এগ্রিজিপিটি)**, farmers can ask questions by tapping the microphone icon to speak in Bangla, and the AI answers back out loud via text-to-speech.
* **Human-in-the-Loop Verification:** Farmers can escalate an AI diagnosis to a certified expert by booking a consultation with simulated QR-code payment.
* **Real-time Expert Prescriptions:** Agriculture Officers receive case requests with farmer details, crop history, leaf photos, and symptoms, allowing them to issue official digital prescriptions directly to the farmer's inbox.
* **Unified Market & Weather Hub:** Provides real-time district crop pricing (managed by Admins), weather-guided irrigation advice, and regional disease outbreak maps.

---

## 🛠️ 3. Tech Stack
* **Core Framework:** **Next.js 14** (App Router) + **React 18** for a fast, responsive, mobile-first design.
* **Styling & Layout:** **Tailwind CSS** for responsive screen sizing (optimized for both Android mobile screens and desktop showcases) and **lucide-react** for iconography.
* **AI & Machine Learning:** **Anthropic Claude API** (via OpenModel) powering bilingual chat logic (AgriGPT) and leaf vision analysis (Crop Doctor).
* **Database & Synchronization:** **Supabase (PostgreSQL)** for dynamic cloud-synced data sharing.
* **Showcase/Offline Compatibility:** A custom dual-adapter that falls back to **`localStorage` (Mock Mode)** when cloud credentials are not provided, ensuring 100% functionality with zero setup.
* **Speech Integration:** Native browser **Web Speech API** for Bangla speech-to-text (STT) and text-to-speech (TTS) playback.
* **Data Visualization:** **Recharts** for drawing interactive crop health history graphs and market price trends.
