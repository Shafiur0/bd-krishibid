"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { mockDb, Consultation, Prescription } from "@/lib/supabase";
import { useLanguage } from "@/lib/LanguageContext";
import { Search, User, MapPin, Calendar, FileText, ExternalLink, CheckCircle, Clock, AlertCircle, Eye, EyeOff } from "lucide-react";

// Crop photos resolved during this browser session, kept at module scope so
// collapsing and re-expanding a row does not re-download the photo. Legacy rows
// store it inline as base64 at ~300KB each, so the list read leaves the column
// behind and each photo is fetched only when its row is actually opened.
// Convention matches the farmer history page: a missing key means unresolved,
// an empty string means resolved and there is no photo.
const cropImageMemo = new Map<string, string>();

export default function AdminWorksPage() {
  const { t, locale } = useLanguage();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "prescribed">("all");
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [cropImages, setCropImages] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadData = async () => {
      try {
        // The photo only appears once a row is expanded, so it is fetched per
        // row in toggleExpand rather than pulled for every consultation here.
        const consults = await mockDb.getConsultations();
        const prescs = await mockDb.getPrescriptions();
        setConsultations(consults);
        setPrescriptions(prescs);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const toggleExpand = (id: string) => {
    if (expandedIds.includes(id)) {
      setExpandedIds(expandedIds.filter((item) => item !== id));
    } else {
      setExpandedIds([...expandedIds, id]);
      loadCropImage(id);
    }
  };

  /** Fetches one row's crop photo the first time that row is opened. */
  const loadCropImage = async (id: string) => {
    const memoed = cropImageMemo.get(id);
    if (memoed !== undefined) {
      setCropImages((prev) => (id in prev ? prev : { ...prev, [id]: memoed }));
      return;
    }
    try {
      const full = await mockDb.getConsultationById(id);
      const image = full?.crop_image || "";
      cropImageMemo.set(id, image);
      setCropImages((prev) => ({ ...prev, [id]: image }));
    } catch (e) {
      console.error("Failed to load crop image:", e);
    }
  };

  const getStatusBadge = (status: Consultation["status"]) => {
    switch (status) {
      case "completed":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle size={10} />
            {locale === "bn" ? "সম্পন্ন" : "Completed"}
          </span>
        );
      case "paid":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 animate-pulse">
            <Clock size={10} />
            {locale === "bn" ? "পরিশোধিত (সেশন বাকি)" : "Paid"}
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertCircle size={10} />
            {locale === "bn" ? "বাতিল" : "Cancelled"}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-800 border border-gray-200">
            <Clock size={10} />
            {locale === "bn" ? "অপেক্ষমান" : "Pending"}
          </span>
        );
    }
  };

  const filtered = consultations.filter((c) => {
    const matchesSearch =
      (c.farmer_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.officer_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.disease_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.symptoms || "").toLowerCase().includes(searchQuery.toLowerCase());

    const linkedPresc = prescriptions.find((p) => p.consultation_id === c.id);

    if (activeTab === "prescribed") {
      return matchesSearch && (c.status === "completed" || !!linkedPresc);
    }
    return matchesSearch;
  });

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={locale === "bn" ? "বিশেষজ্ঞের কাজ ও ব্যবস্থাপত্র" : "Specialist Works & Prescriptions"}
        subtitle={locale === "bn" ? "কৃষিবিদ ও বিজ্ঞানীদের দেওয়া প্রেসক্রিপশন ও পরামর্শের তালিকা" : "Review prescriptions and consultations provided by agricultural scientists"}
        emoji="🩺"
        fallbackUrl="/admin"
      />

      {/* Tabs */}
      <div className="flex border-b border-gray-100 bg-white">
        <button
          onClick={() => setActiveTab("all")}
          className={`flex-1 py-3 text-xs font-bold transition-all border-b-2 text-center ${
            activeTab === "all"
              ? "border-emerald-600 text-emerald-800"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          {locale === "bn" ? "সকল পরামর্শ সেবা" : "All Consultations"} ({consultations.length})
        </button>
        <button
          onClick={() => setActiveTab("prescribed")}
          className={`flex-1 py-3 text-xs font-bold transition-all border-b-2 text-center ${
            activeTab === "prescribed"
              ? "border-emerald-600 text-emerald-800"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          {locale === "bn" ? "প্রদত্ত প্রেসক্রিপশনসমূহ" : "Prescriptions Given"} ({prescriptions.length})
        </button>
      </div>

      {/* Search Input */}
      <div className="p-4 bg-white border-b border-slate-100">
        <div className="relative">
          <Search className="absolute left-3.5 top-3.5 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={locale === "bn" ? "কৃষক, বিশেষজ্ঞ, রোগ বা সমস্যা দিয়ে খুঁজুন..." : "Search by farmer, specialist, crop/disease..."}
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 text-xs outline-none focus:border-emerald-500 transition-all font-semibold"
          />
        </div>
      </div>

      {/* Work List */}
      <div className="p-4 space-y-4">
        {loading ? (
          <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
            <div className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></div>
            <span className="text-xs text-gray-400 font-bold">{t("common.loading")}</span>
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((c) => {
            const linkedPresc = prescriptions.find((p) => p.consultation_id === c.id);
            const isExpanded = expandedIds.includes(c.id);

            return (
              <div
                key={c.id}
                className={`bg-white rounded-3xl border transition-all duration-300 card-shadow overflow-hidden ${
                  c.status === "completed" ? "border-emerald-100 hover:border-emerald-200" : "border-slate-100"
                }`}
              >
                {/* Header */}
                <div className="p-5 flex justify-between items-start gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {getStatusBadge(c.status)}
                      <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                        ID: {c.id}
                      </span>
                    </div>

                    <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-gray-800">
                        <User size={13} className="text-slate-400" />
                        <span className="truncate">
                          {locale === "bn" ? "কৃষক:" : "Farmer:"} {c.farmer_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                        <User size={13} className="text-emerald-500" />
                        <span className="truncate">
                          {locale === "bn" ? "বিশেষজ্ঞ:" : "Specialist:"} {c.officer_name}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleExpand(c.id)}
                    className="tap h-8 w-8 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-500 flex items-center justify-center transition-colors shadow-sm shrink-0"
                    title={isExpanded ? (locale === "bn" ? "সংক্ষেপ করুন" : "Collapse") : (locale === "bn" ? "বিস্তারিত দেখুন" : "View details")}
                  >
                    {isExpanded ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* Expanded Details or Prescription */}
                <div className="px-5 pb-5 border-t border-gray-50/50 pt-4 space-y-4">
                  {/* General details always shown for review */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                    <div className="space-y-1 text-xs font-semibold text-gray-600">
                      <div className="flex items-center gap-1.5 text-gray-400 font-bold text-[10px] uppercase">
                        <Calendar size={12} />
                        <span>{locale === "bn" ? "স্লট সময়" : "Slot Time"}</span>
                      </div>
                      <p className="text-gray-800">{c.slot_time}</p>
                    </div>

                    <div className="space-y-1 text-xs font-semibold text-gray-600">
                      <div className="flex items-center gap-1.5 text-gray-400 font-bold text-[10px] uppercase">
                        <MapPin size={12} />
                        <span>{locale === "bn" ? "ফি (টাকা)" : "Fee (BDT)"}</span>
                      </div>
                      <p className="text-emerald-800 font-bold">{c.fee} ৳</p>
                    </div>

                    {c.disease_name && (
                      <div className="sm:col-span-2 space-y-1 text-xs font-semibold text-gray-600">
                        <div className="text-gray-400 font-bold text-[10px] uppercase">
                          {locale === "bn" ? "আক্রান্ত ফসল ও রোগ" : "Crop & Disease Name"}
                        </div>
                        <p className="text-gray-800 font-bold bg-emerald-50/50 border border-emerald-100/50 px-2 py-0.5 rounded inline-block">
                          {c.disease_name}
                        </p>
                      </div>
                    )}

                    {c.symptoms && (
                      <div className="sm:col-span-2 space-y-1 text-xs text-gray-600">
                        <div className="text-gray-400 font-bold text-[10px] uppercase">
                          {locale === "bn" ? "কৃষকের সমস্যা বর্ণনা" : "Farmer's Symptoms Description"}
                        </div>
                        <p className="italic bg-white p-2.5 rounded-xl border border-slate-100 font-medium text-[11px]">
                          "{c.symptoms}"
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Prescription dossier (if completed or exists) */}
                  {(c.status === "completed" || linkedPresc) && (
                    <div className="bg-emerald-50/30 border border-emerald-100/50 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center gap-1.5 text-emerald-800 font-black text-xs uppercase tracking-wider">
                        <FileText size={14} />
                        <span>{locale === "bn" ? "বিশেষজ্ঞ প্রেসক্রিপশন" : "Specialist Prescription"}</span>
                      </div>

                      {linkedPresc ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold">
                            <div className="bg-white p-3 rounded-xl border border-emerald-100">
                              <span className="text-[10px] text-gray-400 font-bold block mb-0.5">{locale === "bn" ? "ওষুধের নাম" : "Medicine"}</span>
                              <span className="text-emerald-800 font-extrabold">{linkedPresc.medicine_name}</span>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-emerald-100">
                              <span className="text-[10px] text-gray-400 font-bold block mb-0.5">{locale === "bn" ? "মাত্রা ও নিয়ম" : "Dosage"}</span>
                              <span className="text-gray-800 font-bold">{linkedPresc.dosage}</span>
                            </div>
                          </div>

                          {linkedPresc.notes && (
                            <div className="bg-white p-3 rounded-xl border border-emerald-100 text-xs">
                              <span className="text-[10px] text-gray-400 font-bold block mb-0.5">{locale === "bn" ? "ডাক্তারের বিশেষ পরামর্শ" : "Notes"}</span>
                              <p className="text-gray-700 leading-relaxed">{linkedPresc.notes}</p>
                            </div>
                          )}

                          {linkedPresc.product_url && (
                            <a
                              href={linkedPresc.product_url}
                              target="_blank"
                              rel="noreferrer"
                              className="tap inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg shadow-sm"
                            >
                              <span>{locale === "bn" ? "ওষুধ কিনুন" : "Buy Medicine"}</span>
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-amber-700 font-bold bg-amber-50 p-2.5 rounded-xl border border-amber-100">
                          {locale === "bn" ? "সেশন সম্পন্ন হয়েছে কিন্তু বিস্তারিত প্রেসক্রিপশন রেকর্ড অনুপস্থিত।" : "Session completed but prescription details missing."}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Visual Crop Image Preview inside details. The photo is
                      fetched on expand, so it resolves a moment after opening. */}
                  {isExpanded && cropImages[c.id] !== "" && (
                    <div className="space-y-2">
                      <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest block">{locale === "bn" ? "আক্রান্ত ফসলের ছবি" : "Affected crop image"}</span>
                      {cropImages[c.id] ? (
                        <img
                          src={cropImages[c.id]}
                          alt="Crop Diagnostic Preview"
                          className="w-full max-h-64 object-cover rounded-2xl border border-slate-100 shadow-sm"
                        />
                      ) : (
                        <div className="w-full h-40 rounded-2xl border border-slate-100 bg-slate-100 animate-pulse" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-gray-400 border border-slate-100">
            {locale === "bn" ? "কোনো পরামর্শ বা প্রেসক্রিপশন তথ্য পাওয়া যায়নি।" : "No consultations or prescriptions found."}
          </div>
        )}
      </div>
    </div>
  );
}
