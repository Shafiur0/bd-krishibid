"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Bot, Stethoscope, History, Calendar, CheckSquare, Users, TrendingUp } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";

export default function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  if (!user) return null;

  let items: Array<{ href: string; label: string; icon: any }> = [];

  if (user.role === "farmer") {
    items = [
      { href: "/farmer", label: t("common.home"), icon: Home },
      { href: "/farmer/chat", label: t("common.chat"), icon: Bot },
      { href: "/farmer/doctor", label: t("common.doctor"), icon: Stethoscope },
      { href: "/farmer/history", label: t("common.history"), icon: History },
    ];
  } else if (user.role === "officer") {
    items = [
      { href: "/officer", label: t("common.home"), icon: Home },
      { href: "/officer/schedule", label: locale === "bn" ? "স্লট" : "Slots", icon: Calendar },
      { href: "/officer/consultations", label: locale === "bn" ? "পরামর্শ" : "Consults", icon: CheckSquare },
    ];
  } else if (user.role === "admin") {
    items = [
      { href: "/admin", label: locale === "bn" ? "ড্যাশবোর্ড" : "Dashboard", icon: Home },
      { href: "/admin/users", label: locale === "bn" ? "গ্রাহক" : "Users", icon: Users },
      { href: "/admin/officers", label: locale === "bn" ? "অফিসার" : "Officers", icon: CheckSquare },
      { href: "/admin/prices", label: locale === "bn" ? "বাজার দর" : "Prices", icon: TrendingUp },
      { href: "/admin/works", label: locale === "bn" ? "কাজ" : "Works", icon: Stethoscope },
    ];
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-emerald-100 bg-white shadow-[0_-4px_16px_rgba(29,158,117,0.08)]">
      <div className="max-w-6xl mx-auto grid text-center" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map(({ href, label, icon: Icon }) => {
          // Match active route by exact prefix or absolute match
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`tap flex flex-col items-center justify-center gap-0.5 py-2 text-xs transition-colors duration-150 ${
                active ? "text-emerald-700 font-bold" : "text-gray-500 hover:text-emerald-600"
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.5 : 2} className={active ? "scale-110 text-emerald-600" : ""} />
              <span className="text-[11px]">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
