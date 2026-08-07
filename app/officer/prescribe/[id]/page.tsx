"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Markdown from "@/components/Markdown";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, Consultation } from "@/lib/supabase";
import { FileText, Send, User, MapPin, CheckCircle, Loader2 } from "lucide-react";

export default function PrescribePage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const router = useRouter();

  const [booking, setBooking] = useState<Consultation | null>(null);
  
  // Form state
  const [medicineName, setMedicineName] = useState("");
  const [dosage, setDosage] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [notes, setNotes] = useState("");
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const label = (bn: string, en: string) => (locale === "bn" ? bn : en);

  useEffect(() => {
    const loadBooking = async () => {
      try {
        const data = await mockDb.getConsultationById(params.id);
        if (data) {
          setBooking(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadBooking();
  }, [params.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineName || !dosage) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/consultations/${params.id}/prescription`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medicineName,
          dosage,
          productUrl,
          notes,
        }),
      });

      const data = await res.json();
      setSubmitting(false);

      if (res.ok && data.success) {
        setSuccess(label("প্রেসক্রিপশন সফলভাবে জমা দেওয়া হয়েছে!", "Prescription submitted successfully!"));
        setTimeout(() => {
          router.push("/officer");
        }, 1500);
      } else {
        setError(data.error || t("common.error"));
      }
    } catch {
      setSubmitting(false);
      setError(t("common.error"));
    }
  };

  if (!user) return null;

  return (
    <div className="font-bangla">
      <PageHeader
        title={label("প্রেসক্রিপশন পত্র", "Prescription")}
        subtitle={label("কৃষকের ফসলের রোগ নিরাময়ে পরামর্শপত্র তৈরি করুন", "Create a prescription to treat the farmer's crop disease")}
        emoji="📝"
        fallbackUrl="/officer"
      />

      {loading ? (
        <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
          <div className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></div>
          <span className="text-xs text-gray-400 font-bold">{t("common.loading")}</span>
        </div>
      ) : booking ? (
        <div className="p-4 space-y-4">
          {success && (
            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle size={16} className="text-emerald-700 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold">
              ⚠️ {error}
            </div>
          )}

          {/* Farmer Details Summary */}
          <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
            <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
              {label("কৃষকের সাধারণ তথ্য", "Farmer general information")}
            </h3>
            <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-gray-600">
              <div className="flex items-center gap-2">
                <User size={14} className="text-emerald-600" />
                <span>{label("নাম", "Name")}: {booking.farmer_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-emerald-600" />
                <span>{label("পেমেন্ট", "Payment")}: {booking.status === "paid" ? label("পরিশোধিত", "Paid") : booking.status}</span>
              </div>
              <div className="col-span-2 text-[10px] text-gray-400 font-bold">
                {label("স্লট সময়", "Slot time")}: {booking.slot_time}
              </div>
              {booking.created_at && (
                <div className="col-span-2 text-[9px] text-emerald-700/80 font-bold mt-0.5">
                  {locale === "bn" ? "অনুরোধের সময়: " : "Requested: "}
                  {new Date(booking.created_at).toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  })}
                </div>
              )}
            </div>
          </div>

          {/* AI Diagnosis and Symptoms Dossier */}
          {(booking.crop_image || booking.disease_name || booking.symptoms) && (
            <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block border-b border-gray-100 pb-2">
                {label("পরামর্শের বিষয় ও কৃষকের বিবরণ", "Consultation topic and farmer details")}
              </h3>
              <div className="flex flex-col sm:flex-row gap-4 items-start pt-1">
                {booking.crop_image && (
                  <img
                    src={booking.crop_image}
                    alt={label("আক্রান্ত ফসল", "Affected crop")}
                    onClick={() => setActiveImage(booking.crop_image || null)}
                    className="h-24 w-24 rounded-2xl object-cover border border-emerald-100 shadow-sm shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                  />
                )}
                <div className="text-[11px] text-gray-600 font-semibold space-y-2.5 w-full">
                  {booking.disease_name && (
                    <div>
                      <span className="text-gray-400 font-bold block mb-1">{label("পরামর্শের বিষয় / ফসল", "Consultation topic / crop")}:</span>
                      <span className="text-emerald-800 font-bold bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg inline-block">
                        {booking.disease_name}
                      </span>
                    </div>
                  )}
                  {booking.symptoms && (
                    <div>
                      <span className="text-gray-400 font-bold block mb-1">{label("কৃষকের সমস্যা ও পরিকল্পনা বিবরণ", "Farmer problem and plan details")}:</span>
                      <p className="text-gray-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100/50 italic leading-relaxed font-normal whitespace-pre-line">
                        "{booking.symptoms}"
                      </p>
                    </div>
                  )}

                  {/* Detailed AI Report inside Prescribe Page */}
                  {booking.crop_image && (
                    <div className="bg-emerald-50/20 rounded-2xl p-3 border border-emerald-100/30 space-y-2">
                      <div className="text-[10px] text-emerald-800 font-bold tracking-wider uppercase">{label("এআই রোগ বিশ্লেষণ বিবরণ", "AI Diagnostic Details")}</div>
                      <div className="grid grid-cols-2 gap-2 border-b border-emerald-100/15 pb-1.5">
                        <div>
                          <span className="text-gray-400 font-medium">{label("আক্রান্তের মাত্রা", "Severity level")}: </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            booking.severity === "severe" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                            booking.severity === "moderate" ? "bg-orange-50 text-orange-700 border border-orange-100" :
                            "bg-amber-50 text-amber-700 border border-amber-100"
                          }`}>
                            {booking.severity === "severe" ? label("তীব্র", "Severe") : booking.severity === "moderate" ? label("মাঝারি", "Moderate") : label("মৃদু", "Mild")}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 font-medium">{label("সনাক্তকরণ নিশ্চয়তা", "Detection confidence")}: </span>
                          <span className="text-gray-800 font-bold">{(booking.confidence_score ? Number(booking.confidence_score).toFixed(0) : locale === "bn" ? "৯০" : "90")}%</span>
                        </div>
                      </div>
                      {booking.treatment && (
                        <div className="border-b border-emerald-100/15 pb-1.5 leading-relaxed font-semibold text-gray-600">
                          <span className="text-gray-400 font-medium block mb-0.5">{label("এআই প্রস্তাবিত সমাধান", "AI-recommended treatment")}:</span>
                          <Markdown content={booking.treatment} className="text-gray-700 font-normal" />
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-gray-700 font-medium">
                        {booking.ai_medicine_name && (
                          <div>
                            <span className="text-gray-400 block mb-0.5">{label("প্রস্তাবিত ঔষধ", "Suggested medicine")}:</span>
                            <span className="text-emerald-700 font-bold bg-emerald-50/60 px-2 py-0.5 rounded border border-emerald-100/50 inline-block">{booking.ai_medicine_name} {booking.ai_medicine_dosage ? `(${booking.ai_medicine_dosage})` : ""}</span>
                          </div>
                        )}
                        {booking.fertilizer_needed && !["নেই", "None", "None required"].includes(booking.fertilizer_needed) && (
                          <div>
                            <span className="text-gray-400 block mb-0.5">{label("প্রয়োজনীয় সার", "Fertilizers")}:</span>
                            <span className="text-blue-700 font-bold bg-blue-50/60 px-2 py-0.5 rounded border border-blue-100/50 inline-block">{booking.fertilizer_needed}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Prescription Form */}
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-4">
            <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block border-b border-gray-100 pb-2">
              {label("ওষুধ ও প্রয়োগ বিধিমালা", "Medicine and application guidelines")}
            </h3>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">{label("ওষুধের নাম (বাংলা/ইংরেজি)", "Medicine name (Bangla/English)")}</label>
              <input
                type="text"
                required
                value={medicineName}
                onChange={(e) => setMedicineName(e.target.value)}
                placeholder={label("যেমন: রিডোমিল গোল্ড বা ইউরিয়া সার", "e.g., Ridomil Gold or urea fertilizer")}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">{label("প্রয়োগ মাত্রা ও সময়সূচি", "Dosage and schedule")}</label>
              <textarea
                required
                rows={2}
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder={label("যেমন: প্রতি লিটার পানিতে ২ গ্রাম হারে মিশিয়ে সকালে স্প্রে করুন।", "e.g., Mix 2 grams per liter of water and spray in the morning.")}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">{label("ক্রয় লিংক (দারাজ / অনলাইন স্টোর - ঐচ্ছিক)", "Purchase link (Daraz / online store - optional)")}</label>
              <input
                type="url"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">{label("অন্যান্য পরামর্শ ও সতর্কবার্তা", "Other advice and warnings")}</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={label("যেমন: কুয়াশা থাকলে ওষুধ প্রয়োগ করবেন না এবং আক্রান্ত পাতা পুড়িয়ে ফেলুন।", "e.g., Do not apply medicine in fog and burn the affected leaves.")}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !medicineName || !dosage}
              className="tap w-full flex items-center justify-center bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <>
                  <Send size={15} className="mr-1" /> {label("প্রেসক্রিপশন প্রদান করুন", "Submit prescription")}
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        <div className="text-center py-10 text-xs text-gray-400">{label("বুকিং তথ্য পাওয়া যায়নি।", "Booking information not found.")}</div>
      )}

      {/* Lightbox Modal */}
      {activeImage && (
        <div 
          onClick={() => setActiveImage(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="relative max-w-3xl max-h-[85vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={activeImage}
              alt={label("বড় করে ফসলের ছবি", "Enlarged crop view")}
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
