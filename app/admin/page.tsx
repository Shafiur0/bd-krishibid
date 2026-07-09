"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb } from "@/lib/supabase";
import { Users, ShieldCheck, Stethoscope, Calendar, ArrowRight, Settings, UsersRound, TrendingUp, ShoppingCart } from "lucide-react";

export default function AdminDashboard() {
  const { user } = useAuth();
  const { locale } = useLanguage();

  const [stats, setStats] = useState({
    usersCount: 0,
    officersCount: 0,
    diagnosesCount: 0,
    bookingsCount: 0,
    seedOrdersCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const usersList = await mockDb.getUsers();
        const profilesList = await mockDb.getOfficerProfiles();
        const verified = profilesList.filter((p) => p.verified).length;
        const diags = await mockDb.getDiagnoses();
        const consultsList = await mockDb.getConsultations();
        const ordersList = await mockDb.getSeedOrders();

        setStats({
          usersCount: usersList.length,
          officersCount: verified,
          diagnosesCount: diags.length,
          bookingsCount: consultsList.length, // real count of consultations
          seedOrdersCount: ordersList.length,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (!user) return null;

  return (
    <div className="font-bangla px-4 py-5 space-y-5">
      {/* Admin Title */}
      <section className="bg-slate-800 text-white rounded-3xl p-5 shadow-lg relative overflow-hidden">
        <span className="text-xs text-slate-400">সিস্টেম অ্যাডমিন প্যানেল</span>
        <h2 className="text-xl font-bold mt-0.5">{user.name}</h2>
        <p className="text-[10px] text-slate-300 mt-1">প্ল্যাটফর্মের সকল তথ্য পরিচালনা করুন</p>
      </section>

      {/* Analytics matrix */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl p-4 card-shadow border border-emerald-50/50">
          <Users className="text-slate-500 mb-1" size={24} />
          <div className="text-xl font-bold text-gray-800">
            {loading ? "..." : stats.usersCount}
          </div>
          <div className="text-[10px] text-gray-400 font-semibold uppercase">মোট ব্যবহারকারী</div>
        </div>

        <div className="bg-white rounded-2xl p-4 card-shadow border border-emerald-50/50">
          <ShieldCheck className="text-emerald-600 mb-1" size={24} />
          <div className="text-xl font-bold text-gray-800">
            {loading ? "..." : stats.officersCount}
          </div>
          <div className="text-[10px] text-gray-400 font-semibold uppercase">যাচাইকৃত অফিসার</div>
        </div>

        <div className="bg-white rounded-2xl p-4 card-shadow border border-emerald-50/50">
          <Stethoscope className="text-rose-500 mb-1" size={24} />
          <div className="text-xl font-bold text-gray-800">
            {loading ? "..." : stats.diagnosesCount}
          </div>
          <div className="text-[10px] text-gray-400 font-semibold uppercase">ফসল রোগ নির্ণয়</div>
        </div>

        <div className="bg-white rounded-2xl p-4 card-shadow border border-emerald-50/50">
          <Calendar className="text-sky-500 mb-1" size={24} />
          <div className="text-xl font-bold text-gray-800">
            {loading ? "..." : stats.bookingsCount}
          </div>
          <div className="text-[10px] text-gray-400 font-semibold uppercase">মোট পরামর্শ বুকিং</div>
        </div>

        <div className="bg-white rounded-2xl p-4 card-shadow border border-emerald-50/50">
          <ShoppingCart className="text-pink-600 mb-1" size={24} />
          <div className="text-xl font-bold text-gray-800">
            {loading ? "..." : stats.seedOrdersCount}
          </div>
          <div className="text-[10px] text-gray-400 font-semibold uppercase">বীজ অর্ডারসমূহ</div>
        </div>
      </section>

      {/* Admin Modules Links */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider block">সিস্টেম মডিউলসমূহ</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <Link
            href="/admin/users"
            className="tap flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl card-shadow hover-scale text-left"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-slate-100 text-slate-700 rounded-xl"><UsersRound size={18} /></span>
              <div>
                <span className="text-xs font-bold text-gray-800 block">ব্যবহারকারী তালিকা</span>
                <span className="text-[9px] text-gray-400 block mt-0.5">কৃষক ও কর্মকর্তাদের প্রোফাইল</span>
              </div>
            </div>
            <ArrowRight size={16} className="text-slate-500" />
          </Link>

          <Link
            href="/admin/officers"
            className="tap flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl card-shadow hover-scale text-left"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl"><ShieldCheck size={18} /></span>
              <div>
                <span className="text-xs font-bold text-gray-800 block">অফিসার অনুমোদন</span>
                <span className="text-[9px] text-gray-400 block mt-0.5">নতুন আবেদন যাচাই ও ভেরিফিকেশন</span>
              </div>
            </div>
            <ArrowRight size={16} className="text-slate-500" />
          </Link>

          <Link
            href="/admin/prices"
            className="tap flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl card-shadow hover-scale text-left"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-lime-50 text-lime-700 rounded-xl"><TrendingUp size={18} /></span>
              <div>
                <span className="text-xs font-bold text-gray-800 block">বাজার দর হালনাগাদ</span>
                <span className="text-[9px] text-gray-400 block mt-0.5">ফসলের জেলাভিত্তিক মূল্য পরিবর্তন</span>
              </div>
            </div>
            <ArrowRight size={16} className="text-slate-500" />
          </Link>

          <Link
            href="/admin/seeds"
            className="tap flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl card-shadow hover-scale text-left"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-pink-50 text-pink-700 rounded-xl"><ShoppingCart size={18} /></span>
              <div>
                <span className="text-xs font-bold text-gray-800 block">বীজ অর্ডারসমূহ</span>
                <span className="text-[9px] text-gray-400 block mt-0.5 font-semibold">গ্রাহকের বীজ ক্রয় পরিচালনা করুন</span>
              </div>
            </div>
            <ArrowRight size={16} className="text-slate-500" />
          </Link>

          <Link
            href="/admin/works"
            className="tap flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl card-shadow hover-scale text-left"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-teal-50 text-teal-700 rounded-xl"><Stethoscope size={18} /></span>
              <div>
                <span className="text-xs font-bold text-gray-800 block">বিশেষজ্ঞের কাজ</span>
                <span className="text-[9px] text-gray-400 block mt-0.5 font-semibold">পরামর্শ ও প্রেসক্রিপশন পর্যালোচনা</span>
              </div>
            </div>
            <ArrowRight size={16} className="text-slate-500" />
          </Link>
        </div>
      </section>
    </div>
  );
}
