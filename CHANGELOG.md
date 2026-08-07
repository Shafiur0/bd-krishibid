# Changelog — BDকৃষিবিদ (bd-krishibid)

All notable changes to this project are documented here.

---

## [2026-08-06] — Performance & Bug Fix Sprint

### Bug Fixes

#### 1. Crop Auto-Detection — Eggplant & Other Crops Not Recognized
**Problem:** When uploading a photo of an eggplant leaf, the AI correctly diagnosed the disease (e.g. "মোজাইক ভাইরাস") but the dropdown stayed on "আলু (Potato)" because the disease name contained no crop keyword and keyword matching silently failed.

**Fix:**
- pp/api/diagnose/route.ts — Added crop_name as an explicit field in the AI vision prompt. The AI now identifies the crop from the image itself and returns it as one of: ধান | আলু | গম | বেগুন | টমেটো | অন্যান্য.
- pp/farmer/doctor/page.tsx — Result handler now uses data.crop_name directly. Keyword matching kept only as a fallback.
- lib/anthropic.ts — All mock diagnosis responses updated to include crop_name.

**Commits:** 7efe540, d181ef4

---

#### 2. Delete Diagnosis Record Not Working
**Problem:** The trash icon on history records had no effect — records were not deleted.

**Fix:**
- lib/supabase.ts — Added deleteDiagnosis(id) that deletes from both Supabase and localStorage mock DB.
- pp/farmer/history/page.tsx — Connected the trash icon to deleteDiagnosis() with a Bengali confirmation dialog.

**Commits:** 10d72ad, 31e9dd1

---

### Performance Improvements

#### 3. History Page (ইতিহাস) — Slow Loading Fixed

**Phase 1 — Parallel queries** (037578):
- lib/supabase.ts — Added getPrescriptionsByConsultations(ids[]) batch function.
- pp/farmer/history/page.tsx — All 3 data sources fetched with Promise.all() in parallel.

**Phase 2 — Skeleton UI + render optimization** (329ad1f):
- Replaced full-page spinner with animated skeleton placeholder cards.
- Removed unused mounted useState + useEffect (extra render cycle).
- Changed initial loading to alse so tabs render instantly.

**Phase 3 — Stale-while-revalidate cache** (503ad7c):
- Added localStorage cache (gri_history_cache_<userId>).
- On revisits, data shows instantly from cache while Supabase refresh happens in background.
- Added "লোড হচ্ছে..." text with spinner on skeleton.

**Phase 4 — Database indexes** (27283a):
- supabase_schema.sql — Added composite indexes on armer_id + created_at for diagnoses, consultations, and seed orders tables.

---

#### 4. Separate Health Graphs per Crop (9e2366c)
**Problem:** All crops shared one combined health trend graph.

**Fix:**
- pp/farmer/history/page.tsx — Each crop now has its own line chart, title, and trend badge.
- Added crop filter pill bar (সকল ফসল / ধান / আলু / বেগুন etc.).

---

### Files Changed Today

| File | Change |
|---|---|
| pp/api/diagnose/route.ts | Added crop_name to AI prompt schema |
| pp/farmer/doctor/page.tsx | Use crop_name from AI; keyword match as fallback |
| pp/farmer/history/page.tsx | Skeleton UI, cache, graphs, delete, parallel queries |
| lib/supabase.ts | deleteDiagnosis(), batch prescription fetch |
| lib/anthropic.ts | crop_name in all mock responses |
| supabase_schema.sql | Performance indexes |

---

### Live Deployment

Live at: https://bd-krishibid.vercel.app
GitHub: https://github.com/Shafiur0/bd-krishibid
