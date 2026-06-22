"use client";

import React, { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { Sun, Cloud, CloudRain, Loader2, Thermometer, Droplet, Sparkles, AlertTriangle } from "lucide-react";

interface WeatherForecastItem {
  day: string;
  temp: number;
  condition: string;
  icon: string;
  rainProb: number;
}

export default function IrrigationAdvisorPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  const [cropType, setCropType] = useState("ধান");
  const [area, setArea] = useState("১");
  const [soilType, setSoilType] = useState("দোআঁশ");
  const [moisture, setMoisture] = useState(45);
  
  const [forecast, setForecast] = useState<WeatherForecastItem[]>([]);
  const [recommendation, setRecommendation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const crops = ["ধান", "গম", "আলু", "বেগুন", "টমেটো", "পেঁয়াজ"];
  const soilTypes = [
    { value: "বালু", label: t("irrigation.sandy") },
    { value: "দোআঁশ", label: t("irrigation.loamy") },
    { value: "এঁটেল", label: t("irrigation.clayey") },
  ];

  const fetchAdvice = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/irrigation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropType,
          area,
          soilType,
          moisture,
          district: user.district,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setForecast(data.forecast || []);
        setRecommendation(data.recommendation || "");
      } else {
        setError(locale === "bn" ? "সেচ পরামর্শ পেতে সমস্যা হয়েছে।" : "Failed to load irrigation details.");
      }
    } catch {
      setError(t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvice();
  }, [cropType, soilType, user]);

  const getWeatherIcon = (icon: string) => {
    switch (icon) {
      case "sunny":
        return <Sun className="text-amber-500 animate-spin-slow" size={24} />;
      case "rainy":
        return <CloudRain className="text-sky-500" size={24} />;
      default:
        return <Cloud className="text-slate-400" size={24} />;
    }
  };

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={t("irrigation.title")}
        subtitle={t("irrigation.subtitle")}
        emoji="💧"
        fallbackUrl="/farmer"
      />

      <div className="p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Inputs */}
          <div className="space-y-5">
            {/* Form Inputs card */}
            <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1.5">{t("irrigation.cropType")}</label>
                  <select
                    value={cropType}
                    onChange={(e) => setCropType(e.target.value)}
                    className="w-full text-xs font-semibold px-2 py-2.5 rounded-xl border border-gray-200 outline-none bg-white text-gray-700 focus:border-emerald-500"
                  >
                    {crops.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1.5">{t("irrigation.area")}</label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 mb-1.5">{t("irrigation.soilType")}</label>
                <div className="grid grid-cols-3 gap-2">
                  {soilTypes.map((s) => (
                    <button
                      type="button"
                      key={s.value}
                      onClick={() => setSoilType(s.value)}
                      className={`tap flex items-center justify-center rounded-xl border text-xs font-bold transition-all ${
                        soilType === s.value
                          ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                          : "border-gray-200 bg-white text-gray-500"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Soil moisture slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-gray-500">
                  <span>{t("irrigation.moisture")}</span>
                  <span className="text-emerald-700">{moisture}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={moisture}
                  onChange={(e) => setMoisture(Number(e.target.value))}
                  onMouseUp={fetchAdvice}
                  onTouchEnd={fetchAdvice}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div className="flex justify-between text-[9px] text-gray-400 font-bold">
                  <span>{locale === "bn" ? "শুষ্ক (০%)" : "Dry (0%)"}</span>
                  <span>{locale === "bn" ? "পরিমিত সেচ" : "Normal"}</span>
                  <span>{locale === "bn" ? "ভেজা (১০০%)" : "Wet (100%)"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Forecast & AI Advice */}
          <div className="space-y-5">
            {/* 7-Day weather forecast slider */}
            <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                {t("irrigation.weatherForecast")} ({user?.district})
              </h3>
              <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
                {forecast.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center justify-center bg-slate-50 border border-slate-100 rounded-2xl p-3 shrink-0 w-16 text-center space-y-1.5 shadow-sm"
                  >
                    <span className="text-[10px] font-bold text-gray-500">{item.day}</span>
                    {getWeatherIcon(item.icon)}
                    <div className="text-xs font-black text-gray-800 flex items-center justify-center">
                      <Thermometer size={10} className="text-gray-400" />
                      <span>{item.temp}°</span>
                    </div>
                    <div className="text-[8px] font-bold text-sky-600 flex items-center justify-center gap-0.5">
                      <Droplet size={8} />
                      <span>{item.rainProb}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Recommendations card */}
            <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={16} className="text-emerald-600" />
                <span>{t("irrigation.advisorResult")}</span>
              </h3>

              {loading ? (
                <div className="flex items-center justify-center py-6 text-emerald-600 text-xs gap-1.5">
                  <Loader2 className="animate-spin" size={16} />
                  <span>{t("common.loading")}</span>
                </div>
              ) : error ? (
                <div className="bg-rose-50 text-rose-700 p-3 rounded-2xl text-xs font-semibold border border-rose-100 flex items-start gap-1">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              ) : (
                <div className="text-xs text-gray-600 leading-relaxed font-semibold whitespace-pre-line bg-emerald-50/30 p-3 rounded-2xl border border-emerald-50/50">
                  {recommendation}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
