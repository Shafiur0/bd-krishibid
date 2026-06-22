"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, Consultation, Prescription } from "@/lib/supabase";
import { User, Calendar, CheckSquare, Clipboard, FileText } from "lucide-react";

export default function OfficerConsultationsPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  const [bookings, setBookings] = useState<Consultation[]>([]);
  const [prescriptions, setPrescriptions] = useState<Record<string, Prescription>>({});
  const [tab, setTab] = useState<"active" | "past">("active");
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await mockDb.getConsultationsByOfficer(user.id);
      setBookings(list);

      const prescMap: Record<string, Prescription> = {};
      for (const b of list) {
        const p = await mockDb.getPrescriptionByConsultation(b.id);
        if (p) prescMap[b.id] = p;
      }
      setPrescriptions(prescMap);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const activeBookings = bookings.filter((b) => b.status === "paid" || b.status === "pending");
  const pastBookings = bookings.filter((b) => b.status === "completed" || b.status === "cancelled");

  const statusLabels = {
    pending: "বকেয়া",
    paid: "নিশ্চিত (পেইড)",
    completed: "সম্পন্ন",
    cancelled: "বাতিল",
  };

  const statusColor = {
    pending: "bg-gray-100 text-gray-600 border-gray-200",
    paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
    completed: "bg-blue-100 text-blue-800 border-blue-200",
    cancelled: "bg-rose-100 text-rose-800 border-rose-200",
  };

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title="পরামর্শ রেকর্ড"
        subtitle="আপনার রোগীদের সাথে চলমান ও বিগত সেশনসমূহ দেখুন"
        emoji="👨‍⚕️"
        fallbackUrl="/officer"
      />

      {/* Tabs */}
      <div className="px-4 py-3 bg-white border-b border-emerald-100 flex gap-2">
        <button
          onClick={() => setTab("active")}
          className={`tap flex-1 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
            tab === "active"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-50 hover:bg-slate-100 text-gray-500"
          }`}
        >
          📅 চলমান ({activeBookings.length})
        </button>

        <button
          onClick={() => setTab("past")}
          className={`tap flex-1 flex items-center justify-center rounded-xl text-xs font-bold transition-all ${
            tab === "past"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-50 hover:bg-slate-100 text-gray-500"
          }`}
        >
          📜 সম্পন্ন ({pastBookings.length})
        </button>
      </div>

      <div className="p-4 space-y-4">
        {loading ? (
          <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
            <div className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></div>
            <span className="text-xs text-gray-400 font-bold">{t("common.loading")}</span>
          </div>
        ) : tab === "active" ? (
          activeBookings.length > 0 ? (
            activeBookings.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3"
              >
                <div className="flex justify-between items-start border-b border-slate-50 pb-2.5">
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 leading-tight">{b.farmer_name}</h4>
                    <p className="text-[10px] text-gray-400 font-bold mt-1">সময়: {b.slot_time}</p>
                    {b.created_at && (
                      <p className="text-[9px] text-emerald-700/80 font-bold mt-0.5">
                        {locale === "bn" ? "অনুরোধের সময়: " : "Requested: "}
                        {new Date(b.created_at).toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                      statusColor[b.status]
                    }`}
                  >
                    {statusLabels[b.status]}
                  </span>
                </div>

                {(b.crop_image || b.disease_name || b.symptoms) && (
                  <div className="bg-emerald-50/20 rounded-2xl p-4 border border-emerald-100/50 space-y-3">
                    {b.crop_image ? (
                      <div className="flex gap-4 items-start">
                        <img
                          src={b.crop_image}
                          alt="আক্রান্ত ফসল"
                          onClick={() => setActiveImage(b.crop_image || null)}
                          className="h-16 w-16 rounded-xl object-cover border border-emerald-100 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                        />
                        <div className="text-xs min-w-0 flex-1 space-y-1">
                          <div className="font-bold text-gray-900 text-sm">নির্ণয়কৃত রোগ: {b.disease_name}</div>
                          {b.symptoms && (
                            <p className="text-[11px] text-gray-500 italic leading-normal">
                              লক্ষণ/বিবরণ: "{b.symptoms}"
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs min-w-0 flex-1 space-y-2">
                        {b.disease_name && (
                          <div className="font-bold text-gray-900 text-sm">
                            পরামর্শের বিষয় / ফসল: <span className="text-emerald-700 font-bold">{b.disease_name}</span>
                          </div>
                        )}
                        {b.symptoms && (
                          <div className="text-[11px] text-gray-700 bg-white p-3 rounded-xl border border-slate-100">
                            <span className="font-bold text-emerald-800 block mb-1">কৃষকের সমস্যা ও পরিকল্পনা বিবরণ:</span>
                            <p className="leading-relaxed font-normal whitespace-pre-line text-gray-600">"{b.symptoms}"</p>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* AI Diagnosis Details */}
                    {b.crop_image && (
                      <div className="bg-white rounded-xl p-3 border border-emerald-50 text-[11px] space-y-2 text-gray-600 font-semibold">
                        <div className="text-[10px] text-emerald-800 font-bold tracking-wider uppercase">এআই রোগ বিশ্লেষণ বিবরণ (AI Diagnostic Details)</div>
                        <div className="grid grid-cols-2 gap-2 border-b border-slate-50 pb-1.5">
                          <div>
                            <span className="text-gray-400 font-medium">আক্রান্তের মাত্রা: </span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              b.severity === "severe" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                              b.severity === "moderate" ? "bg-orange-50 text-orange-700 border border-orange-100" :
                              "bg-amber-50 text-amber-700 border border-amber-100"
                            }`}>
                              {b.severity === "severe" ? "তীব্র (Severe)" : b.severity === "moderate" ? "মাঝারি (Moderate)" : "মৃদু (Mild)"}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 font-medium">সনাক্তকরণ নিশ্চয়তা (Confidence): </span>
                            <span className="text-gray-800 font-bold">{(b.confidence_score ? Number(b.confidence_score).toFixed(0) : "৯০")}%</span>
                          </div>
                        </div>
                        {b.treatment && (
                          <div className="border-b border-slate-50 pb-1.5 leading-relaxed">
                            <span className="text-gray-400 font-medium block mb-0.5">এআই প্রস্তাবিত সমাধান (AI Recommended Treatment):</span>
                            <p className="text-gray-700 font-normal">{b.treatment}</p>
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-gray-700 font-medium">
                          {b.ai_medicine_name && (
                            <div>
                              <span className="text-gray-400 block mb-0.5">প্রস্তাবিত ঔষধ (Suggested Medicine):</span>
                              <span className="text-emerald-700 font-bold bg-emerald-50/60 px-2 py-0.5 rounded border border-emerald-100/50 inline-block">{b.ai_medicine_name} {b.ai_medicine_dosage ? `(${b.ai_medicine_dosage})` : ""}</span>
                            </div>
                          )}
                          {b.fertilizer_needed && b.fertilizer_needed !== "নেই" && (
                            <div>
                              <span className="text-gray-400 block mb-0.5">প্রয়োজনীয় সার (Fertilizers):</span>
                              <span className="text-blue-700 font-bold bg-blue-50/60 px-2 py-0.5 rounded border border-blue-100/50 inline-block">{b.fertilizer_needed}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-between items-center pt-2">
                  <div className="text-xs text-emerald-800 font-bold">ফি: ৳{b.fee}</div>
                  <Link
                    href={`/officer/prescribe/${b.id}`}
                    className="tap px-4 flex items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm"
                  >
                    <Clipboard size={14} className="mr-1" /> প্রেসক্রিপশন লিখুন
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 text-xs text-gray-400">কোনো চলমান সেশন নেই।</div>
          )
        ) : pastBookings.length > 0 ? (
          pastBookings.map((b) => {
            const p = prescriptions[b.id];
            return (
              <div
                key={b.id}
                className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3"
              >
                <div className="flex justify-between items-start border-b border-slate-50 pb-2.5">
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 leading-tight">{b.farmer_name}</h4>
                    <p className="text-[10px] text-gray-400 font-bold mt-1">সময়: {b.slot_time}</p>
                  </div>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                      statusColor[b.status]
                    }`}
                  >
                    {statusLabels[b.status]}
                  </span>
                </div>

                {(b.disease_name || b.symptoms) && (
                  <div className="bg-emerald-50/10 rounded-2xl p-3.5 border border-emerald-100/40 text-xs space-y-1.5 text-slate-700 font-semibold leading-relaxed">
                    {b.disease_name && (
                      <div>
                        <span className="text-gray-400 font-medium">পরামর্শের বিষয় / ফসল: </span>
                        <span className="text-emerald-700 font-bold">{b.disease_name}</span>
                      </div>
                    )}
                    {b.symptoms && (
                      <div>
                        <span className="text-gray-400 font-medium block">সমস্যার বিবরণ ও চাষের পরিকল্পনা:</span>
                        <p className="text-gray-600 font-normal mt-0.5 whitespace-pre-line">"{b.symptoms}"</p>
                      </div>
                    )}
                  </div>
                )}

                {p ? (
                  <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 space-y-1.5 text-xs text-gray-600 font-semibold leading-relaxed">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-1 mb-1">
                      <span className="text-[10px] text-emerald-800 font-bold block">💊 প্রদানকৃত প্রেসক্রিপশন:</span>
                      {p.created_at && (
                        <span className="text-[9px] text-gray-400 font-bold">
                          {locale === "bn" ? "প্রদানের সময়: " : "Sent: "}
                          {new Date(p.created_at).toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </span>
                      )}
                    </div>
                    <div>ওষুধ: {p.medicine_name}</div>
                    <div>মাত্রা: {p.dosage}</div>
                    {p.notes && <div>পরামর্শ: {p.notes}</div>}
                  </div>
                ) : (
                  <div className="text-[10px] text-gray-400 italic">কোনো ওষুধ প্রেসক্রাইব করা হয়নি।</div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-10 text-xs text-gray-400">কোনো সম্পন্ন সেশন রেকর্ড নেই।</div>
        )}
      </div>

      {/* Lightbox Modal */}
      {activeImage && (
        <div 
          onClick={() => setActiveImage(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="relative max-w-3xl max-h-[85vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={activeImage}
              alt="Enlarged crop view"
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200"
            />
            <button
              onClick={() => setActiveImage(null)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 font-bold text-sm bg-black/40 px-3 py-1.5 rounded-xl border border-white/20 transition-all"
            >
              {locale === "bn" ? "বন্ধ করুন" : "Close"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
