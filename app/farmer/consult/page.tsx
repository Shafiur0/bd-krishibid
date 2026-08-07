"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { OfficerProfile } from "@/lib/supabase";
import { Search, Calendar, Star, DollarSign, X, CheckCircle, ShieldCheck } from "lucide-react";

export default function ExpertConsultationPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const label = (bn: string, en: string) => (locale === "bn" ? bn : en);
  const router = useRouter();

  const [officers, setOfficers] = useState<OfficerProfile[]>([]);
  const [district, setDistrict] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modals state
  const [selectedOfficer, setSelectedOfficer] = useState<OfficerProfile | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [showBkash, setShowBkash] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [consultTopic, setConsultTopic] = useState("");
  const [consultDetails, setConsultDetails] = useState("");

  const districts = ["বগুড়া", "ঢাকা", "রংপুর", "মুন্সিগঞ্জ", "খুলনা", "রাজশাহী"];

  const loadOfficers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/officers?verified=true&district=${district}&specialty=${specialty}`);
      const data = await res.json();
      if (res.ok) {
        setOfficers(data);
      } else {
        setError(locale === "bn" ? "অফিসার তালিকা লোড করা যায়নি।" : "Failed to load officers.");
      }
    } catch {
      setError(t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfficers();
  }, [district, specialty]);

  const openBookingModal = (officer: OfficerProfile) => {
    setSelectedOfficer(officer);
    setSelectedSlot(officer.available_slots[0] || null);
    setConsultTopic(officer.specialties[0] || "");
    setConsultDetails("");
    setError("");
  };

  const handleProceedPayment = () => {
    if (!selectedSlot) return;
    setShowBkash(true);
  };

  const handlePayBkash = async () => {
    if (!user || !selectedOfficer || !selectedSlot) return;

    setBookingLoading(true);
    setError("");

    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmerId: user.id,
          officerId: selectedOfficer.user_id,
          slotTime: selectedSlot,
          fee: selectedOfficer.fee_per_session,
          diseaseName: consultTopic.trim() || (locale === "bn" ? "সাধারণ আলোচনা" : "General Discussion"),
          symptoms: consultDetails.trim() || undefined,
        }),
      });

      const data = await res.json();
      setBookingLoading(false);

      if (res.ok && data.success) {
        setSuccessMsg(t("consult.smsConfirmed"));
        setShowBkash(false);
        setSelectedOfficer(null);
        setTimeout(() => {
          router.push("/farmer/history");
        }, 2000);
      } else {
        setError(data.error || t("common.error"));
      }
    } catch {
      setBookingLoading(false);
      setError(t("common.error"));
    }
  };

  return (
    <div className="font-bangla relative min-h-screen pb-20">
      <PageHeader
        title={t("consult.title")}
        subtitle={t("consult.subtitle")}
        emoji="👨‍🌾"
        fallbackUrl="/farmer"
      />

      {/* Filters Form */}
      <div className="p-4 space-y-3 bg-white border-b border-emerald-50">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 mb-1">{t("prices.districtSelect")}</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full text-xs font-semibold px-2 py-2 rounded-xl border border-gray-200 outline-none bg-white text-gray-700"
            >
              <option value="">{locale === "bn" ? "সব জেলা" : "All Districts"}</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 mb-1">{locale === "bn" ? "বিশেষজ্ঞতা" : "Specialty"}</label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder={locale === "bn" ? "যেমন: ধান, আলু..." : "e.g., Paddy, Potato..."}
              className="w-full text-xs px-2.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="p-4 m-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 text-xs font-semibold flex items-start gap-2 animate-pulse">
          <CheckCircle size={16} className="shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="m-4 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* Officers List */}
      <div className="p-4">
        {loading ? (
          <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
            <div className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></div>
            <span className="text-xs text-gray-400 font-bold">{t("common.loading")}</span>
          </div>
        ) : officers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {officers.map((officer) => (
              <div
                key={officer.id}
                className="bg-white rounded-3xl p-4 card-shadow border border-emerald-50/50 flex gap-4 hover-scale"
              >
                <div className="h-16 w-16 shrink-0 rounded-2xl bg-emerald-50 border border-emerald-100 overflow-hidden">
                  <img
                    src={`https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150`}
                    alt={officer.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="text-sm font-bold text-gray-800 leading-tight">{officer.name}</h4>
                    <div className="flex items-center gap-0.5 text-xs text-amber-500 shrink-0">
                      <Star size={12} fill="currentColor" />
                      <span className="font-bold">{officer.rating}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-400 font-semibold">
                    {officer.district} • {locale === "bn" ? "বিশেষজ্ঞতা: " : "Specialty: "}{officer.specialties.join(", ")}
                  </p>

                  <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{officer.bio}</p>

                  <div className="flex justify-between items-center pt-2">
                    <div className="text-xs font-bold text-emerald-800">
                      {t("consult.fee")}: <span className="text-sm">৳{officer.fee_per_session}</span>
                    </div>
                    <button
                      onClick={() => openBookingModal(officer)}
                      className="tap px-4 flex items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm"
                    >
                      {t("consult.bookBtn")}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-xs text-gray-400">
            {locale === "bn" ? "কোন কৃষি কর্মকর্তা খুঁজে পাওয়া যায়নি।" : "No agriculture officers found."}
          </div>
        )}
      </div>

      {/* Booking Slot Modal */}
      {selectedOfficer && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-gray-800">{t("consult.confirmTitle")}</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">{selectedOfficer.name}</p>
              </div>
              <button
                onClick={() => setSelectedOfficer(null)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            {/* Time Slots grid */}
            <div>
              <label className="block text-[11px] font-bold text-gray-500 mb-2">{label("স্লট নির্বাচন করুন", "Select a slot")}</label>
              <div className="grid grid-cols-2 gap-2">
                {selectedOfficer.available_slots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`tap flex items-center justify-center py-2 rounded-2xl border text-xs font-bold transition-all ${
                      selectedSlot === slot
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm"
                        : "border-gray-200 bg-white text-gray-500"
                    }`}
                  >
                    <span>{slot}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Topic Input */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-500">{label("পরামর্শের বিষয় / ফসল", "Consultation topic / crop")}</label>
              <input
                type="text"
                value={consultTopic}
                onChange={(e) => setConsultTopic(e.target.value)}
                placeholder={label("যেমন: আলু চাষের পরিকল্পনা, ধান চাষের সমস্যা...", "e.g., Potato farming plan, rice cultivation problem...")}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-500 bg-slate-50/40 text-gray-700 font-semibold"
              />
            </div>

            {/* Details Description Textarea */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-500">{label("সমস্যার বিবরণ ও চাষের পরিকল্পনা", "Problem details and cultivation plan")}</label>
              <textarea
                value={consultDetails}
                onChange={(e) => setConsultDetails(e.target.value)}
                rows={3}
                placeholder={label("আপনার মুখোমুখি হওয়া সমস্যাগুলি বা নতুন ফসল চাষ শুরু করার ব্যাপারে বিস্তারিত লিখুন (যেমন: মাটির ধরণ, জলের উৎস)...", "Describe the problems you face or plans to grow a new crop in detail (e.g., soil type, water source)...")}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-500 bg-slate-50/40 text-gray-700 leading-normal resize-none"
              />
            </div>

            <div className="bg-emerald-50 rounded-2xl p-4 flex justify-between items-center">
              <span className="text-xs text-emerald-800 font-bold">{locale === "bn" ? "পেমেন্ট করতে হবে:" : "Amount Payable:"}</span>
              <span className="text-md font-bold text-emerald-700">৳{selectedOfficer.fee_per_session}</span>
            </div>

            <button
              onClick={handleProceedPayment}
              disabled={!selectedSlot}
              className="tap w-full flex items-center justify-center bg-emerald-600 text-white rounded-2xl font-bold py-3 text-xs shadow hover:bg-emerald-700 active:scale-95 transition-all"
            >
              {locale === "bn" ? "পেমেন্ট ধাপে এগিয়ে যান" : "Proceed to Payment"}
            </button>
          </div>
        </div>
      )}

      {/* Mock bKash Payment Screen */}
      {showBkash && selectedOfficer && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-[#E2136E] text-white w-full max-w-sm rounded-3xl shadow-2xl relative overflow-hidden flex flex-col items-center p-6 border-4 border-white/20">
            {/* Logo placeholder */}
            <div className="text-3xl font-extrabold tracking-widest text-white mb-2">bKash</div>
            <div className="h-0.5 bg-white/20 w-full mb-4"></div>

            <div className="text-center space-y-1 mb-6">
              <p className="text-[10px] text-pink-100 uppercase tracking-widest">Merchant Payment</p>
              <h4 className="text-sm font-bold">BDকৃষিবিদ</h4>
              <p className="text-2xl font-black">৳{selectedOfficer.fee_per_session}.00</p>
            </div>

            <div className="bg-white text-gray-800 rounded-2xl p-4 w-full text-center space-y-2 mb-6 shadow-inner">
              <span className="text-xs font-bold text-[#E2136E]">{label("বিকাশ পেমেন্ট গেটওয়ে (সিমুলেশন)", "bKash Payment Gateway (Simulation)")}</span>
              <p className="text-[11px] text-gray-500 leading-normal">
                {label("বুকিং সম্পন্ন করতে নিচের বোতামে চাপুন। এটি একটি ডেমো পেমেন্ট স্ক্রিন।", "Tap the button below to complete the booking. This is a demo payment screen.")}
              </p>
            </div>

            <div className="w-full flex gap-3">
              <button
                onClick={() => setShowBkash(false)}
                className="tap flex-1 flex items-center justify-center rounded-2xl bg-black/20 hover:bg-black/30 border border-white/10 text-white text-xs font-bold transition-all"
              >
                {locale === "bn" ? "বাতিল করুন" : "Cancel"}
              </button>
              <button
                onClick={handlePayBkash}
                disabled={bookingLoading}
                className="tap flex-1 flex items-center justify-center rounded-2xl bg-white hover:bg-pink-50 text-[#E2136E] text-xs font-bold shadow-md transition-all disabled:opacity-50"
              >
                {bookingLoading ? t("common.loading") : t("consult.payBkash")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
