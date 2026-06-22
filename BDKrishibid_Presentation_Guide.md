# BDকৃষিবিদ (BD Krishibid) - Project Showcase Presentation Guide

Use this guide as your script and step-by-step demonstration checklist during your project presentation. It details what to say (Talking Points), what features to show, and exactly what to click for each of the three panels.

---

## 📋 Part 1: Introduction & Elevator Pitch (Slide 1)

* **What to Say**:
  > *"Good morning/afternoon, everyone. Welcome to **BDকৃষিবিদ (BD Krishibid)**—a modern, full-screen digital helper platform designed to bridge the gap between farmers, agriculture experts (officers), and real-time market data in Bangladesh. Farming in Bangladesh is facing critical challenges: plant disease outbreaks, lack of direct access to expert agricultural scientists, and unpredictable market prices. BDকৃষিবিদ addresses all three by offering AI-powered automated diagnostics, direct human expert reviews with QR payments, and real-time market trends."*

* **Key Tech Stack to Highlight to Judges**:
  * **Frontend**: Next.js (React), Tailwind CSS (Full-screen widescreen layout, responsive on desktop and mobile).
  * **AI Intelligence**: Anthropic Claude API via OpenModel (providing AgriGPT chat and vision-based Crop Doctor).
  * **Database**: Supabase PostgreSQL database fallback to browser `localStorage` (highly compatible, fully serverless).

---

## 👨‍🌾 Part 2: The Farmer Panel (কৃষক প্যানেল)

### 1. Key Features
* **Bilingual Switch**: Toggle the entire website instantly between English and Bangla at the top right.
* **AI Crop Doctor**: Vision analysis of infected crop leaves.
* **Individual Crop Health Tracker**: Filters history records to display line graphs of severity trends for specific fields (e.g., Rice, Potato).
* **AgriGPT Chatbot**: Voice-enabled conversational AI to answer general farming questions.
* **Weather & Irrigation Advisor**: Live weather-guided recommendations.
* **Market Rates Panel**: Tracks crop pricing across districts.
* **Expert Review Booking**: Integrates SVG QR payments to book agriculture officers for diagnostic validation.

### 2. Live Demonstration Clicks (Show the Judges)
1. **Log In**: Open the page, type `01711111111`, input OTP `1234`, and log in.
2. **Bilingual Toggle**: Click **"English"** at the top right, then click **"বাংলা"** back to show the smooth localization.
3. **AI Crop Doctor Diagnosis**:
   * Click on the **"এআই ফসল ডাক্তার" (AI Crop Doctor)** card.
   * Under crop type, choose **"আলু" (Potato)**.
   * Click **"ছবি আপলোড করুন"** and upload a photo of a diseased potato leaf.
   * Click **"রোগ বিশ্লেষণ করুন" (Analyze)**.
   * *Highlight*: Point out the severity badge, confidence score, medicine recommendations, and the **comparison status banner** that shows whether the leaf is getting better or worse compared to the last diagnosis.
4. **Historical Severity Trends**:
   * Go to **"ইতিহাস ও গ্রাফ" (History & Graph)** in the bottom navigation.
   * Filter the list by **"আলু"**.
   * *Highlight*: Point out the dynamic line chart displaying the severity trend (Mild -> Moderate -> Severe) of this specific crop over time.
5. **Requesting Expert Review (QR Payment)**:
   * Go back to the AI Crop Doctor result.
   * Click **"অফিসারকে পাঠান (কিউআর পেমেন্ট)" (Send to Officer)**.
   * Select **"কৃষিবিদ রফিকুল ইসলাম"** from the dropdown.
   * Type in symptoms: *"পাতা পুড়ে কালো হয়ে যাচ্ছে"* (Leaves are burning black).
   * *Highlight*: Show the generated payment **QR Code**. Scan/Click **"পেমেন্ট নিশ্চিত করুন"** to complete the mock transaction.

---

## 🎓 Part 3: The Agriculture Scientists/Officers Panel

### 1. Key Features
* **Active Slots Configurator**: Allows officers to define their daily available booking hours.
* **Direct Farmer Review Inbox**: Receives payment-confirmed review requests containing the farmer's crop photo, described symptoms, and the AI diagnosis metadata.
* **Digital Prescription Creator**: Allows experts to write, edit, and send prescriptions directly to the farmer.

### 2. Live Demonstration Clicks (Show the Judges)
1. **Log In**: Click Logout. Enter the officer number: **`01722222222`**, input OTP **`1234`**, and verify.
2. **Review Requests**:
   * On the dashboard, locate the new pending consultation case under **"পরামর্শ অনুরোধসমূহ" (Consultations)**. It is marked as **"paid"**.
   * Click **"প্রেসক্রিপশন দিন" (Write Prescription)**.
3. **Draft Prescription**:
   * Point to the farmer's crop photo, the symptoms they wrote, and the AI disease findings.
   * Type a medicine name (e.g. *"ম্যানকোজেব ২ গ্রাম/লিটার পানিতে"*).
   * Type the dosage (e.g. *"সপ্তাহে ২ বার স্প্রে করুন"*).
   * Click **"প্রেসক্রিপশন পাঠান" (Send Prescription)**.
4. *Highlight to Judges*: Explain that this provides a crucial **human-in-the-loop validation layer**. While AI diagnostics are fast, actual agricultural scientists double-check the recommendations to prevent crop damage.

---

## ⚙️ Part 4: The Admin Panel (অ্যাডমিন প্যানেল)

### 1. Key Features
* **Officer Verification Control**: Security gate to check and verify newly registered agriculture officers before they can be booked by farmers.
* **Global Market pricing Controller**: Update prices for crops, which instantly syncs across the network.

### 2. Live Demonstration Clicks (Show the Judges)
1. **Log In**: Logout and log in using the Admin phone number: **`01733333333`**, OTP **`1234`**.
2. **Verification Demo**:
   * Click **"কর্মকর্তা যাচাইকরণ" (Verify Officers)**.
   * Show that newly registered officers are listed here. Click **"যাচাই করুন" (Verify)** to approve their status.
3. **Market Price Update**:
   * Click **"বাজার দর পরিবর্তন" (Market Prices)**.
   * Edit the price of "ধান" (Paddy) to `35.00` BDT and click Save.
   * Explain that this updates the official government agriculture pricing index shown on all farmers' dashboards.

---

## 🏆 Part 5: Summary of "Wow Factors" (Why we should get top marks)

Explain these points as your closing remarks:
1. **Widescreen Responsive UI**: The layout expands beautifully on desktops/tablets, but adapts into a streamlined centered container resembling a clean, professional app on mobile devices.
2. **Hybrid Database Fallback**: Built with dual database adapters. Demonstrators can run it anywhere with browser-local fallback with zero database connection setup, or connect the same code to live shared Supabase tables in one line of configuration.
3. **Voice Input Integration**: Farmers don't need to struggle typing out lengthy text; they can tap the microphone button in AgriGPT and talk in Bangla.
4. **Human-in-the-Loop Validation**: Combines state-of-the-art vision models with direct human expert access, ensuring farmers receive validated guidance.
