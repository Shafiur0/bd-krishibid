"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { Phone, CheckCircle, HelpCircle } from "lucide-react";

export default function LoginPage() {
  const { login, register } = useAuth();
  const { t, locale } = useLanguage();

  // Login steps
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp" | "register">("phone");
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Registration fields
  const [name, setName] = useState("");
  const [role, setRole] = useState<"farmer" | "officer" | "admin">("farmer");
  const [district, setDistrict] = useState("বগুড়া");
  const [selectedCrops, setSelectedCrops] = useState<string[]>([]);

  const districts = ["বগুড়া", "ঢাকা", "রংপুর", "মুন্সিগঞ্জ", "খুলনা", "রাজশাহী"];
  const cropOptions = ["ধান", "গম", "আলু", "বেগুন", "টমেটো", "পেঁয়াজ", "ভুট্টা"];

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");

    if (!/^\d{11}$/.test(phone)) {
      setError(t("login.invalidPhone"));
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep("otp");
      setInfoMsg(t("login.otpSentSuccess"));
    }, 800);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");

    if (!/^\d{4}$/.test(otp)) {
      setError(t("login.invalidOtp"));
      return;
    }

    setLoading(true);
    try {
      const res = await login(phone, otp);
      setLoading(false);
      if (res.success) {
        if (res.requiresRegister) {
          setStep("register");
        }
      } else {
        setError(res.error || t("common.error"));
      }
    } catch {
      setLoading(false);
      setError(t("common.error"));
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError(locale === "bn" ? "নাম প্রদান করুন।" : "Please enter your name.");
      return;
    }

    setLoading(true);
    try {
      const ok = await register(name, role, district, selectedCrops);
      setLoading(false);
      if (!ok) {
        setError(t("common.error"));
      }
    } catch {
      setLoading(false);
      setError(t("common.error"));
    }
  };

  const toggleCrop = (crop: string) => {
    if (selectedCrops.includes(crop)) {
      setSelectedCrops(selectedCrops.filter((c) => c !== crop));
    } else {
      setSelectedCrops([...selectedCrops, crop]);
    }
  };

  return (
    <div className="font-bangla px-4 py-8 w-full max-w-2xl mx-auto flex flex-col justify-center min-h-[calc(100vh-100px)]">
      {/* Inline styles for custom marquee animation */}
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee-text {
          display: inline-block;
          animation: marquee 12s linear infinite;
        }
      `}</style>

      <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-emerald-50 relative overflow-hidden">
        {/* Visual brand indicator */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500"></div>

        {/* Animated Tagline Ticker */}
        <div className="w-full overflow-hidden bg-emerald-50/50 rounded-2xl py-3 px-4 mb-6 border border-emerald-100/50 relative">
          <div className="whitespace-nowrap text-xs md:text-sm text-emerald-800 font-extrabold animate-marquee-text">
            {locale === "bn" 
              ? "🌾 কৃষির উন্নয়নে স্মার্ট প্রযুক্তি — এআই ও অভিজ্ঞ কৃষিবিদের সমন্বিত সেবা" 
              : "🌾 Bridging fields and expertise with AI diagnostics and real-time expert reviews"}
          </div>
        </div>

        <div className="text-center mb-6">
          <span className="text-5xl inline-block mb-3">🌾</span>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800">{t("login.title")}</h2>
          <p className="text-sm md:text-base text-gray-400 mt-1.5">{t("login.subtitle")}</p>
        </div>

        {error && (
          <div className="mb-4 bg-rose-50 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-rose-100">
            ⚠️ {error}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 bg-emerald-50 text-emerald-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-emerald-100 flex items-start gap-1">
            <CheckCircle size={14} className="shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Step 1: Input Phone */}
        {step === "phone" && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                {t("login.phoneLabel")}
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3.5 text-gray-400" size={18} />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("login.phonePlaceholder")}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 outline-none text-base focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="tap w-full flex items-center justify-center rounded-2xl bg-emerald-600 font-bold text-white shadow-md hover:bg-emerald-700 active:scale-98 transition-all disabled:opacity-50"
            >
              {loading ? t("common.loading") : t("login.sendOtp")}
            </button>
          </form>
        )}

        {/* Step 2: Input OTP */}
        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                {t("login.otpLabel")}
              </label>
              <input
                type="number"
                required
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder={t("login.otpPlaceholder")}
                className="w-full text-center py-3 rounded-2xl border border-gray-200 outline-none text-lg font-bold tracking-widest focus:border-emerald-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="tap w-full flex items-center justify-center rounded-2xl bg-emerald-600 font-bold text-white shadow-md hover:bg-emerald-700 active:scale-98 transition-all disabled:opacity-50"
            >
              {loading ? t("common.loading") : t("login.verifyOtp")}
            </button>

            <button
              type="button"
              onClick={() => setStep("phone")}
              className="w-full text-center text-xs text-emerald-700 font-bold hover:underline"
            >
              {locale === "bn" ? "মোবাইল নম্বর পরিবর্তন করুন" : "Change Mobile Number"}
            </button>
          </form>
        )}

        {/* Step 3: Registration Profile Setup */}
        {step === "register" && (
          <form onSubmit={handleRegister} className="space-y-4">
            <h3 className="text-sm font-bold text-emerald-800 border-b border-emerald-50 pb-2 mb-2">
              {t("login.selectRole")}
            </h3>

            {/* Role Radio Pills */}
            <div className="grid grid-cols-3 gap-2">
              {(["farmer", "officer", "admin"] as const).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setRole(r)}
                  className={`tap flex flex-col items-center justify-center rounded-2xl border text-xs font-bold transition-all ${
                    role === r
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm"
                      : "border-gray-200 bg-white text-gray-500 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-base">
                    {r === "farmer" ? "👨‍🌾" : r === "officer" ? "🎓" : "⚙️"}
                  </span>
                  <span>{t(`common.${r}`)}</span>
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">
                {locale === "bn" ? "পূর্ণ নাম (বাংলায়)" : "Full Name"}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={locale === "bn" ? "যেমন: আব্দুর রহমান" : "e.g., Abdur Rahman"}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 outline-none text-sm focus:border-emerald-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">
                {locale === "bn" ? "জেলা নির্বাচন" : "Select District"}
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 outline-none text-sm bg-white focus:border-emerald-500 transition-colors"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {role !== "admin" && (
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2">
                  {role === "farmer"
                    ? (locale === "bn" ? "কোন ফসলগুলো চাষ করেন?" : "Which crops do you grow?")
                    : (locale === "bn" ? "কোন ফসলগুলোতে বিশেষত্ব আছে?" : "Which crops are your specialty?")}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {cropOptions.map((crop) => {
                    const selected = selectedCrops.includes(crop);
                    return (
                      <button
                        type="button"
                        key={crop}
                        onClick={() => toggleCrop(crop)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          selected
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                      >
                        {crop}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="tap w-full flex items-center justify-center rounded-2xl bg-emerald-600 font-bold text-white shadow-md hover:bg-emerald-700 active:scale-98 transition-all disabled:opacity-50"
            >
              {loading ? t("common.loading") : (locale === "bn" ? "নিবন্ধন সম্পন্ন করুন" : "Complete Registration")}
            </button>
          </form>
        )}
      </div>

      <div className="mt-5 text-center text-xs text-gray-400 flex items-center justify-center gap-1">
        <HelpCircle size={14} />
        <span>{locale === "bn" ? "লগইন করতে যেকোনো ১১ সংখ্যার নম্বর ব্যবহার করুন।" : "Use any 11-digit number to log in."}</span>
      </div>
    </div>
  );
}
