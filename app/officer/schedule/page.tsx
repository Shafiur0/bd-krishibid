"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, OfficerProfile } from "@/lib/supabase";
import { Clock, Plus, Trash2, CheckCircle, Loader2 } from "lucide-react";

export default function SchedulePage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const router = useRouter();

  const [profile, setProfile] = useState<OfficerProfile | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [newSlot, setNewSlot] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user) return;
    const loadProfile = async () => {
      try {
        const p = await mockDb.getOfficerProfileByUserId(user.id);
        if (p) {
          setProfile(p);
          setSlots(p.available_slots || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [user]);

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = newSlot.trim();
    if (!formatted) return;

    if (slots.includes(formatted)) {
      alert("এই স্লটটি ইতিমধ্যে যুক্ত আছে।");
      return;
    }

    setSlots([...slots, formatted]);
    setNewSlot("");
  };

  const handleRemoveSlot = (index: number) => {
    setSlots(slots.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setSuccess("");
    try {
      await mockDb.updateOfficerProfile(profile.id, {
        available_slots: slots,
      });
      setSuccess("স্লট সময় সফলভাবে সংরক্ষিত হয়েছে!");
      setTimeout(() => {
        router.push("/officer");
      }, 1500);
    } catch {
      alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="font-bangla">
      <PageHeader
        title="স্লট পরিবর্তন"
        subtitle="কৃষকদের বুকিংয়ের জন্য আপনার উপলব্ধ সময়সমূহ নির্ধারণ করুন"
        emoji="📅"
        fallbackUrl="/officer"
      />

      <div className="p-4 space-y-5">
        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle size={16} className="text-emerald-700 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Add Slot Form */}
        <form onSubmit={handleAddSlot} className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
          <label className="block text-xs font-bold text-gray-500">নতুন সময় যুক্ত করুন</label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value)}
              placeholder="যেমন: ১০:০০ AM বা ০২:৩০ PM"
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="tap flex h-11 px-4 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm"
            >
              <Plus size={16} className="mr-1" /> যোগ করুন
            </button>
          </div>
        </form>

        {/* Slots List */}
        <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-4">
          <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
            আপনার চলমান সেচ/পরামর্শ স্লটসমূহ ({slots.length})
          </h3>

          {loading ? (
            <div className="text-center py-6 text-xs text-gray-400">{t("common.loading")}</div>
          ) : slots.length > 0 ? (
            <div className="space-y-2">
              {slots.map((slot, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-2xl"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                    <Clock size={14} className="text-emerald-600" />
                    <span>{slot}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-xs text-gray-400">
              কোনো সময় স্লট যুক্ত করা নেই। দয়া করে নতুন স্লট যোগ করুন।
            </div>
          )}
        </div>

        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="tap w-full flex items-center justify-center bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
        >
          {saving ? <Loader2 className="animate-spin" size={16} /> : "সংরক্ষণ করুন"}
        </button>
      </div>
    </div>
  );
}
