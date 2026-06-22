"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, Diagnosis, Consultation, Prescription } from "@/lib/supabase";
import { ShieldCheck, MessageSquare, Clipboard, ShoppingCart, HelpCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function HistoryPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [bookings, setBookings] = useState<Consultation[]>([]);
  const [prescriptions, setPrescriptions] = useState<Record<string, Prescription>>({});
  const [tab, setTab] = useState<"diagnose" | "consult">("diagnose");
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [selectedCropFilter, setSelectedCropFilter] = useState("all");

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadHistory = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const diags = await mockDb.getDiagnosesByFarmer(user.id);
      setDiagnoses(diags);

      const consults = await mockDb.getConsultationsByFarmer(user.id);
      setBookings(consults);

      // Fetch prescriptions for paid/completed consultations
      const prescMap: Record<string, Prescription> = {};
      for (const b of consults) {
        const p = await mockDb.getPrescriptionByConsultation(b.id);
        if (p) {
          prescMap[b.id] = p;
        }
      }
      setPrescriptions(prescMap);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user]);

  const sevColor = {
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
    pending: "বকেয়া",
    paid: "পেইড (নিশ্চিত)",
    completed: "সম্পন্ন",
    cancelled: "বাতিল",
  };

  // Extract unique crop names from diagnoses. Default to "Potato/আলু" if empty.
  const uniqueCrops = Array.from(
    new Set(
      diagnoses.map((d) => d.crop_name || (locale === "bn" ? "আলু" : "Potato"))
    )
  );

  // Filter diagnoses based on crop selection
  const filteredDiagnoses = selectedCropFilter === "all"
    ? diagnoses
    : diagnoses.filter((d) => (d.crop_name || (locale === "bn" ? "আলু" : "Potato")) === selectedCropFilter);

  // 1. Prepare data for Recharts line chart (oldest to newest)
  const chartData = [...filteredDiagnoses]
    .reverse()
    .map((d) => {
      const dateStr = new Date(d.created_at).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
        month: "short",
        day: "numeric",
      });
      const val = d.severity === "mild" ? 1 : d.severity === "moderate" ? 2 : 3;
      return {
        date: dateStr,
        severity: val,
        label: d.severity === "mild" ? (locale === "bn" ? "মৃদু" : "Mild") : d.severity === "moderate" ? (locale === "bn" ? "মাঝারি" : "Moderate") : (locale === "bn" ? "তীব্র" : "Severe"),
        disease: d.disease_name,
      };
    });

  // 2. Trend assessment (latest vs previous)
  let trendText = "";
  let trendColor = "";
  let trendIcon = "";

  if (filteredDiagnoses.length >= 2) {
    const latestVal = filteredDiagnoses[0].severity === "mild" ? 1 : filteredDiagnoses[0].severity === "moderate" ? 2 : 3;
    const prevVal = filteredDiagnoses[1].severity === "mild" ? 1 : filteredDiagnoses[1].severity === "moderate" ? 2 : 3;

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
  } else if (filteredDiagnoses.length === 1) {
    trendText = locale === "bn" ? "প্রথম রেকর্ড" : "First Record";
    trendColor = "bg-blue-100 text-blue-800 border-blue-200";
    trendIcon = "🔍";
  }

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={t("common.history")}
        subtitle={locale === "bn" ? "পূর্ববর্তী সেবা ও রোগ সনাক্তকরণের ইতিহাস" : "History of diagnoses and consultations"}
        emoji="📜"
        fallbackUrl="/farmer"
      />

      {/* Tab bar */}
      <div className="px-4 py-3 bg-white border-b border-emerald-100 flex gap-2">
        <button
          onClick={() => setTab("diagnose")}
          className={`tap flex-1 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
            tab === "diagnose"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-50 hover:bg-slate-100 text-gray-500"
          }`}
        >
          🩺 {t("common.doctor")}
        </button>

        <button
          onClick={() => setTab("consult")}
          className={`tap flex-1 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
            tab === "consult"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-50 hover:bg-slate-100 text-gray-500"
          }`}
        >
          📅 {t("common.consult")}
        </button>
      </div>

      <div className="p-4 space-y-4">
        {loading ? (
          <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
            <div className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></div>
            <span className="text-xs text-gray-400 font-bold">{t("common.loading")}</span>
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

              {/* Crop Health Trend Card */}
              {filteredDiagnoses.length > 0 ? (
                <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider block">
                      {locale === "bn" ? "ফসলের স্বাস্থ্য গতিধারা ও তুলনা" : "Crop Health Trend & Comparison"}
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
                        <LineChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="date" stroke="#94a3b8" />
                          <YAxis
                            domain={[0, 4]}
                            ticks={[1, 2, 3]}
                            tickFormatter={(v) => {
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
                              const fill = payload.severity === 3 ? "#ef4444" : payload.severity === 2 ? "#f97316" : "#f59e0b";
                              return <circle cx={cx} cy={cy} r={5} fill={fill} stroke="#fff" strokeWidth={2} />;
                            }}
                            activeDot={{ r: 7, strokeWidth: 1 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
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
                    {diag.image_url && (
                      <img
                        src={diag.image_url}
                        alt={diag.disease_name}
                        className="h-20 w-20 rounded-2xl object-cover shrink-0 border border-emerald-50"
                      />
                    )}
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
                            statusColor[diag.severity] || "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {diag.severity === "severe" ? "তীব্র" : diag.severity === "moderate" ? "মাঝারি" : "মৃদু"}
                        </span>
                      </div>

                      <p className="text-xs text-gray-500 leading-relaxed line-clamp-3">{diag.treatment_text}</p>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-50">
                        <span className="text-[9px] text-gray-400">
                          {new Date(diag.created_at).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        {diag.medicine_name && (
                          <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                            💊 {diag.medicine_name}
                          </span>
                        )}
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
        ) : bookings.length > 0 ? (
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
                        সময়: {booking.slot_time}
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
                    <span className="text-gray-500">পেমেন্ট রেফারেন্স</span>
                    <span className="font-mono text-gray-700 font-bold">{booking.payment_ref || "N/A"}</span>
                  </div>

                  {/* Prescription details if available */}
                  {p ? (
                    <div className="bg-emerald-50/50 rounded-2xl p-3.5 border border-emerald-100 space-y-2.5">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                        <Clipboard size={12} />
                        <span>প্রেসক্রিপশন ও নির্দেশনা</span>
                      </span>
                      <div className="text-xs space-y-1.5 font-semibold text-gray-700">
                        <div className="flex gap-1.5 items-start">
                          <span className="text-emerald-700">ওষুধ:</span>
                          <span>{p.medicine_name}</span>
                        </div>
                        <div className="flex gap-1.5 items-start">
                          <span className="text-emerald-700">মাত্রা:</span>
                          <span>{p.dosage}</span>
                        </div>
                        {p.notes && (
                          <div className="flex gap-1.5 items-start pt-1 border-t border-emerald-100/50">
                            <span className="text-emerald-700">পরামর্শ:</span>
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
                          <span>ওষুধটি সরাসরি কিনুন</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    booking.status === "paid" && (
                      <div className="bg-amber-50/50 rounded-2xl p-3 border border-amber-100 text-amber-800 text-[10px] leading-relaxed flex gap-1.5 items-start">
                        <HelpCircle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                        <span>
                          স্লট সময়ে কৃষি কর্মকর্তা কল করবেন। কথা বলা সম্পন্ন হলে এখানে তিনি প্রেসক্রিপশন প্রদান করবেন।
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
        )}
      </div>
    </div>
  );
}
