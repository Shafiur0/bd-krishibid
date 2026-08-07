"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, Consultation, OfficerProfile } from "@/lib/supabase";
import { Star, ShieldCheck, DollarSign, Calendar, MessageSquare, Clipboard, User, ArrowRight } from "lucide-react";

export default function OfficerDashboard() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const label = (bn: string, en: string) => (locale === "bn" ? bn : en);

  const [profile, setProfile] = useState<OfficerProfile | null>(null);
  const [bookings, setBookings] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!user) return;
    try {
      const p = await mockDb.getOfficerProfileByUserId(user.id);
      setProfile(p);

      // This dashboard only counts and summarises bookings, so it leaves the
      // inline crop photo behind — legacy rows carry it as base64.
      const list = await mockDb.getConsultationsByOfficer(user.id);
      setBookings(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  if (!user) return null;

  const totalEarnings = bookings
    .filter((b) => b.status === "completed" || b.status === "paid")
    .reduce((sum, b) => sum + b.fee, 0);

  const activeBookings = bookings.filter((b) => b.status === "paid");

  return (
    <div className="font-bangla px-4 py-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left Column: Stats & Actions */}
        <div className="lg:col-span-2 space-y-5">
          {/* Officer Welcome */}
          <section className="bg-gradient-to-r from-emerald-700 to-emerald-600 rounded-3xl p-5 text-white shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full blur-lg"></div>
            <span className="text-xs text-emerald-100">{label("কর্মকর্তা ড্যাশবোর্ড", "Officer Dashboard")}</span>
            <h2 className="text-xl font-bold mt-0.5 flex items-center gap-1.5">
              <span>{user.name}</span>
              {profile?.verified && (
                <span title="Verified Expert">
                  <ShieldCheck size={18} className="text-emerald-300 fill-emerald-800" />
                </span>
              )}
            </h2>
            <p className="text-xs text-emerald-100/80 mt-1 truncate">
              {profile?.bio || label("বিশেষজ্ঞতা: ধান ও গম চাষ", "Specialty: rice and wheat farming")}
            </p>
          </section>

          {/* Stats row */}
          <section className="grid grid-cols-3 gap-2">
            <div className="bg-white rounded-2xl p-3 card-shadow border border-emerald-50 text-center">
              <DollarSign size={18} className="text-emerald-600 mx-auto mb-1" />
              <div className="text-sm font-bold text-gray-800">৳{totalEarnings}</div>
              <div className="text-[9px] text-gray-400 font-bold uppercase">{label("মোট আয়", "Total earnings")}</div>
            </div>

            <div className="bg-white rounded-2xl p-3 card-shadow border border-emerald-50 text-center">
              <Star size={18} className="text-amber-500 mx-auto mb-1" />
              <div className="text-sm font-bold text-gray-800">{profile?.rating || "5.0"}</div>
              <div className="text-[9px] text-gray-400 font-bold uppercase">{label("গড় রেটিং", "Average rating")}</div>
            </div>

            <div className="bg-white rounded-2xl p-3 card-shadow border border-emerald-50 text-center">
              <Calendar size={18} className="text-sky-600 mx-auto mb-1" />
              <div className="text-sm font-bold text-gray-800">{activeBookings.length}</div>
              <div className="text-[9px] text-gray-400 font-bold uppercase">{label("সক্রিয় সেশন", "Active sessions")}</div>
            </div>
          </section>

          {/* Action shortcuts */}
          <section className="grid grid-cols-2 gap-3">
            <Link
              href="/officer/schedule"
              className="tap flex items-center justify-between p-4 bg-white border border-emerald-100 rounded-2xl card-shadow hover-scale text-left"
            >
              <div>
                <span className="text-xs font-bold text-gray-800 block">{label("স্লট সাজান", "Manage slots")}</span>
                <span className="text-[9px] text-gray-400 block mt-0.5">{label("আপনার ফ্রি সময় দিন", "Set your available times")}</span>
              </div>
              <ArrowRight size={16} className="text-emerald-600" />
            </Link>

            <Link
              href="/officer/consultations"
              className="tap flex items-center justify-between p-4 bg-white border border-emerald-100 rounded-2xl card-shadow hover-scale text-left"
            >
              <div>
                <span className="text-xs font-bold text-gray-800 block">{label("সেশন তালিকা", "Session list")}</span>
                <span className="text-[9px] text-gray-400 block mt-0.5">{label("সকল বুকিং রেকর্ড", "All booking records")}</span>
              </div>
              <ArrowRight size={16} className="text-emerald-600" />
            </Link>
          </section>
        </div>

        {/* Right Column: Consultations List */}
        <div className="space-y-5">
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-emerald-900">{label("আজকের পরামর্শ বুকিংসমূহ", "Today's consultation bookings")} ({activeBookings.length})</h3>

            {loading ? (
              <div className="text-center py-6 text-xs text-gray-400">{t("common.loading")}</div>
            ) : activeBookings.length > 0 ? (
              <div className="space-y-3">
                {activeBookings.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white rounded-3xl p-4 card-shadow border border-emerald-50 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <div className="h-6 w-6 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center text-[10px] font-bold">
                          <User size={12} />
                        </div>
                        <span className="text-xs font-bold text-gray-800 truncate">{b.farmer_name}</span>
                      </div>
                      <p className="text-[10px] text-gray-400 font-bold">{label("স্লট সময়", "Slot time")}: {b.slot_time}</p>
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

                    <Link
                      href={`/officer/prescribe/${b.id}`}
                      className="tap flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shrink-0"
                    >
                      <Clipboard size={13} />
                      <span>{label("প্রেসক্রাইব", "Prescribe")}</span>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-6 text-center border-2 border-dashed border-emerald-100/70 text-xs text-gray-400">
                {label("আজ কোনো সক্রিয় সেশন বুকিং নেই।", "No active session bookings today.")}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
