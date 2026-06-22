"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  emoji?: string;
  fallbackUrl?: string;
}

export default function PageHeader({ title, subtitle, emoji, fallbackUrl }: PageHeaderProps) {
  const router = useRouter();
  const { t } = useLanguage();

  const handleBack = () => {
    if (fallbackUrl) {
      router.push(fallbackUrl);
    } else {
      router.back();
    }
  };

  return (
    <header className="sticky top-[60px] z-40 flex items-center gap-3 border-b border-emerald-100 bg-white/95 px-4 py-3 backdrop-blur shadow-sm">
      <button
        onClick={handleBack}
        aria-label={t("common.back")}
        className="tap flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
      >
        <ArrowLeft size={20} />
      </button>
      <div>
        <h1 className="text-md font-bold leading-tight text-emerald-800 flex items-center gap-1">
          {emoji ? <span>{emoji}</span> : null}
          <span>{title}</span>
        </h1>
        {subtitle ? (
          <p className="text-[11px] text-gray-500 leading-normal">{subtitle}</p>
        ) : null}
      </div>
    </header>
  );
}
