"use client";

import "./globals.css";
import { AuthProvider, useAuth } from "@/lib/AuthContext";
import { LanguageProvider, useLanguage } from "@/lib/LanguageContext";
import BottomNav from "@/components/BottomNav";
import { LogOut } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

function Header() {
  const { user, logout } = useAuth();
  const { locale, setLocale, t } = useLanguage();
  const pathname = usePathname();

  let items: Array<{ href: string; label: string }> = [];
  if (user) {
    if (user.role === "farmer") {
      items = [
        { href: "/farmer", label: t("common.home") },
        { href: "/farmer/chat", label: t("common.chat") },
        { href: "/farmer/doctor", label: t("common.doctor") },
        { href: "/farmer/history", label: t("common.history") },
        { href: "/farmer/consult", label: locale === "bn" ? "বিশেষজ্ঞ পরামর্শ" : "Consultation" },
        { href: "/farmer/iot", label: locale === "bn" ? "আইওটি খামার" : "IoT Monitor" },
        { href: "/farmer/irrigation", label: locale === "bn" ? "স্মার্ট সেচ" : "Smart Irrigation" },
        { href: "/farmer/prices", label: locale === "bn" ? "বাজার দর" : "Market Prices" },
        { href: "/farmer/seeds", label: locale === "bn" ? "বীজ বাজার" : "Seed Store" },
      ];
    } else if (user.role === "officer") {
      items = [
        { href: "/officer", label: t("common.home") },
        { href: "/officer/schedule", label: locale === "bn" ? "স্লট" : "Slots" },
        { href: "/officer/consultations", label: locale === "bn" ? "পরামর্শ" : "Consultations" },
      ];
    } else if (user.role === "admin") {
      items = [
        { href: "/admin", label: locale === "bn" ? "ড্যাশবোর্ড" : "Dashboard" },
        { href: "/admin/users", label: locale === "bn" ? "গ্রাহক" : "Users" },
        { href: "/admin/officers", label: locale === "bn" ? "অফিসার" : "Officers" },
        { href: "/admin/prices", label: locale === "bn" ? "বাজার দর" : "Market Prices" },
        { href: "/admin/works", label: locale === "bn" ? "বিশেষজ্ঞের কাজ" : "Specialist Works" },
      ];
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-emerald-100 bg-white/95 shadow-sm backdrop-blur">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-1.5 font-bangla shrink-0">
          <span className="text-xl">🌾</span>
          <div>
            <span className="text-sm font-bold text-emerald-800 tracking-tight block">BDকৃষিবিদ</span>
            {user && (
              <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-semibold capitalize">
                {user.role === "farmer"
                  ? (locale === "bn" ? "কৃষক" : "Farmer")
                  : user.role === "officer"
                    ? (locale === "bn" ? "কর্মকর্তা" : "Officer")
                    : (locale === "bn" ? "অ্যাডমিন" : "Admin")}
              </span>
            )}
          </div>
        </div>

        {user && (
          <nav className="hidden md:flex items-center gap-1 lg:gap-2.5 font-bangla mx-4 overflow-x-auto no-scrollbar">
            {items.map(({ href, label }) => {
              const active = pathname === href || (href !== "/farmer" && href !== "/officer" && href !== "/admin" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
                    active
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-gray-600 hover:text-emerald-700 hover:bg-emerald-50/50"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-3 shrink-0">
          {/* Language selector toggle button */}
          <button
            onClick={() => setLocale(locale === "bn" ? "en" : "bn")}
            className="tap flex items-center justify-center rounded-xl bg-emerald-50 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition-all"
          >
            {locale === "bn" ? "English" : "বাংলা"}
          </button>

          {user && (
            <button
              onClick={logout}
              title={locale === "bn" ? "লগআউট" : "Logout"}
              className="tap flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 active:scale-95 transition-all"
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

function MainLayoutContent({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1 w-full max-w-6xl mx-auto pb-24 md:pb-8 relative">{children}</main>
      <BottomNav />
    </>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <title>BDকৃষিবিদ — কৃষকের ডিজিটাল সঙ্গী</title>
        <meta
          name="description"
          content="AI চালিত স্মার্ট কৃষি প্ল্যাটফর্ম — বাংলায়, ভয়েস সাপোর্ট সহ। AgriGPT, ফসল ডাক্তার ও বিশেষজ্ঞ পরামর্শ।"
        />
        <meta name="theme-color" content="#1D9E75" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link
          rel="icon"
          href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🌾</text></svg>"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-slate-50 min-h-screen">
        <div className="w-full min-h-screen relative flex flex-col">
          <LanguageProvider>
            <AuthProvider>
              <MainLayoutContent>{children}</MainLayoutContent>
            </AuthProvider>
          </LanguageProvider>
        </div>
      </body>
    </html>
  );
}
