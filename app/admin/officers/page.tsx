"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { mockDb, OfficerProfile } from "@/lib/supabase";
import { useLanguage } from "@/lib/LanguageContext";
import { ShieldAlert, ShieldCheck, Check, X, Award } from "lucide-react";

export default function AdminOfficersApprovalPage() {
  const { t, locale } = useLanguage();
  const [profiles, setProfiles] = useState<OfficerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState("");

  const loadProfiles = async () => {
    setLoading(true);
    try {
      const list = await mockDb.getOfficerProfiles();
      setProfiles(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const handleVerify = async (profileId: string) => {
    setSuccess("");
    try {
      await mockDb.updateOfficerProfile(profileId, { verified: true });
      setSuccess("কর্মকর্তা সফলভাবে ভেরিফাই করা হয়েছে!");
      loadProfiles();
    } catch {
      alert(t("common.error"));
    }
  };

  const pending = profiles.filter((p) => !p.verified);
  const verified = profiles.filter((p) => p.verified);

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title="কর্মকর্তা অনুমোদন"
        subtitle="কৃষি বিশেষজ্ঞদের আবেদন অনুমোদন এবং ভেরিফিকেশন প্যানেল"
        emoji="🎓"
        fallbackUrl="/admin"
      />

      <div className="p-4 space-y-5">
        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <Check className="text-emerald-700 shrink-0" size={16} />
            <span>{success}</span>
          </div>
        )}

        {/* Pending approvals */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
            <ShieldAlert size={14} className="text-amber-500" />
            <span>অনুমোদনের অপেক্ষায় ({pending.length})</span>
          </h3>

          {loading ? (
            <div className="text-center py-6 text-xs text-gray-400">{t("common.loading")}</div>
          ) : pending.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pending.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-3xl p-5 card-shadow border border-amber-100 flex flex-col gap-3"
                >
                  <div className="flex gap-3">
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
                      {p.name[0]}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-gray-800 block">{p.name}</span>
                      <span className="text-[10px] text-gray-400 font-semibold block mt-0.5">
                        জেলা: {p.district} • বিশেষত্ব: {p.specialties.join(", ")}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 leading-normal bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {p.bio}
                  </p>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleVerify(p.id)}
                      className="tap px-4 flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-xl shadow-sm"
                    >
                      <Check size={14} className="mr-1" /> অনুমোদন করুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-5 text-center text-xs text-gray-400 border border-slate-100">
              কোনো অফিসার আবেদন ঝুলে নেই।
            </div>
          )}
        </div>

        {/* Verified officers catalog */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span>অনুমোদিত কৃষি অফিসার ({verified.length})</span>
          </h3>

          {loading ? (
            <div className="text-center py-6 text-xs text-gray-400">{t("common.loading")}</div>
          ) : verified.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {verified.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-3xl p-4 card-shadow border border-emerald-50 flex gap-3.5 items-center"
                >
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
                    <Award size={18} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-gray-800 truncate block">{p.name}</span>
                    <span className="text-[10px] text-gray-400 font-semibold block mt-0.5">
                      জেলা: {p.district} • রেটিং: {p.rating} • সেশন: {p.total_sessions}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-5 text-center text-xs text-gray-400 border border-slate-100">
              কোনো অনুমোদিত অফিসার নেই।
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
