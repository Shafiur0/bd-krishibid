"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { stripMarkdown } from "@/components/Markdown";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, Diagnosis, Consultation, Prescription, SeedOrder } from "@/lib/supabase";
import { ShieldCheck, MessageSquare, Clipboard, ShoppingCart, HelpCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

// Bumped whenever the cached shape changes. v1 stored the base64 photos, which
// always blew the ~5MB localStorage quota, so every write was silently dropped
// and the cache never actually served anyone.
const CACHE_VERSION = 2;

// Photos are fetched a few at a time. A fast scroll can queue dozens of rows at
// once, and legacy base64 photos run ~300KB each, so an uncapped batch would
// pull megabytes in one request over a rural mobile connection.
const IMAGE_BATCH_SIZE = 6;

// Photos resolved during this browser session, kept at module scope so moving
// between tabs and back does not re-download them. Deliberately not in
// localStorage: these run to tens of megabytes and would blow the quota.
const imageMemo = new Map<string, string>();

/**
 * A diagnosis thumbnail that asks for its photo only once it scrolls into view.
 * Legacy rows keep the photo inline as base64, so a farmer with 70 diagnoses
 * would otherwise pull tens of megabytes to fill 80x80 tiles.
 */
function DiagnosisThumb({
  id,
  src,
  alt,
  onVisible,
}: {
  id: string;
  src: string | undefined;
  alt: string;
  onVisible: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Already resolved: either we have the photo, or we know there isn't one.
    if (src !== undefined) return;

    const el = ref.current;
    if (!el) return;

    // Some older Android browsers in the target market lack IntersectionObserver.
    if (typeof IntersectionObserver === "undefined") {
      onVisible(id);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          onVisible(id);
          observer.disconnect();
        }
      },
      // Start fetching just before the card reaches the viewport.
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [id, src, onVisible]);

  return (
    <div
      ref={ref}
      className="h-20 w-20 rounded-2xl shrink-0 border border-emerald-50 overflow-hidden bg-slate-100 flex items-center justify-center"
    >
      {src ? (
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <span className={src === undefined ? "animate-pulse text-lg" : "text-lg opacity-40"}>🌿</span>
      )}
    </div>
  );
}

export default function HistoryPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const label = (bn: string, en: string) => (locale === "bn" ? bn : en);

  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [bookings, setBookings] = useState<Consultation[]>([]);
  const [seedOrders, setSeedOrders] = useState<SeedOrder[]>([]);
  const [prescriptions, setPrescriptions] = useState<Record<string, Prescription>>({});
  const [tab, setTab] = useState<"diagnose" | "consult" | "seeds">("diagnose");
  const [loading, setLoading] = useState(false);
  const [selectedCropFilter, setSelectedCropFilter] = useState("all");
  const mounted = typeof window !== "undefined";

  // Photos resolved so far. A value of "" means the row has no photo, which
  // stops it being requested again on every scroll.
  const [images, setImages] = useState<Record<string, string>>(() =>
    Object.fromEntries(imageMemo)
  );
  const requestedRef = useRef<Set<string>>(new Set(imageMemo.keys()));
  const pendingRef = useRef<Set<string>>(new Set());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const CACHE_KEY = `agri_history_cache_v${CACHE_VERSION}_${user?.id}`;

  // Held in a ref so the flush can reschedule itself for the next batch without
  // the callback identity changing and restarting every card's observer.
  const scheduleFlushRef = useRef<() => void>(() => {});
  scheduleFlushRef.current = () => {
    if (flushTimerRef.current) return;
    flushTimerRef.current = setTimeout(async () => {
      flushTimerRef.current = null;
      const queued = Array.from(pendingRef.current);
      if (queued.length === 0) return;

      const ids = queued.slice(0, IMAGE_BATCH_SIZE);
      ids.forEach((i) => pendingRef.current.delete(i));

      try {
        const map = await mockDb.getDiagnosisImages(ids);
        setImages((prev) => {
          const next = { ...prev };
          ids.forEach((i) => {
            // "" records that the row simply has no photo, so the card is not
            // asked for again on every scroll.
            next[i] = map[i] || "";
            imageMemo.set(i, next[i]);
          });
          return next;
        });
      } catch (e) {
        console.error(e);
        // Let a failed batch be retried the next time the card is seen.
        ids.forEach((i) => requestedRef.current.delete(i));
      }

      // Anything left over goes out as the next batch.
      if (pendingRef.current.size > 0) scheduleFlushRef.current();
    }, 80);
  };

  // Cards that become visible together are fetched in one query rather than one
  // request each, capped so a fast scroll cannot trigger a huge single request.
  const requestImage = useCallback((id: string) => {
    if (requestedRef.current.has(id)) return;
    requestedRef.current.add(id);
    pendingRef.current.add(id);
    scheduleFlushRef.current();
  }, []);

  useEffect(
    () => () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    },
    []
  );

  const loadHistory = async () => {
    if (!user) return;

    // ---- Stale-while-revalidate: show cached data instantly ----
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { diagnoses: cd, bookings: cb, seedOrders: cs, prescriptions: cp } = JSON.parse(cached);
        setDiagnoses(cd || []);
        setBookings(cb || []);
        setSeedOrders(cs || []);
        setPrescriptions(cp || {});
        // Don't show loading skeleton if we have cache
        setLoading(false);
      } else {
        setLoading(true);
      }
    } catch { setLoading(true); }
    // ------------------------------------------------------------

    try {
      // 1. Fetch diagnoses, consultations, and orders concurrently in parallel.
      //    None of these carry their inline base64 photo — the diagnosis
      //    thumbnails are fetched separately as they scroll into view, and the
      //    consultation photo is not shown on this page at all.
      const [diags, consults, orders] = await Promise.all([
        mockDb.getDiagnosesByFarmer(user.id),
        mockDb.getConsultationsByFarmer(user.id),
        mockDb.getSeedOrdersByFarmer(user.id),
      ]);

      // Auto-migrate any mismatched mock diagnoses in local storage
      let updated = false;
      const migratedDiags = diags.map((d) => {
        const lowercaseDisease = (d.disease_name || "").toLowerCase();
        let correctCrop = d.crop_name;
        if (lowercaseDisease.includes("ধান") || lowercaseDisease.includes("rice") || lowercaseDisease.includes("ব্লাস্ট") || lowercaseDisease.includes("স্পাট")) {
          correctCrop = "ধান";
        } else if (lowercaseDisease.includes("আলু") || lowercaseDisease.includes("potato") || lowercaseDisease.includes("ব্লাইট")) {
          correctCrop = "আলু";
        } else if (lowercaseDisease.includes("গম") || lowercaseDisease.includes("wheat")) {
          correctCrop = "গম";
        } else if (lowercaseDisease.includes("বেগুন") || lowercaseDisease.includes("eggplant")) {
          correctCrop = "বেগুন";
        } else if (lowercaseDisease.includes("টমেটো") || lowercaseDisease.includes("tomato")) {
          correctCrop = "টমেটো";
        }
        
        if (correctCrop !== d.crop_name) {
          updated = true;
          return { ...d, crop_name: correctCrop };
        }
        return d;
      });

      if (updated) {
        // Save back to mock database
        const allDiags = mockDb.getItems<Diagnosis>("agri_diagnoses");
        const updatedAllDiags = allDiags.map((d) => {
          const matched = migratedDiags.find((md) => md.id === d.id);
          return matched ? matched : d;
        });
        mockDb.setItems("agri_diagnoses", updatedAllDiags);
        setDiagnoses(migratedDiags);
      } else {
        setDiagnoses(diags);
      }

      setBookings(consults);
      setSeedOrders(orders);

      // 2. Fetch all prescriptions concurrently in a single batch query
      const consultIds = consults.map((c) => c.id);
      const prescs = await mockDb.getPrescriptionsByConsultations(consultIds);
      
      const prescMap: Record<string, Prescription> = {};
      prescs.forEach((p) => {
        prescMap[p.consultation_id] = p;
      });
      setPrescriptions(prescMap);

      // ---- Save fresh data to cache for next visit ----
      // These rows carry no photo now, so the payload is a few tens of KB and
      // comfortably inside the quota.
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          diagnoses: updated ? migratedDiags : diags,
          bookings: consults,
          seedOrders: orders,
          prescriptions: prescMap,
          cachedAt: new Date().toISOString(),
        }));
      } catch {
        // Quota or private-mode failure — drop any stale entry so the next
        // visit refetches instead of showing something half-written.
        try { localStorage.removeItem(CACHE_KEY); } catch { /* ignore */ }
      }
      // -------------------------------------------------
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const deleteDiagnosis = async (id: string) => {
    if (!confirm(locale === "bn" ? "আপনি কি এই রোগ নির্ণয়ের রেকর্ডটি মুছে ফেলতে চান?" : "Are you sure you want to delete this record?")) return;
    try {
      await mockDb.deleteDiagnosis(id);

      // Drop the cache first, otherwise the reload paints the deleted row again
      // from cache before the fresh fetch lands.
      setDiagnoses((prev) => prev.filter((d) => d.id !== id));
      imageMemo.delete(id);
      requestedRef.current.delete(id);
      try {
        localStorage.removeItem(CACHE_KEY);
      } catch { /* ignore storage errors */ }

      // Reload history
      loadHistory();
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    // Retire the v1 cache, which held base64 photos and could occupy the whole
    // localStorage budget without ever being readable.
    try {
      if (user?.id) localStorage.removeItem(`agri_history_cache_${user.id}`);
    } catch { /* ignore storage errors */ }
    loadHistory();
  }, [user]);

  const sevColor = {
    healthy: "bg-emerald-100 text-emerald-800 border-emerald-200",
    mild: "bg-amber-100 text-amber-800 border-amber-200",
    moderate: "bg-orange-100 text-orange-800 border-orange-200",
    severe: "bg-rose-100 text-rose-800 border-rose-200",
  };

  const statusColor = {
    pending: "bg-gray-100 text-gray-600 border-gray-200",
    paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
    completed: "bg-blue-100 text-blue-800 border-blue-200",
    cancelled: "bg-rose-100 text-rose-800 border-rose-200",
  };

  const statusLabels = {
    pending: label("বকেয়া", "Pending"),
    paid: label("পেইড (নিশ্চিত)", "Paid (Confirmed)"),
    completed: label("সম্পন্ন", "Completed"),
    cancelled: label("বাতিল", "Cancelled"),
  };

  // Extract unique crop names from diagnoses. Default to "Potato/আলু" if empty.
  const uniqueCrops = Array.from(
    new Set(
      diagnoses.map((d) => d.crop_name || (locale === "bn" ? "আলু" : "Potato"))
    )
  );

  // Filter diagnoses based on crop selection
  // Filter diagnoses based on crop selection
  const filteredDiagnoses = selectedCropFilter === "all"
    ? diagnoses
    : diagnoses.filter((d) => (d.crop_name || (locale === "bn" ? "আলু" : "Potato")) === selectedCropFilter);

  // Helper function to prepare chart data and trend details for a specific crop's diagnoses
  const getChartDetails = (cropDiagnoses: Diagnosis[]) => {
    const chartData = [...cropDiagnoses]
      .reverse()
      .map((d) => {
        const dateStr = new Date(d.created_at).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
          month: "short",
          day: "numeric",
        });
        const val = d.severity === "healthy" ? 0 : d.severity === "mild" ? 1 : d.severity === "moderate" ? 2 : 3;
        return {
          date: dateStr,
          severity: val,
          label: d.severity === "healthy" ? (locale === "bn" ? "সুস্থ" : "Healthy") : d.severity === "mild" ? (locale === "bn" ? "মৃদু" : "Mild") : d.severity === "moderate" ? (locale === "bn" ? "মাঝারি" : "Moderate") : (locale === "bn" ? "তীব্র" : "Severe"),
          disease: d.disease_name,
        };
      });

    let trendText = "";
    let trendColor = "";
    let trendIcon = "";

    if (cropDiagnoses.length >= 2) {
      const latestVal = cropDiagnoses[0].severity === "healthy" ? 0 : cropDiagnoses[0].severity === "mild" ? 1 : cropDiagnoses[0].severity === "moderate" ? 2 : 3;
      const prevVal = cropDiagnoses[1].severity === "healthy" ? 0 : cropDiagnoses[1].severity === "mild" ? 1 : cropDiagnoses[1].severity === "moderate" ? 2 : 3;

      if (latestVal < prevVal) {
        trendText = locale === "bn" ? "অবস্থার উন্নতি হচ্ছে" : "Health Improving";
        trendColor = "bg-emerald-100 text-emerald-800 border-emerald-200";
        trendIcon = "📈";
      } else if (latestVal > prevVal) {
        trendText = locale === "bn" ? "অবস্থার অবনতি হচ্ছে" : "Health Worsening";
        trendColor = "bg-rose-100 text-rose-800 border-rose-200";
        trendIcon = "📉";
      } else {
        trendText = locale === "bn" ? "অবস্থা স্থিতিশীল" : "Health Stable";
        trendColor = "bg-amber-100 text-amber-800 border-amber-200";
        trendIcon = "➡️";
      }
    } else if (cropDiagnoses.length === 1) {
      trendText = locale === "bn" ? "প্রথম রেকর্ড" : "First Record";
      trendColor = "bg-blue-100 text-blue-800 border-blue-200";
      trendIcon = "🔍";
    }

    return { chartData, trendText, trendColor, trendIcon };
  };

  // Determine which crops to display charts for
  const cropsToShow = selectedCropFilter === "all" ? uniqueCrops : [selectedCropFilter];

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={t("common.history")}
        subtitle={locale === "bn" ? "পূর্ববর্তী সেবা ও রোগ সনাক্তকরণের ইতিহাস" : "History of diagnoses and consultations"}
        emoji="📜"
        fallbackUrl="/farmer"
      />

      {/* Tab bar */}
      <div className="px-4 py-3 bg-white border-b border-emerald-100 flex gap-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setTab("diagnose")}
          className={`tap flex-1 min-w-[90px] py-2 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
            tab === "diagnose"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-50 hover:bg-slate-100 text-gray-500"
          }`}
        >
          🩺 {t("common.doctor")}
        </button>

        <button
          onClick={() => setTab("consult")}
          className={`tap flex-1 min-w-[90px] py-2 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
            tab === "consult"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-50 hover:bg-slate-100 text-gray-500"
          }`}
        >
          📅 {t("common.consult")}
        </button>

        <button
          onClick={() => setTab("seeds")}
          className={`tap flex-1 min-w-[90px] py-2 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
            tab === "seeds"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-50 hover:bg-slate-100 text-gray-500"
          }`}
        >
          🌱 {t("seeds.historyTab")}
        </button>
      </div>

      <div className="p-4 space-y-4">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="flex items-center gap-2 px-1 pb-1">
              <div className="animate-spin h-3.5 w-3.5 border-2 border-emerald-500 border-t-transparent rounded-full shrink-0" />
              <span className="text-xs font-bold text-emerald-600">{locale === "bn" ? "লোড হচ্ছে..." : "Loading..."}</span>
            </div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-4 card-shadow border border-slate-100">
                <div className="flex gap-3 items-start">
                  <div className="w-16 h-16 rounded-xl bg-slate-200 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded-lg w-3/4" />
                    <div className="h-3 bg-slate-100 rounded-lg w-1/2" />
                    <div className="h-3 bg-slate-100 rounded-lg w-full" />
                    <div className="h-3 bg-slate-100 rounded-lg w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : tab === "diagnose" ? (
          diagnoses.length > 0 ? (
            <>
              {/* Crop Filter Pill List */}
              <div className="flex flex-wrap gap-2 items-center bg-white p-4 rounded-3xl card-shadow border border-emerald-50/50">
                <span className="text-xs font-bold text-gray-500 mr-1">
                  {locale === "bn" ? "ফসল ফিল্টার:" : "Filter Crop:"}
                </span>
                <button
                  onClick={() => setSelectedCropFilter("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedCropFilter === "all"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "bg-slate-50 hover:bg-slate-100 text-gray-500"
                  }`}
                >
                  {locale === "bn" ? "সকল ফসল" : "All Crops"}
                </button>
                {uniqueCrops.map((cropName) => (
                  <button
                    key={cropName}
                    onClick={() => setSelectedCropFilter(cropName)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      selectedCropFilter === cropName
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-slate-50 hover:bg-slate-100 text-gray-500"
                    }`}
                  >
                    {cropName}
                  </button>
                ))}
              </div>

              {/* Crop Health Trend Cards */}
              {cropsToShow.length > 0 ? (
                cropsToShow.map((crop) => {
                  const cropDiags = diagnoses.filter((d) => (d.crop_name || (locale === "bn" ? "আলু" : "Potato")) === crop);
                  if (cropDiags.length === 0) {
                    return (
                      <div key={crop} className="bg-white rounded-3xl p-6 text-center text-xs text-gray-400 card-shadow border border-emerald-50/50">
                        {locale === "bn" ? `"${crop}" ফসলের কোন রোগ নির্ণয়ের ইতিহাস নেই।` : `No history found for crop "${crop}".`}
                      </div>
                    );
                  }
                  
                  const { chartData, trendText, trendColor, trendIcon } = getChartDetails(cropDiags);
                  
                  return (
                    <div key={crop} className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider block">
                          {locale === "bn" ? `ফসলের স্বাস্থ্য গতিধারা ও তুলনা (${crop})` : `Health Trend: ${crop}`}
                        </h3>
                        {trendText && (
                          <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${trendColor}`}>
                            <span>{trendIcon}</span>
                            <span>{trendText}</span>
                          </span>
                        )}
                      </div>

                      {/* Custom Legend */}
                      <div className="flex gap-4 text-[9px] text-gray-400 font-semibold justify-center">
                        <div className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          <span>{locale === "bn" ? "সুস্থ (Healthy)" : "Healthy"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                          <span>{locale === "bn" ? "তীব্র (Severe)" : "Severe"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                          <span>{locale === "bn" ? "মাঝারি (Moderate)" : "Moderate"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          <span>{locale === "bn" ? "মৃদু (Mild)" : "Mild"}</span>
                        </div>
                      </div>

                      <div className="h-44 w-full text-xs font-bold text-gray-400">
                        {mounted && (
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="date" stroke="#94a3b8" />
                              <YAxis
                                domain={[0, 4]}
                                ticks={[0, 1, 2, 3]}
                                tickFormatter={(v) => {
                                  if (v === 0) return locale === "bn" ? "সুস্থ" : "Healthy";
                                  if (v === 1) return locale === "bn" ? "মৃদু" : "Mild";
                                  if (v === 2) return locale === "bn" ? "মাঝারি" : "Mod";
                                  if (v === 3) return locale === "bn" ? "তীব্র" : "Sev";
                                  return "";
                                }}
                                stroke="#94a3b8"
                              />
                              <Tooltip
                                formatter={(value: any, name: string, props: any) => {
                                  if (name === "severity") {
                                    return [props.payload.label, locale === "bn" ? "তীব্রতা" : "Severity"];
                                  }
                                  return [value, name];
                                }}
                                labelFormatter={(label) => `${locale === "bn" ? "তারিখ" : "Date"}: ${label}`}
                              />
                              <Line
                                type="monotone"
                                dataKey="severity"
                                stroke="#1D9E75"
                                strokeWidth={3}
                                dot={(props: any) => {
                                  const { cx, cy, payload } = props;
                                  const fill = payload.severity === 3 ? "#ef4444" : payload.severity === 2 ? "#f97316" : payload.severity === 1 ? "#f59e0b" : "#10b981";
                                  return <circle cx={cx} cy={cy} r={5} fill={fill} stroke="#fff" strokeWidth={2} />;
                                }}
                                activeDot={{ r: 7, strokeWidth: 1 }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-white rounded-3xl p-6 text-center text-xs text-gray-400 card-shadow border border-emerald-50/50">
                  {locale === "bn" ? "এই ফসলের কোন রোগ নির্ণয়ের ইতিহাস নেই।" : "No history found for this crop."}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredDiagnoses.map((diag) => (
                  <div
                    key={diag.id}
                    className="bg-white rounded-3xl p-4 card-shadow border border-emerald-50/50 flex gap-4"
                  >
                    <DiagnosisThumb
                      id={diag.id}
                      src={diag.image_url ?? images[diag.id]}
                      alt={diag.disease_name}
                      onVisible={requestImage}
                    />
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <div className="flex justify-between items-start gap-1">
                        <div className="flex flex-col gap-1 min-w-0">
                          <h4 className="text-sm font-bold text-gray-800 leading-tight truncate">{diag.disease_name}</h4>
                          {diag.crop_name && (
                            <span className="text-[9px] bg-slate-50 text-emerald-800 font-semibold px-2 py-0.5 rounded border border-emerald-50 w-fit">
                              🌱 {diag.crop_name}
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                            sevColor[diag.severity as "healthy" | "mild" | "moderate" | "severe"] || "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {diag.severity === "healthy" ? label("সুস্থ", "Healthy") : diag.severity === "severe" ? label("তীব্র", "Severe") : diag.severity === "moderate" ? label("মাঝারি", "Moderate") : label("মৃদু", "Mild")}
                        </span>
                      </div>

                      <p className="text-xs text-gray-500 leading-relaxed line-clamp-3">{stripMarkdown(diag.treatment_text)}</p>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-50">
                        <span className="text-[9px] text-gray-400">
                          {new Date(diag.created_at).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <div className="flex items-center gap-2">
                          {diag.medicine_name && (
                            <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                              💊 {diag.medicine_name}
                            </span>
                          )}
                          <button
                            onClick={() => deleteDiagnosis(diag.id)}
                            className="text-red-500 hover:text-red-700 text-[10px] font-bold p-1 rounded hover:bg-red-50 transition-all flex items-center justify-center border border-transparent hover:border-red-100"
                            title={locale === "bn" ? "মুছে ফেলুন" : "Delete"}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-xs text-gray-400">
              {locale === "bn" ? "কোন পূর্ববর্তী রোগ সনাক্তকরণের রেকর্ড নেই।" : "No diagnoses recorded yet."}
            </div>
          )
        ) : tab === "consult" ? (
          bookings.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {bookings.map((booking) => {
                const p = prescriptions[booking.id];
                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3.5"
                  >
                    <div className="flex justify-between items-start border-b border-slate-50 pb-2.5">
                      <div>
                        <h4 className="text-sm font-bold text-gray-800 leading-tight">{booking.officer_name}</h4>
                        <p className="text-[10px] text-gray-400 font-semibold mt-1">
                          {label("সময়", "Time")}: {booking.slot_time}
                        </p>
                      </div>
                      <span
                        className={`text-[9px] font-bold px-2.5 py-0.5 rounded-full border ${
                          statusColor[booking.status] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {statusLabels[booking.status] || booking.status}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">{label("পেমেন্ট রেফারেন্স", "Payment reference")}</span>
                      <span className="font-mono text-gray-700 font-bold">{booking.payment_ref || "N/A"}</span>
                    </div>

                    {/* Prescription details if available */}
                    {p ? (
                      <div className="bg-emerald-50/50 rounded-2xl p-3.5 border border-emerald-100 space-y-2.5">
                        <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                          <Clipboard size={12} />
                          <span>{label("প্রেসক্রিপশন ও নির্দেশনা", "Prescription and instructions")}</span>
                        </span>
                        <div className="text-xs space-y-1.5 font-semibold text-gray-700">
                          <div className="flex gap-1.5 items-start">
                            <span className="text-emerald-700">{label("ওষুধ", "Medicine")}:</span>
                            <span>{p.medicine_name}</span>
                          </div>
                          <div className="flex gap-1.5 items-start">
                            <span className="text-emerald-700">{label("মাত্রা", "Dosage")}:</span>
                            <span>{p.dosage}</span>
                          </div>
                          {p.notes && (
                            <div className="flex gap-1.5 items-start pt-1 border-t border-emerald-100/50">
                              <span className="text-emerald-700">{label("পরামর্শ", "Advice")}:</span>
                              <span className="font-normal text-gray-600">{p.notes}</span>
                            </div>
                          )}
                          {p.created_at && (
                            <div className="text-[9px] text-gray-400 font-bold pt-1.5 border-t border-emerald-100/30 text-right">
                              {locale === "bn" ? "প্রদানের তারিখ: " : "Prescribed on: "}
                              {new Date(p.created_at).toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </div>
                          )}
                        </div>

                        {p.product_url && (
                          <a
                            href={p.product_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tap flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold shadow-sm w-full"
                          >
                            <ShoppingCart size={12} />
                            <span>{label("ওষুধটি সরাসরি কিনুন", "Buy the medicine directly")}</span>
                          </a>
                        )}
                      </div>
                    ) : (
                      booking.status === "paid" && (
                        <div className="bg-amber-50/50 rounded-2xl p-3 border border-amber-100 text-amber-800 text-[10px] leading-relaxed flex gap-1.5 items-start">
                          <HelpCircle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                          <span>
                            {label("স্লট সময়ে কৃষি কর্মকর্তা কল করবেন। কথা বলা সম্পন্ন হলে এখানে তিনি প্রেসক্রিপশন প্রদান করবেন।", "The officer will call at the slot time. After the conversation, they will provide a prescription here.")}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-xs text-gray-400">
              {locale === "bn" ? "কোন বুকিংয়ের ইতিহাস নেই।" : "No bookings recorded yet."}
            </div>
          )
        ) : seedOrders.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {seedOrders.map((order) => {
              const statusColorMap = {
                pending: "bg-amber-100 text-amber-800 border-amber-200",
                processing: "bg-blue-100 text-blue-800 border-blue-200",
                shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
                delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
                cancelled: "bg-rose-100 text-rose-800 border-rose-200"
              };

              const statusLabelMap = {
                pending: locale === "bn" ? "বকেয়া (Pending)" : "Pending",
                processing: locale === "bn" ? "প্রক্রিয়াকরণ (Processing)" : "Processing",
                shipped: locale === "bn" ? "পাঠানো হয়েছে (Shipped)" : "Shipped",
                delivered: locale === "bn" ? "পৌঁছেছে (Delivered)" : "Delivered",
                cancelled: locale === "bn" ? "বাতিল (Cancelled)" : "Cancelled"
              };

              return (
                <div key={order.id} className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3.5">
                  <div className="flex justify-between items-start border-b border-slate-50 pb-2.5">
                    <div>
                      <h4 className="text-xs font-mono font-bold text-emerald-800">#{order.id}</h4>
                      <span className="text-[10px] text-gray-400 font-bold block mt-0.5">
                        {new Date(order.created_at).toLocaleString(locale === "bn" ? "bn-BD" : "en-US")}
                      </span>
                    </div>
                    <span className={`text-[9px] font-bold px-2.5 py-0.5 rounded-full border ${statusColorMap[order.status]}`}>
                      {statusLabelMap[order.status]}
                    </span>
                  </div>

                  {/* Items List */}
                  <div className="space-y-1.5 text-xs font-semibold">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">
                      {t("seeds.itemsOrdered")}
                    </span>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-gray-700 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                        <span>{locale === "bn" ? item.name : item.name_en}</span>
                        <span>{item.quantity} {t("seeds.kg")} x ৳{item.price}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center text-xs border-t border-slate-50 pt-2.5 font-bold">
                    <span className="text-gray-500 font-semibold">{t("seeds.total")}</span>
                    <span className="text-emerald-800 text-sm">৳{order.total_amount}</span>
                  </div>

                  <div className="text-[10px] text-gray-500 space-y-1 font-semibold">
                    <div className="flex gap-1">
                      <span className="text-gray-400">{t("seeds.shippingAddress")}:</span>
                      <span className="text-gray-700 font-medium">{order.shipping_address}</span>
                    </div>
                    <div className="flex gap-1 items-center">
                      <span className="text-gray-400">{locale === "bn" ? "পেমেন্ট:" : "Payment:"}</span>
                      <span className="text-gray-700 font-medium">
                        {order.payment_method === "cod" ? t("seeds.cod") : t("seeds.bkash")}
                        {order.bkash_number && ` (${order.bkash_number})`}
                      </span>
                    </div>
                    {order.transaction_id && (
                      <div className="flex gap-1 items-center font-mono">
                        <span className="text-gray-400">TrxID:</span>
                        <span className="text-gray-600">{order.transaction_id}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10 text-xs text-gray-400">
            {locale === "bn" ? "কোন বীজের অর্ডারের ইতিহাস নেই।" : "No seed orders placed yet."}
          </div>
        )}
      </div>
    </div>
  );
}
