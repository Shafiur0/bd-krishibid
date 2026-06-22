"use client";

import "./globals.css";
import { AuthProvider, useAuth } from "@/lib/AuthContext";
import { LanguageProvider, useLanguage } from "@/lib/LanguageContext";
import BottomNav from "@/components/BottomNav";
import { LogOut } from "lucide-react";

function Header() {
  const { user, logout } = useAuth();
  const { locale, setLocale } = useLanguage();

  return (
    <header className="sticky top-0 z-50 border-b border-emerald-100 bg-white/95 shadow-sm backdrop-blur">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-1.5 font-bangla">
          <span className="text-xl">🌾</span>
          <div>
            <span className="text-sm font-bold text-emerald-800 tracking-tight block">BDকৃষিবিদ</span>
            {user && (
              <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-semibold capitalize">
                {user.role === "farmer" ? "কৃষক" : user.role === "officer" ? "কর্মকর্তা" : "অ্যাডমিন"}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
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
              title="লগআউট"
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
      <main className="flex-1 w-full max-w-6xl mx-auto pb-24 relative">{children}</main>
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
