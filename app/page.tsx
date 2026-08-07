"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { Bot, Stethoscope, LineChart, CloudSun, Users, CheckCircle, History, Cpu, Sprout } from "lucide-react";

export default function Home() {
  const { t, locale } = useLanguage();
  const { user } = useAuth();

  const features = [
    {
      icon: Bot,
      title: locale === "bn" ? "এগ্রিজিপিটি (AgriGPT)" : "AgriGPT Chatbot",
      desc: locale === "bn" ? "ভয়েস কমান্ডের মাধ্যমে সরাসরি বাংলায় কৃষি সমস্যার তাত্ক্ষণিক সমাধান।" : "Get instant solutions to farming queries in Bangla using voice commands.",
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      icon: Stethoscope,
      title: locale === "bn" ? "এআই ফসল ডাক্তার" : "AI Crop Doctor",
      desc: locale === "bn" ? "ফসলের পাতার ছবি আপলোড করে রোগ নির্ণয় এবং উপযুক্ত ওষুধ জানুন।" : "Upload leaf photos to diagnose diseases and get recommended pesticides.",
      color: "text-rose-600 bg-rose-50",
    },
    {
      icon: History,
      title: locale === "bn" ? "সেবার ইতিহাস" : "History",
      desc: locale === "bn" ? "কৃষকের পূর্ববর্তী রোগ সনাক্তকরণ এবং বুকিংয়ের সম্পূর্ণ ইতিহাস।" : "Complete log of past diagnoses, prescriptions, and expert review bookings.",
      color: "text-sky-600 bg-sky-50",
    },
    {
      icon: Users,
      title: locale === "bn" ? "বিশেষজ্ঞ পরামর্শ" : "Expert Consult",
      desc: locale === "bn" ? "যেকোনো সময় অভিজ্ঞ সরকারি বা বেসরকারি কৃষি কর্মকর্তা বুকিং ও প্রেসক্রিপশন।" : "Book agricultural extension officers for instant digital prescription reviews.",
      color: "text-orange-600 bg-orange-50",
    },
    {
      icon: Cpu,
      title: locale === "bn" ? "আইওটি খামার" : "IoT Monitor",
      desc: locale === "bn" ? "স্মার্ট ডিভাইস সংযোগের মাধ্যমে রিয়েল-টাইম আর্দ্রতা, তাপমাত্রা ও নিরাপত্তা মনিটর।" : "Real-time smart farm monitoring with device connection, temperature, and warnings.",
      color: "text-sky-600 bg-sky-50",
    },
    {
      icon: CloudSun,
      title: locale === "bn" ? "স্মার্ট সেচ পরামর্শ" : "Smart Irrigation",
      desc: locale === "bn" ? "আবহাওয়া পূর্বাভাস ও মাটির আর্দ্রতা অনুযায়ী সেচ দেওয়ার গাইডলাইন।" : "Irrigation advice based on weather forecasts and soil moisture.",
      color: "text-amber-600 bg-amber-50",
    },
    {
      icon: LineChart,
      title: locale === "bn" ? "বাজার দর পূর্বাভাস" : "Market Price",
      desc: locale === "bn" ? "বিভিন্ন ফসলের জেলাভিত্তিক মূল্য এবং বিক্রয়ের উপযুক্ত সময় বিশ্লেষণ।" : "View district prices and crop selling time forecasts.",
      color: "text-lime-600 bg-lime-50",
    },
    {
      icon: Sprout,
      title: locale === "bn" ? "বীজ বাজার" : "Seed Store",
      desc: locale === "bn" ? "বাংলাদেশে পাওয়া যায় এমন উন্নত জাতের ও উচ্চ ফলনশীল বীজ সংগ্রহ করুন।" : "Buy high-quality, certified seeds for premium farming yields.",
      color: "text-emerald-600 bg-emerald-50",
    },
  ];

  const testimonials = [
    {
      name: locale === "bn" ? "মো: কাশেম মিঞা" : "Md. Kashem Miah",
      role: locale === "bn" ? "ধান চাষী, বগুড়া" : "Rice Farmer, Bogra",
      quote: locale === "bn" ? "“এগ্রিজিপিটির ভয়েস ফিচার আমার মতো চাষীদের জন্য আর্শীবাদ। মুখে বলে আমি ধানের পোকার প্রতিকার পেয়েছি।”" : "\"The voice feature is a blessing. I said my problem aloud and got the correct pesticide name immediately.\"",
    },
    {
      name: locale === "bn" ? "নূরজাহান বেগম" : "Nurjahan Begum",
      role: locale === "bn" ? "সবজি চাষী, মুন্সিগঞ্জ" : "Vegetable Farmer, Munshiganj",
      quote: locale === "bn" ? "“আলু গাছে মড়ক লাগার পর ছবি তুলে ডাক্তার ফিচারে দিতেই সঠিক ওষুধের নাম পেয়ে যাই, ফলন বেঁচে গেছে!”" : "\"When my potato plants were dying, I took a photo and got the exact fungicide. Saved my harvest!\"",
    },
  ];

  return (
    <div className="font-bangla bg-gradient-to-b from-emerald-50/50 to-white min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-emerald-600 to-emerald-700 px-5 pb-12 pt-10 text-white rounded-b-[2rem] text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/10 to-transparent pointer-events-none"></div>
        <span className="text-5xl mb-3 inline-block animate-bounce">🌾</span>
        <h1 className="text-3xl font-bold tracking-tight">
          {locale === "bn" ? "স্মার্ট চাষী, সমৃদ্ধ বাংলাদেশ" : "Smart Farming, Better Bangladesh"}
        </h1>
        <p className="mt-2 text-sm text-emerald-50 max-w-md mx-auto">
          {locale === "bn" 
            ? "কৃষকের ডিজিটাল সহকারী — বাংলায় কথা বলুন, রোগ সনাক্ত করুন, বাজার দর জানুন এবং বিশেষজ্ঞ কৃষিবিদের সেবা নিন।" 
            : "Your digital farming partner — speak in Bangla, diagnose crop illnesses, check market prices, and consult expert agricultural scientists."}
        </p>

        <div className="mt-8 flex flex-col gap-3 max-w-sm mx-auto">
          {user ? (
            <Link
              href={user.role === "farmer" ? "/farmer" : user.role === "officer" ? "/officer" : "/admin"}
              className="tap flex items-center justify-center rounded-2xl bg-white px-4 text-base font-bold text-emerald-700 hover:bg-emerald-50 active:scale-95 transition-all shadow-lg hover-scale"
            >
              🚀 {locale === "bn" ? "ড্যাশবোর্ডে প্রবেশ করুন" : "Enter Dashboard"}
            </Link>
          ) : (
            <Link
              href="/login"
              className="tap flex items-center justify-center rounded-2xl bg-white px-4 text-base font-bold text-emerald-700 hover:bg-emerald-50 active:scale-95 transition-all shadow-lg hover-scale"
            >
              🔐 {locale === "bn" ? "লগইন / নতুন অ্যাকাউন্ট" : "Login / Create Account"}
            </Link>
          )}
        </div>
      </section>

      {/* Statistics Row */}
      <section className="px-4 -mt-6">
        <div className="grid grid-cols-3 gap-2 bg-white rounded-2xl p-4 shadow-lg border border-emerald-50 text-center">
          <div>
            <div className="text-xl font-bold text-emerald-600">{locale === "bn" ? "১০,০০০+" : "10,000+"}</div>
            <div className="text-[10px] text-gray-400 font-semibold">{locale === "bn" ? "সক্রিয় কৃষক" : "Active Farmers"}</div>
          </div>
          <div className="border-x border-gray-100">
            <div className="text-xl font-bold text-emerald-600">{locale === "bn" ? "২০০+" : "200+"}</div>
            <div className="text-[10px] text-gray-400 font-semibold">{locale === "bn" ? "কৃষি অফিসার" : "Agri Officers"}</div>
          </div>
          <div>
            <div className="text-xl font-bold text-emerald-600">{locale === "bn" ? "৯৮%" : "98%"}</div>
            <div className="text-[10px] text-gray-400 font-semibold">{locale === "bn" ? "সঠিক সমাধান" : "Accuracy"}</div>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="px-4 py-8">
        <h2 className="text-lg font-bold text-emerald-900 mb-5 text-center">
          {locale === "bn" ? "প্ল্যাটফর্মের মূল সেবাসমূহ" : "Key Platform Services"}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="flex gap-4 bg-white p-4 rounded-2xl border border-emerald-50 card-shadow hover-scale"
              >
                <div className={`h-12 w-12 shrink-0 rounded-xl flex items-center justify-center ${f.color}`}>
                  <Icon size={26} />
                </div>
                <div>
                  <h3 className="text-md font-bold text-gray-800 leading-snug">{f.title}</h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-emerald-50/50 px-4 py-8 border-y border-emerald-100">
        <h2 className="text-lg font-bold text-emerald-900 mb-5 text-center">
          {locale === "bn" ? "চাষীদের অভিজ্ঞতা" : "Farmers' Success Stories"}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {testimonials.map((t, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 shadow-sm border border-emerald-100/50">
              <p className="text-sm text-gray-600 italic leading-relaxed">{t.quote}</p>
              <div className="mt-3 flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center text-xs font-bold text-emerald-700">
                  {t.name[0]}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-800">{t.name}</h4>
                  <p className="text-[10px] text-gray-400">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer Info */}
      <footer className="px-4 py-8 text-center text-xs text-gray-400">
        <div className="flex justify-center gap-2 mb-3 text-emerald-600 font-semibold">
          <span className="flex items-center gap-1"><CheckCircle size={12} /> {locale === "bn" ? "সরকার অনুমোদিত" : "Govt Approved"}</span>
          <span>•</span>
          <span className="flex items-center gap-1"><CheckCircle size={12} /> {locale === "bn" ? "ভয়েস সাপোর্ট" : "Bangla Voice"}</span>
        </div>
        <p>© {new Date().getFullYear()} BDকৃষিবিদ. {locale === "bn" ? "সর্বস্বত্ব সংরক্ষিত।" : "All Rights Reserved."}</p>
      </footer>
    </div>
  );
}
