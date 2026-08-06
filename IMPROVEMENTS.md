# BDকৃষিবিদ — Improvement Suggestions

Review this list and decide which items you want to implement.
Mark items with ✅ to implement, ❌ to skip, or leave blank to decide later.

---

## 🐛 Bug Fixes (High Priority)

### B1 — Cache not cleared after deleting a diagnosis
**Problem:** When you delete a diagnosis from ইতিহাস, the `localStorage` cache still holds the deleted record.
On the next visit, the deleted item reappears briefly until the fresh fetch completes.
**Files:** `app/farmer/history/page.tsx`
**Fix:** Call `localStorage.removeItem(CACHE_KEY)` inside `deleteDiagnosis()` before reloading.
**Difficulty:** ⭐ Easy (5 min)

---

### B2 — Cache not updated after a new diagnosis
**Problem:** After completing a new diagnosis in ফসল ডাক্তার, the history page still shows old cached data
and the new record does not appear until the cache expires.
**Files:** `app/farmer/doctor/page.tsx`
**Fix:** After saving the diagnosis, clear the history cache key: `localStorage.removeItem(agri_history_cache_<userId>)`.
**Difficulty:** ⭐ Easy (5 min)

---

### B3 — Consultation page has no skeleton / shows full spinner
**Problem:** `app/farmer/consult/page.tsx` uses `loading=true` on init and shows a plain spinner until
all officers are fetched from the API. Same problem the history page had before we fixed it.
**Files:** `app/farmer/consult/page.tsx`
**Fix:** Add skeleton loading cards like we did for history page. No cache needed since officers list changes less often.
**Difficulty:** ⭐ Easy (10 min)

---

### B4 — Seeds page shows full spinner on load
**Problem:** `app/farmer/seeds/page.tsx` also starts with `loading=true` and shows a spinner.
Seeds list rarely changes — perfect candidate for stale-while-revalidate cache.
**Files:** `app/farmer/seeds/page.tsx`
**Fix:** Same skeleton + cache pattern as history page.
**Difficulty:** ⭐ Easy (10 min)

---

### B5 — Cart is lost on page refresh in Seeds page
**Problem:** The shopping cart state is in React `useState` only — if the user refreshes the page or
navigates away, all cart items are lost.
**Files:** `app/farmer/seeds/page.tsx`
**Fix:** Persist cart to `localStorage` with a `useEffect` and restore on mount.
**Difficulty:** ⭐ Easy (10 min)

---

### B6 — No error shown if network is offline during diagnosis
**Problem:** If a farmer loses internet during diagnosis, they see a generic "রোগ নির্ণয় করা যায়নি" error
with no explanation.
**Files:** `app/farmer/doctor/page.tsx`
**Fix:** Check `navigator.onLine` before the API call and show a friendly Bengali offline message.
**Difficulty:** ⭐ Easy (5 min)

---

## ⚡ Performance Improvements

### P1 — Lazy-load Recharts on history page
**Problem:** The history page loads **268KB of JavaScript** on first visit, largely because Recharts is
bundled eagerly. Charts only appear after data loads anyway.
**Files:** `app/farmer/history/page.tsx`
**Fix:** Use `next/dynamic` to lazily import `LineChart`, `ResponsiveContainer` etc.
**Difficulty:** ⭐⭐ Medium (15 min)
**Impact:** Reduces first-load JS by ~80-100KB

---

### P2 — Prefetch history data from the home page
**Problem:** Every time the user navigates to ইতিহাস, there is a loading delay even with the cache
(on first visit).
**Files:** `app/farmer/page.tsx`
**Fix:** On the farmer home page, silently call `mockDb.getDiagnosesByFarmer()` in background
and store to the cache key, so ইতিহাস is instant even on first visit.
**Difficulty:** ⭐⭐ Medium (15 min)

---

### P3 — Image compression feedback during diagnosis upload
**Problem:** When a farmer uploads a large photo, there is no feedback during the compression/upload
phase — the UI just shows a spinner for several seconds.
**Files:** `app/farmer/doctor/page.tsx`
**Fix:** Show a multi-step progress label:
"ছবি প্রস্তুত হচ্ছে..." → "আপলোড হচ্ছে..." → "AI বিশ্লেষণ করছে..."
**Difficulty:** ⭐⭐ Medium (20 min)

---

## ✨ New Features

### F1 — Notification badge on ইতিহাস bottom nav tab
**Problem:** The farmer has no visual cue when a new diagnosis was saved or a prescription was issued.
**Files:** `components/BottomNav.tsx`, `lib/supabase.ts`
**Fix:** Add a small red badge (dot or count) on the ইতিহাস icon when there are unread records since
the last visit. Store "last seen" timestamp in localStorage.
**Difficulty:** ⭐⭐ Medium (20 min)

---

### F2 — Share / Export diagnosis result
**Problem:** Farmers often want to share their diagnosis result with family or another expert via WhatsApp
or show it to a shop for the correct medicine. Currently there is no way to do this.
**Fix:** Add a "শেয়ার করুন" button on the diagnosis result that uses the Web Share API
(`navigator.share()`) to share the disease name, treatment, and medicine as text.
**Difficulty:** ⭐ Easy (15 min)
**Impact:** Very high — extremely useful for rural farmers

---

### F3 — PWA Support (Offline-capable app)
**Problem:** Many farmers are in areas with poor internet. The app currently requires a connection for
every page load.
**Fix:** Add `manifest.json` + `next-pwa` service worker. This lets the app be installed on the home
screen like a native app and work offline with cached data.
**Difficulty:** ⭐⭐⭐ Hard (1-2 hours)
**Impact:** Very high for rural farmers

---

### F4 — Weather mini-widget on Farmer Home page
**Problem:** The farmer has to navigate to the full সেচ পরামর্শ page just to check the weather.
**Files:** `app/farmer/page.tsx`
**Fix:** Add a small weather card on the home page showing current temperature, humidity, and rain
chance using the existing `/api/weather` endpoint.
**Difficulty:** ⭐ Easy (20 min)

---

### F5 — Multi-image upload for diagnosis (2-3 photos)
**Problem:** A single photo of one angle may not give the AI enough information. Uploading multiple
leaf photos (top, underside, close-up) improves accuracy.
**Files:** `app/farmer/doctor/page.tsx`, `app/api/diagnose/route.ts`
**Fix:** Allow uploading up to 3 images. Send all 3 to the Anthropic vision API as multiple `image`
blocks in the same message.
**Difficulty:** ⭐⭐⭐ Hard (1 hour)

---

### F6 — "Favourite" / Pin a diagnosis record
**Problem:** Farmers cannot mark important records. Everything is in date order — it is hard to find
a specific record from months ago.
**Files:** `app/farmer/history/page.tsx`, `lib/supabase.ts`
**Fix:** Add a ⭐ pin button per record. Pinned records show at the top of the list. Store pin state in
localStorage.
**Difficulty:** ⭐⭐ Medium (25 min)

---

### F7 — Search / filter in history page
**Problem:** If a farmer has many records, scrolling through all diagnoses is slow. There is no way to
search by disease name or date.
**Files:** `app/farmer/history/page.tsx`
**Fix:** Add a small search bar above the records that filters by disease name in real-time
(client-side, no extra API call needed).
**Difficulty:** ⭐ Easy (15 min)

---

### F8 — Notification when officer prescription is ready
**Problem:** When an officer writes a prescription for a consultation, the farmer has no idea until
they manually check the history page.
**Fix:** Use browser Notification API (or a visible banner on the home page) to alert the farmer
when a new prescription is available. Check with a polling useEffect on the home page.
**Difficulty:** ⭐⭐ Medium (30 min)

---

## 🔐 Security & Reliability

### S1 — Validate farmerId server-side in API routes
**Problem:** `/api/diagnose`, `/api/consultations` and other routes accept `farmerId` from the
request body but do not verify it matches the authenticated user. Any logged-in user could
theoretically write records for another farmer.
**Files:** `app/api/diagnose/route.ts`, `app/api/consultations/route.ts`
**Fix:** Read the authenticated user from the session/cookie and ignore the client-provided `farmerId`.
**Difficulty:** ⭐⭐ Medium

---

### S2 — Rate-limit the `/api/diagnose` endpoint
**Problem:** The diagnose endpoint calls Anthropic Claude (expensive) and Cloudinary (paid) on every
request. A single user could spam it with thousands of requests costing money.
**Fix:** Add a per-user rate limit using an in-memory counter or Vercel KV: max 10 diagnoses/hour per user.
**Difficulty:** ⭐⭐⭐ Hard

---

## 🎨 UI / Polish

### U1 — Add a "copied!" toast when medicine name is tapped
**Problem:** Farmers often want to copy the medicine name to search for it or send it to someone.
No copy feature exists.
**Fix:** Make the medicine name tappable. On tap, copy to clipboard and show a small "কপি হয়েছে ✓" toast.
**Difficulty:** ⭐ Easy (10 min)

---

### U2 — Animate the diagnosis result appearing
**Problem:** The diagnosis result box appears abruptly with no transition, which feels jarring.
**Fix:** Add a simple `animate-fade-in` CSS animation so the result card slides in smoothly.
**Difficulty:** ⭐ Easy (5 min)

---

### U3 — Empty state illustrations on history page
**Problem:** When history is empty, it shows plain Bengali text "কোন পূর্ববর্তী রেকর্ড নেই।"
with no illustration.
**Fix:** Add a simple SVG/emoji illustration (e.g. 🌱 with a friendly message) for empty states,
similar to modern apps.
**Difficulty:** ⭐ Easy (10 min)

---

## Priority Recommendation

If you want quick wins with maximum impact, do these first:

| # | Item | Time | Impact |
|---|------|------|--------|
| 1 | B1 + B2 — Fix cache bugs | 10 min | 🔴 High |
| 2 | F2 — Share diagnosis | 15 min | 🔴 High |
| 3 | F4 — Weather widget on home | 20 min | 🟡 Medium |
| 4 | F7 — Search in history | 15 min | 🟡 Medium |
| 5 | U1 — Copy medicine name | 10 min | 🟡 Medium |
| 6 | B3 + B4 — Skeleton on consult/seeds | 20 min | 🟡 Medium |
| 7 | F3 — PWA offline support | 2 hrs | 🔴 High (rural users) |

---

*Tell me which items (e.g. "B1, B2, F2, F7") you want to implement and I will do them immediately.*
