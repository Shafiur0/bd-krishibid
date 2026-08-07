"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, Diagnosis, Consultation } from "@/lib/supabase";
import { FEATURES } from "@/lib/features";
import { stripMarkdown } from "@/components/Markdown";
import { CloudSun, HelpCircle, ArrowRight, ShieldCheck, FileText, ShoppingCart } from "lucide-react";

export default function FarmerDashboard() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const label = (bn: string, en: string) => (locale === "bn" ? bn : en);

  const [lastDiag, setLastDiag] = useState<Diagnosis | null>(null);
  const [activeBookings, setActiveBookings] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const loadDashboardData = async () => {
      try {
        // Only the newest diagnosis is shown, and its photo is rendered, so ask
        // for one row with its image rather than the farmer's whole history.
        const diags = await mockDb.getDiagnosesByFarmer(user.id, { withImages: true, limit: 1 });
        if (diags.length > 0) {
          setLastDiag(diags[0]);
        }

        const bookings = await mockDb.getConsultationsByFarmer(user.id);
        const active = bookings.filter((b) => b.status === "paid" || b.status === "pending").length;
        setActiveBookings(active);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [user]);

  if (!user) return null;

  return (
    <div className="font-bangla px-4 py-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left main area */}
        <div className="lg:col-span-2 space-y-5">
          {/* Welcome Banner */}
          <section className="bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-3xl p-5 text-white shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
            <p className="text-xs text-emerald-100">{t("dashboard.welcome")}</p>
            <h2 className="text-xl font-bold mt-0.5">{user.name}</h2>
            <div className="mt-3 flex items-center gap-1.5 text-xs bg-black/15 px-3 py-1.5 rounded-xl w-fit">
              <CloudSun size={14} />
              <span>
                {user.district} • {locale === "bn" ? "রৌদ্রোজ্জ্বল, ২৯° সে." : "Sunny, 29°C"}
              </span>
            </div>
          </section>

          {/* Stats Cards */}
          <section className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 card-shadow border border-emerald-50/50">
              <span className="text-2xl block mb-1">🏥</span>
              <div className="text-xl font-bold text-gray-800">
                {lastDiag ? (locale === "bn" ? "১" : "1") : (locale === "bn" ? "০" : "0")}
              </div>
              <div className="text-xs text-gray-400 font-semibold">
                {locale === "bn" ? "সাম্প্রতিক রোগ নির্ণয়" : "Recent Diagnoses"}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 card-shadow border border-emerald-50/50">
              <span className="text-2xl block mb-1">📅</span>
              <div className="text-xl font-bold text-gray-800">{activeBookings}</div>
              <div className="text-xs text-gray-400 font-semibold">
                {t("dashboard.activeBookings")}
              </div>
            </div>
          </section>

          {/* Services Grid Navigation */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-emerald-900">{locale === "bn" ? "সকল কৃষি সেবা" : "All Services"}</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {FEATURES.map(({ href, title, subtitle, icon: Icon, color }) => {
                let displayTitle = title;
                let displaySubtitle = subtitle;
                if (locale === "en") {
                  if (href === "/farmer/chat") {
                    displayTitle = "AgriGPT";
                    displaySubtitle = "Agri Assistant (Voice)";
                  } else if (href === "/farmer/doctor") {
                    displayTitle = "Crop Doctor";
                    displaySubtitle = "Diagnose Crop Diseases";
                  } else if (href === "/farmer/seeds") {
                    displayTitle = "Seed Store";
                    displaySubtitle = "Order Premium Seeds";
                  } else if (href === "/farmer/prices") {
                    displayTitle = "Market Prices";
                    displaySubtitle = "Current Rates & Trends";
                  } else if (href === "/farmer/irrigation") {
                    displayTitle = "Smart Irrigation";
                    displaySubtitle = "Weather Advisor";
                  } else if (href === "/farmer/iot") {
                    displayTitle = "IoT Monitor";
                    displaySubtitle = "Real-time Smart Farm";
                  } else if (href === "/farmer/consult") {
                    displayTitle = "Expert Consult";
                    displaySubtitle = "Book Officers";
                  } else if (href === "/farmer/history") {
                    displayTitle = "History";
                    displaySubtitle = "Past Diagnoses & Bookings";
                  }
                }
                return (
                  <Link
                    key={href}
                    href={href}
                    className="tap flex flex-col gap-2 rounded-3xl bg-white p-4 card-shadow hover-scale border border-emerald-50/50"
                  >
                    <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${color}`}>
                      <Icon size={20} />
                    </span>
                    <div>
                      <span className="text-xs font-bold text-gray-800 block leading-tight">{displayTitle}</span>
                      <span className="text-[10px] text-gray-400 mt-0.5 block truncate">{displaySubtitle}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right side panel */}
        <div className="space-y-5">
          {/* Recent Diagnosis Summary Card */}
          <section className="space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-emerald-900">{t("dashboard.recentDiagnosis")}</h3>
              {lastDiag && (
                <Link href="/farmer/history" className="text-xs text-emerald-700 font-bold hover:underline flex items-center gap-0.5">
                  <span>{locale === "bn" ? "সবগুলো দেখুন" : "View All"}</span>
                  <ArrowRight size={12} />
                </Link>
              )}
            </div>

            {loading ? (
              <div className="animate-pulse bg-white rounded-3xl p-5 h-28 border border-emerald-50/30"></div>
            ) : lastDiag ? (
              <div className="bg-white rounded-3xl p-4 card-shadow border border-emerald-50 flex gap-4">
                {lastDiag.image_url && (
                  <img
                    src={lastDiag.image_url}
                    alt={label("রোগের ছবি", "Disease photo")}
                    className="h-20 w-20 rounded-2xl object-cover shrink-0 border border-emerald-50"
                  />
                )}
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="flex items-center gap-1.5 justify-between">
                    <h4 className="text-sm font-bold text-gray-800 truncate">{lastDiag.disease_name}</h4>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        lastDiag.severity === "severe"
                          ? "bg-rose-100 text-rose-800"
                          : lastDiag.severity === "moderate"
                          ? "bg-orange-100 text-orange-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {lastDiag.severity === "severe" ? label("তীব্র", "Severe") : lastDiag.severity === "moderate" ? label("মাঝারি", "Moderate") : label("মৃদু", "Mild")}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{stripMarkdown(lastDiag.treatment_text)}</p>
                  {lastDiag.medicine_name && (
                    <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold bg-emerald-50 w-fit px-2 py-0.5 rounded">
                      <ShieldCheck size={12} />
                      <span className="truncate">{lastDiag.medicine_name}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-6 text-center border-2 border-dashed border-emerald-100/70 flex flex-col items-center justify-center gap-2">
                <span className="text-3xl">🩺</span>
                <p className="text-xs text-gray-400 max-w-xs leading-normal">
                  {locale === "bn"
                    ? "আপনার ফসলের কোনো রোগ আছে কি? পাতার ছবি আপলোড করে রোগ সনাক্ত করুন।"
                    : "Do your crops have any diseases? Upload leaf photos to diagnose immediately."}
                </p>
                <Link
                  href="/farmer/doctor"
                  className="tap mt-1 px-4 flex items-center justify-center rounded-xl bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  ➕ {t("dashboard.diagnoseButton")}
                </Link>
              </div>
            )}
          </section>

          {/* Voice Prompt Help Banner */}
          <section className="bg-amber-50 rounded-2xl p-4 border border-amber-100 text-amber-900 text-xs flex gap-2">
            <HelpCircle size={18} className="shrink-0 mt-0.5 text-amber-600" />
            <div>
              <b className="font-bold block">{locale === "bn" ? "সহজ ব্যবহার টিপস:" : "Usage Tip:"}</b>
              <span className="leading-relaxed mt-0.5 block text-amber-800">
                {locale === "bn"
                  ? "এগ্রিজিপিটি চ্যাটে গিয়ে মাইক বোতাম টিপে বাংলায় কথা বলুন। পড়তে সমস্যা হলে রেজাল্ট স্ক্রিনে স্পিকার বোতাম চেপে সমাধান শুনতে পারেন।"
                  : "Tap the mic in AgriGPT to speak in Bangla. Use the text-to-speech button to hear advice read aloud."}
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
