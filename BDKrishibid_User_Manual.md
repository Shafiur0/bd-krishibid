# BDকৃষিবিদ (BD Krishibid) - User Manual & Operations Guide

Welcome to **BDকৃষিবিদ (BD Krishibid)**! This document serves as a complete user manual and operational guide. It details how the application works, explains the platform architecture, and provides step-by-step instructions on how to operate and demonstrate all of its features.

---

## 1. Project Overview & Key Features

**BDকৃষিবিদ** is a modern, responsive, full-screen digital agriculture assistant tailored to empower farmers and agricultural officers in Bangladesh. It leverages advanced Artificial Intelligence and cloud database technologies to provide real-time support.

### Core Features:
1. **AI Crop Doctor (ফসল ডাক্তার)**: Instantly diagnoses crop diseases from uploaded leaf images using vision AI models, determines severity, and generates localized treatment guides.
2. **Individual Crop Health Tracking**: Enables farmers to filter their historical inputs to view crop-specific health trend graphs and dynamic comparison badges over time.
3. **AgriGPT (কৃষি আলাপন)**: A bilingual conversational assistant (Bangla/English) with voice-recognition capabilities that answers farming-related queries.
4. **Expert Consultation & QR Code Payments**: Farmers can request a review from a registered agricultural officer by scanning an SVG-rendered payment QR Code, sending their leaf photo and symptoms directly to the officer.
5. **Real-time Prescriptions**: Agriculture officers can write digital prescriptions (medicines, dosages, instructions) that instantly sync back to the farmer's inbox.
6. **Market Prices (বাজার দর)**: Real-time tracking of crop prices across various markets in Bangladesh, with analytical updates from the Admin dashboard.
7. **Weather & Irrigation Advisor**: Dynamic weather-linked recommendations to guide daily watering and farming schedules.

---

## 2. System Architecture

The application is built using a modern, scalable web stack:
* **Frontend**: Next.js (React), styled using responsive Tailwind CSS.
* **Localization**: Full bilingual toggle (বাংলা / English) managed via dynamic client state.
* **AI Models**: Integrates with Claude API via OpenModel to support image analysis and natural language processing.
* **Database (Dual-Mode)**:
  * **Mock Mode (Default fallback)**: Operates 100% locally in the browser’s `localStorage`. Ideal for zero-setup offline/live showcases.
  * **Live Mode (Supabase)**: Dynamically activates when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured. Connects to a cloud PostgreSQL database.

---

## 3. User Roles & Access

The application features three distinct role types, each with its own specialized dashboard and capabilities:

```mermaid
graph TD
    A[BDকৃষিবিদ App] --> B[Farmer - 👨‍🌾 কৃষক]
    A --> C[Officer - 🎓 কৃষি কর্মকর্তা]
    A --> D[Admin - ⚙️ অ্যাডমিন]
    
    B --> B1[AI Diagnostics & History]
    B --> B2[AgriGPT Chat]
    B --> B3[Book Review with QR Pay]
    
    C --> C1[Set Schedule Slots]
    C --> C2[Review Crop Diagnostic Cases]
    C --> C3[Issue Digital Prescriptions]
    
    D --> D1[Verify Officers]
    D --> D2[Modify Market Prices]
```

### 1. Farmer (👨‍🌾 কৃষক)
* **Goal**: Diagnose crops, track health trends, check market prices, and request expert consultations.
* **Access**: Can log in using any 11-digit phone number. First-time users register their name, district, and select the crops they grow.

### 2. Agriculture Officer (🎓 কৃষি কর্মকর্তা)
* **Goal**: Receive reviews, examine uploaded crop photos/symptoms, and write prescriptions.
* **Access**: Pre-seeded default officer accounts are available, or new accounts can be self-registered by choosing the "Officer" role during the first-time sign-up.

### 3. Admin (⚙️ অ্যাডমিন)
* **Goal**: Administer platform records, verify newly registered officers (so they can be booked for appointments), and update market rates.
* **Access**: Accessible via the admin phone number `01733333333`.

---

## 4. Step-by-Step Operation Guide

Follow these steps to demonstrate the end-to-end flow of the application during a project showcase.

### Step A: Logging In
1. Go to your live Vercel URL or run `npm run dev` locally and open `http://localhost:3000`.
2. Click **"লগইন / নতুন অ্যাকাউন্ট" (Login / New Account)**.
3. Input any 11-digit phone number (e.g. `01711111111`).
4. Input the OTP bypass code: **`1234`**. Click **Verify**.
5. *If it's a new number*, you will be prompted to enter your Name, District, and select your crops. Under role, select **Farmer (কৃষক)** and complete registration.
6. *If it's an existing number*, you will bypass profile creation and enter the dashboard instantly.

---

### Step B: AI Crop Doctor & Health Tracking (Farmer Flow)
1. From the Farmer Dashboard, click on **"এআই ফসল ডাক্তার" (AI Crop Doctor)**.
2. Select a crop type from the dropdown (e.g., **"আলু" (Potato)**) or write a custom field name (e.g., *"আলু ক্ষেত ১"*).
3. Click the camera icon or **"ছবি আপলোড করুন"** box to upload a photo of an infected leaf.
4. Click **"রোগ বিশ্লেষণ করুন" (Analyze Disease)**.
5. The AI will output:
   * **Disease Name**: (e.g. Late Blight of Potato / আলুর নাবি ধসা রোগ)
   * **Severity Level**: Mild, Moderate, or Severe with visual color codes.
   * **Confidence Score**: Percentage of accuracy.
   * **Medicine & Guidelines**: Specific recommendations.
   * **Comparison Status**: A dynamic banner comparing the current health severity directly against your previous diagnosis for this specific crop (e.g., *"উন্নতি হচ্ছে! severity reduced from Severe to Moderate"*).
6. Click on **"ইতিহাস ও গ্রাফ" (History & Graph)** from the bottom nav.
7. Click the filter buttons at the top to select **"আলু"**. You will see a line graph mapping the severity trend of your potato crop over time.

---

### Step C: Requesting Expert Officer Review
1. After generating your AI diagnosis in **Step B**, scroll down to the bottom of the diagnosis results card.
2. Click **"অফিসারকে পাঠান (কিউআর পেমেন্ট)" (Send to Officer)**.
3. In the modal:
   * Select an available agricultural officer from the dropdown list.
   * Describe the crop symptoms (e.g., *"পাতা শুকিয়ে ঝরে পড়ছে"*).
   * An automatic **payment QR Code** will generate. Scan the QR code simulation and click **"পেমেন্ট নিশ্চিত করুন" (Confirm Payment)**.
4. Your request, including the leaf photo, AI diagnosis, and symptoms, is now successfully transmitted to the selected officer!

---

### Step D: Writing Prescriptions (Officer Flow)
1. Logout of the farmer account, or open a new browser window/incognito session.
2. Log in using one of the pre-seeded expert officer phone numbers:
   * **Phone**: `01722222222` (কৃষিবিদ রফিকুল ইসলাম)
   * **OTP**: `1234`
3. On the **Officer Dashboard**, look at the **"পরামর্শ অনুরোধসমূহ" (Consultation Requests)** section.
4. Locate the request submitted in **Step C** (it will be marked as **"paid"**).
5. Click **"প্রেসক্রিপশন দিন" (Give Prescription)**.
6. Review the farmer's crop photo, the symptoms they wrote, and the AI diagnosis.
7. Fill out the prescription form:
   * **ঔষধের নাম (Medicine Name)**
   * **প্রয়োগ মাত্রা (Dosage)**
   * **পরামর্শ নোট (Expert Advice / Guidelines)**
8. Click **"প্রেসক্রিপশন পাঠান" (Send Prescription)**.

---

### Step E: Reviewing the Prescription (Farmer Flow)
1. Switch back/log in to the **Farmer's account** (`01711111111`).
2. Go to **"পরামর্শ ও প্রেসক্রিপশন" (Consultations & Prescriptions)** on your dashboard or click **"পরামর্শ"** in the bottom navigation.
3. Locate the request. The status will now show **"completed"** (সম্পন্ন).
4. Click **"প্রেসক্রিপশন দেখুন" (View Prescription)** to see the medicine name, dosage, and guidelines written by the officer.

---

### Step F: Verifying New Officers & Updating Prices (Admin Flow)
1. Log in with the admin phone number:
   * **Phone**: `01733333333`
   * **OTP**: `1234`
2. **Verify Officers**: 
   * When a user registers as an officer, they are unverified by default. 
   * On the Admin Dashboard, click **"কর্মকর্তা যাচাইকরণ" (Verify Officers)**.
   * Locate the newly registered officer and click **"যাচাই করুন" (Verify)**. They will now appear on the farmers' booking list!
3. **Market Prices**:
   * Click **"বাজার দর পরিবর্তন" (Update Prices)**.
   * Edit the price per kg for crops (e.g., set Paddy to `35.00` BDT) and save. It will instantly update across all farmer dashboards.

---

## 5. Maintenance and Seeding

If you are using the live **Supabase** connection, you can clear or reset the database records anytime by logging into your Supabase Dashboard, opening the SQL Editor, and running the drop tables section at the top of the [supabase_schema.sql](file:///d:/AgriConnectBD/supabase_schema.sql) file before running the schema creation queries again.
