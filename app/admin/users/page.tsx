"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { mockDb, User } from "@/lib/supabase";
import { useLanguage } from "@/lib/LanguageContext";
import { Search, User as UserIcon, Phone, MapPin, Tag } from "lucide-react";

export default function AdminUsersPage() {
  const { t, locale } = useLanguage();
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const list = await mockDb.getUsers();
        setUsers(list);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadUsers();
  }, []);

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.phone.includes(query) ||
      u.district.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={locale === "bn" ? "ব্যবহারকারী তালিকা" : "Users Directory"}
        subtitle={locale === "bn" ? "BDকৃষিবিদ প্ল্যাটফর্মের সকল নিবন্ধিত সদস্য" : "All registered members of BDKrishibid platform"}
        emoji="👥"
        fallbackUrl="/admin"
      />

      {/* Search Input */}
      <div className="p-4 bg-white border-b border-slate-100">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 text-slate-400" size={16} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={locale === "bn" ? "নাম, মোবাইল নম্বর বা জেলা দিয়ে খুঁজুন..." : "Search by name, phone or district..."}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Users directory */}
      <div className="p-4">
        {loading ? (
          <div className="text-center py-6 text-xs text-gray-400">{t("common.loading")}</div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((u) => (
              <div
                key={u.id}
                className="bg-white rounded-2xl p-4 card-shadow border border-slate-100/50 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center">
                      <UserIcon size={12} />
                    </div>
                    <span className="text-xs font-bold text-gray-800">{u.name}</span>
                  </div>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                      u.role === "admin"
                        ? "bg-purple-100 text-purple-800"
                        : u.role === "officer"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-sky-100 text-sky-800"
                    }`}
                  >
                    {u.role === "admin" 
                      ? (locale === "bn" ? "অ্যাডমিন" : "Admin") 
                      : u.role === "officer" 
                      ? (locale === "bn" ? "অফিসার" : "Specialist") 
                      : (locale === "bn" ? "কৃষক" : "Farmer")}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-500 font-semibold">
                  <div className="flex items-center gap-1">
                    <Phone size={10} className="text-emerald-600" />
                    <span>{u.phone}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin size={10} className="text-emerald-600" />
                    <span>{u.district}</span>
                  </div>
                </div>

                {u.crop_types && u.crop_types.length > 0 && (
                  <div className="flex gap-1.5 items-center flex-wrap pt-1.5 border-t border-slate-50">
                    <Tag size={10} className="text-emerald-600 shrink-0" />
                    <span className="text-[9px] text-gray-400 font-bold">
                      {locale === "bn" ? "ফসলের ফোকাস:" : "Crop Focus:"}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {u.crop_types.map((crop) => (
                        <span key={crop} className="bg-slate-50 text-slate-600 text-[8px] font-bold px-2 py-0.5 rounded">
                          {crop}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-xs text-gray-400">
            {locale === "bn" ? "কোনো গ্রাহক খুঁজে পাওয়া যায়নি।" : "No users found."}
          </div>
        )}
      </div>
    </div>
  );
}
