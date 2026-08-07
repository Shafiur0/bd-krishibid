"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { mockDb, OfficerProfile, Consultation, Prescription } from "@/lib/supabase";
import { useLanguage } from "@/lib/LanguageContext";
import { ShieldAlert, ShieldCheck, Check, X, Award, Eye, EyeOff } from "lucide-react";

export default function AdminOfficersApprovalPage() {
  const { t, locale } = useLanguage();
  const [profiles, setProfiles] = useState<OfficerProfile[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [expandedOfficerId, setExpandedOfficerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState("");

  const loadProfiles = async () => {
    setLoading(true);
    try {
      const list = await mockDb.getOfficerProfiles();
      setProfiles(list);
      const consults = await mockDb.getConsultations();
      setConsultations(consults);
      const prescs = await mockDb.getPrescriptions();
      setPrescriptions(prescs);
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
      setSuccess(locale === "bn" ? "কর্মকর্তা সফলভাবে ভেরিফাই করা হয়েছে!" : "Officer verified successfully!");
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
        title={locale === "bn" ? "কর্মকর্তা অনুমোদন" : "Officer Approvals"}
        subtitle={locale === "bn" ? "কৃষি বিশেষজ্ঞদের আবেদন অনুমোদন এবং ভেরিফিকেশন প্যানেল" : "Approvals and verification panel for agricultural specialists"}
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
            <span>
              {locale === "bn" ? `অনুমোদনের অপেক্ষায় (${pending.length})` : `Pending Approvals (${pending.length})`}
            </span>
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
                        {locale === "bn" ? "জেলা: " : "District: "}{p.district} • {locale === "bn" ? "বিশেষত্ব: " : "Specialties: "}{p.specialties.join(", ")}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 leading-normal bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {p.bio}
                  </p>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleVerify(p.id)}
                      className="tap px-4 flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-xl shadow-sm py-2"
                    >
                      <Check size={14} className="mr-1" /> {locale === "bn" ? "অনুমোদন করুন" : "Approve"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-5 text-center text-xs text-gray-400 border border-slate-100">
              {locale === "bn" ? "কোনো অফিসার আবেদন ঝুলে নেই।" : "No pending specialist applications."}
            </div>
          )}
        </div>

        {/* Verified officers catalog */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
            <ShieldCheck size={14} className="text-emerald-600" />
            <span>
              {locale === "bn" ? `অনুমোদিত কৃষি অফিসার (${verified.length})` : `Approved Specialists (${verified.length})`}
            </span>
          </h3>

          {loading ? (
            <div className="text-center py-6 text-xs text-gray-400">{t("common.loading")}</div>
          ) : verified.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {verified.map((p) => {
                const officerConsults = consultations.filter((c) => c.officer_id === p.user_id);
                const respondedCount = officerConsults.filter((c) => c.status === "completed").length;
                const pendingCount = officerConsults.filter((c) => c.status === "pending" || c.status === "paid").length;

                return (
                  <div
                    key={p.id}
                    onClick={() => setExpandedOfficerId(expandedOfficerId === p.user_id ? null : p.user_id)}
                    className={`bg-white rounded-3xl p-5 card-shadow border transition-all duration-300 cursor-pointer flex flex-col gap-4 ${
                      expandedOfficerId === p.user_id 
                        ? "border-emerald-300 bg-emerald-50/10 shadow-md ring-1 ring-emerald-300" 
                        : "border-emerald-50 hover:border-emerald-200"
                    }`}
                  >
                    <div className="flex gap-4 items-center w-full">
                      <div className="h-12 w-12 shrink-0 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-lg">
                        <Award size={22} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-base font-bold text-gray-900 truncate block">{p.name}</span>
                        <span className="text-xs text-gray-500 font-semibold block mt-0.5">
                          {locale === "bn" ? "জেলা: " : "District: "}{p.district} • {locale === "bn" ? "রেটিং: " : "Rating: "}{p.rating} • {locale === "bn" ? "সেশন: " : "Sessions: "}{p.total_sessions}
                        </span>
                        <div className="text-[11px] font-bold mt-2 flex gap-2 flex-wrap">
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100/50">
                            {locale === "bn" ? "উত্তর দিয়েছেন: " : "Responded: "}{respondedCount}
                          </span>
                          <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100/50">
                            {locale === "bn" ? "উত্তর দেননি: " : "Pending: "}{pendingCount}
                          </span>
                        </div>
                      </div>
                      <div className="text-slate-400 shrink-0 p-1 hover:text-emerald-600 transition-colors">
                        {expandedOfficerId === p.user_id ? <EyeOff size={20} /> : <Eye size={20} />}
                      </div>
                    </div>

                    {expandedOfficerId === p.user_id && (
                      <div 
                        className="w-full border-t border-dashed border-emerald-100 pt-4 mt-1 space-y-4 cursor-default" 
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Metric Boxes for Admin */}
                        <div className="grid grid-cols-2 gap-3 text-center text-xs font-bold mb-1">
                          <div className="bg-emerald-50/50 text-emerald-800 p-3.5 rounded-2xl border border-emerald-100/30">
                            <span className="block text-gray-500 font-bold mb-1">
                              {locale === "bn" ? "উত্তর দিয়েছেন (সম্পন্ন)" : "Responded (Completed)"}
                            </span>
                            <span className="text-xl font-extrabold text-emerald-700">{respondedCount}</span>
                          </div>
                          <div className="bg-rose-50/50 text-rose-800 p-3.5 rounded-2xl border border-rose-100/30">
                            <span className="block text-gray-500 font-bold mb-1">
                              {locale === "bn" ? "উত্তর দেননি (বকেয়া)" : "No Response (Pending)"}
                            </span>
                            <span className="text-xl font-extrabold text-rose-700">{pendingCount}</span>
                          </div>
                        </div>

                        <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider block pt-1">
                          {locale === "bn" ? "পরামর্শ ও প্রেসক্রিপশন ইতিহাস" : "Consultations & Prescriptions History"}
                        </h4>
                        {(() => {
                          const officerConsults = consultations.filter((c) => c.officer_id === p.user_id);
                          if (officerConsults.length === 0) {
                            return (
                              <p className="text-xs text-gray-400 font-semibold italic">
                                {locale === "bn" ? "কোনো পূর্ববর্তী পরামর্শ কাজ পাওয়া যায়নি।" : "No previous consultation records found."}
                              </p>
                            );
                          }
                          return (
                            <div className="space-y-3 max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                              {officerConsults.map((c) => {
                                const linkedPresc = prescriptions.find((pr) => pr.consultation_id === c.id);
                                return (
                                  <div key={c.id} className="bg-white p-4 rounded-2xl border border-slate-100 space-y-2 text-xs">
                                    <div className="flex justify-between items-center">
                                      <span className="font-bold text-gray-950 text-sm">
                                        {locale === "bn" ? "কৃষক: " : "Farmer: "}{c.farmer_name}
                                      </span>
                                      {c.status === "completed" ? (
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                          {locale === "bn" ? "সম্পন্ন" : "Completed"}
                                        </span>
                                      ) : c.status === "paid" ? (
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">
                                          {locale === "bn" ? "পরিশোধিত" : "Paid"}
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-50 text-gray-600 border border-gray-100">
                                          {c.status}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-gray-500 font-semibold">{locale === "bn" ? "সময়: " : "Time: "}{c.slot_time}</p>
                                    {c.disease_name && (
                                      <p className="text-gray-800 font-bold text-xs bg-slate-50 p-2 rounded-xl border border-slate-100/50">
                                        {locale === "bn" ? "আক্রান্ত ফসল/রোগ: " : "Crop/Disease: "}{c.disease_name}
                                      </p>
                                    )}
                                    {c.symptoms && (
                                      <p className="text-gray-500 italic bg-slate-50/30 p-2 rounded-xl">" {c.symptoms} "</p>
                                    )}
                                    {linkedPresc && (
                                      <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5 bg-emerald-50/20 p-3 rounded-xl border border-emerald-100/30">
                                        <div className="font-bold text-emerald-950">
                                          {locale === "bn" ? "ওষুধ: " : "Medicine: "}{linkedPresc.medicine_name}
                                        </div>
                                        <div className="text-gray-700 font-semibold">
                                          {locale === "bn" ? "মাত্রা: " : "Dosage: "}{linkedPresc.dosage}
                                        </div>
                                        {linkedPresc.notes && (
                                          <div className="text-gray-600 italic mt-0.5">
                                            {locale === "bn" ? "পরামর্শ: " : "Notes: "}{linkedPresc.notes}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-5 text-center text-xs text-gray-400 border border-slate-100">
              {locale === "bn" ? "কোনো অনুমোদিত অফিসার নেই।" : "No approved officers found."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
