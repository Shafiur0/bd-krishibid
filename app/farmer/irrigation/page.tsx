"use client";

import React, { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { 
  Sun, 
  Cloud, 
  CloudRain, 
  Loader2, 
  Thermometer, 
  Droplet, 
  Sparkles, 
  AlertTriangle,
  Wifi,
  WifiOff,
  Cpu,
  Power,
  Sliders,
  Code,
  Copy,
  Check,
  Info,
  HelpCircle
} from "lucide-react";
// Recharts import removed

interface WeatherForecastItem {
  day: string;
  temp: number;
  condition: string;
  icon: string;
  rainProb: number;
}

interface IotState {
  id: string;
  moisture: number;
  temperature?: number;
  humidity?: number;
  pump: boolean;
  aux: boolean;
  mode: "manual" | "auto";
  threshold: number;
  last_seen: string;
  is_online?: boolean;
}

export default function IrrigationAdvisorPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  // Manual irrigation advice states
  const [cropType, setCropType] = useState("ধান");
  const [area, setArea] = useState("১");
  const [soilType, setSoilType] = useState("দোআঁশ");
  const [moisture, setMoisture] = useState(45);
  
  const [forecast, setForecast] = useState<WeatherForecastItem[]>([]);
  const [recommendation, setRecommendation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // IoT Dashboard states
  const [iotState, setIotState] = useState<IotState | null>(null);
  const [iotLoading, setIotLoading] = useState(true);
  const [iotError, setIotError] = useState("");
  // Removed unused IoT UI states

  const crops = ["ধান", "গম", "আলু", "বেগুন", "টমেটো", "পেঁয়াজ"];
  const soilTypes = [
    { value: "বালু", label: t("irrigation.sandy") },
    { value: "দোআঁশ", label: t("irrigation.loamy") },
    { value: "এঁটেল", label: t("irrigation.clayey") },
  ];

  const toBanglaNum = (num: number | string) => {
    const banglaDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    return num
      .toString()
      .split("")
      .map((d) => (isNaN(parseInt(d)) ? d : banglaDigits[parseInt(d)]))
      .join("");
  };

  // Fetch AI irrigation recommendations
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

  // IoT state operations
  const fetchIotState = async () => {
    try {
      const res = await fetch("/api/iot");
      if (res.ok) {
        const data = await res.json();
        setIotState(data);
        setIotError("");
      } else {
        setIotError("Failed to fetch IoT status");
      }
    } catch {
      setIotError("Failed to connect to IoT service");
    } finally {
      setIotLoading(false);
    }
  };

  const updateIotControl = async (updates: Partial<IotState>) => {
    // Optimistic UI updates
    if (iotState) {
      setIotState({ ...iotState, ...updates });
    }

    try {
      const res = await fetch("/api/iot/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const data = await res.json();
        setIotState(data);
      } else {
        // Revert on error
        fetchIotState();
      }
    } catch {
      fetchIotState();
    }
  };

  // Sync sensor moisture with AI advisor
  const syncSensorMoisture = () => {
    if (iotState) {
      setMoisture(Number(iotState.moisture));
    }
  };

  useEffect(() => {
    fetchAdvice();
  }, [cropType, soilType, user]);

  // Run initial load and set polling interval for IoT State
  useEffect(() => {
    fetchIotState();
    const interval = setInterval(fetchIotState, 3000);
    return () => clearInterval(interval);
  }, []);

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

      <div className="p-4 space-y-6">
        {/* Simple IoT Sensor Status Card */}
        {iotState && (
          <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
            <div className="flex items-center gap-3">
              <span className="text-2xl p-2.5 bg-emerald-50 rounded-2xl">📟</span>
              <div>
                <h4 className="text-xs font-black text-gray-800 flex items-center gap-2">
                  <span>{locale === "bn" ? "আইওটি সেন্সর স্থিতি" : "IoT Sensor Status"}</span>
                  {iotState.is_online ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping" />
                      <span>{locale === "bn" ? "অনলাইন" : "Online"}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] bg-slate-50 text-slate-500 px-2 py-0.5 rounded-full font-bold">
                      {locale === "bn" ? "অফলাইন" : "Offline"}
                    </span>
                  )}
                </h4>
                <p className="text-[10px] text-gray-400 font-semibold mt-1">
                  {iotState.is_online
                    ? (locale === "bn"
                        ? `আইওটি সেন্সর মাটির আর্দ্রতা বর্তমানে ${toBanglaNum(iotState.moisture)}% রিড করছে।`
                        : `IoT sensor soil moisture currently reads ${iotState.moisture}%.`)
                    : (locale === "bn"
                        ? "সেন্সর অফলাইনে আছে। অনুগ্রহ করে ম্যানুয়াল ফর্ম ব্যবহার করুন।"
                        : "Sensor offline. Please use the manual form below.")}
                </p>
              </div>
            </div>

            {iotState.is_online && (
              <button
                type="button"
                onClick={syncSensorMoisture}
                className="tap w-full sm:w-auto px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5"
              >
                <span>🔄</span>
                <span>{locale === "bn" ? "সেন্সরের আর্দ্রতা ব্যবহার করুন" : "Use Sensor Moisture"}</span>
              </button>
            )}
          </div>
        )}

        {/* 2-COLUMN MAIN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Form Inputs */}
          <div className="space-y-5">
            <div className="bg-white rounded-3xl p-6 card-shadow border border-emerald-50/50 space-y-5">
              <h3 className="text-sm font-black text-gray-800 flex items-center gap-1.5 border-b border-gray-50 pb-3 mb-2">
                <span className="text-lg">🌱</span>
                <span>{locale === "bn" ? "ম্যানুয়াল সেচ পরামর্শক ফর্ম" : "Manual Irrigation Advisor Form"}</span>
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold text-gray-400 uppercase mb-1.5">{t("irrigation.cropType")}</label>
                  <select
                    value={cropType}
                    onChange={(e) => setCropType(e.target.value)}
                    className="w-full text-xs font-bold px-3 py-3 rounded-xl border border-gray-200 outline-none bg-white text-gray-700 focus:border-emerald-500 transition-all cursor-pointer"
                  >
                    {crops.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-gray-400 uppercase mb-1.5">{t("irrigation.area")}</label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full text-xs font-bold px-3.5 py-3 rounded-xl border border-gray-200 outline-none focus:border-emerald-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-gray-400 uppercase mb-1.5">{t("irrigation.soilType")}</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {soilTypes.map((s) => (
                    <button
                      type="button"
                      key={s.value}
                      onClick={() => setSoilType(s.value)}
                      className={`tap flex items-center justify-center py-2.5 rounded-xl border text-xs font-black transition-all ${
                        soilType === s.value
                          ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm"
                          : "border-gray-200 bg-white text-gray-500 hover:bg-slate-50"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Soil moisture slider */}
              <div className="space-y-2 bg-slate-50/50 p-4 rounded-2xl border border-gray-50">
                <div className="flex justify-between text-xs font-black text-gray-500">
                  <span>{t("irrigation.moisture")}</span>
                  <span className="text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">{moisture}%</span>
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
                <div className="flex justify-between text-[9px] text-gray-400 font-black">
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
            <div className="bg-white rounded-3xl p-6 card-shadow border border-emerald-50/50 space-y-4">
              <h3 className="text-xs font-black text-emerald-950 uppercase tracking-widest flex items-center gap-1">
                <span>📍</span>
                <span>{t("irrigation.weatherForecast")} ({user?.district})</span>
              </h3>
              <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                {forecast.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center justify-center bg-slate-50 border border-slate-100/50 rounded-2xl p-4 shrink-0 w-20 text-center space-y-2 shadow-sm hover:border-emerald-100 transition-all duration-300"
                  >
                    <span className="text-[10px] font-black text-gray-400">{item.day}</span>
                    <span className="transform hover:scale-110 transition-transform duration-300">{getWeatherIcon(item.icon)}</span>
                    <div className="text-xs font-black text-gray-800 flex items-center justify-center">
                      <Thermometer size={10} className="text-gray-400" />
                      <span>{item.temp}°</span>
                    </div>
                    <div className="text-[8px] font-black text-sky-600 flex items-center justify-center gap-0.5">
                      <Droplet size={8} />
                      <span>{item.rainProb}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Recommendations card */}
            <div className="bg-white rounded-3xl p-6 card-shadow border border-emerald-50/50 space-y-4">
              <h3 className="text-sm font-black text-emerald-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 pb-3">
                <Sparkles size={16} className="text-emerald-600" />
                <span>{t("irrigation.advisorResult")}</span>
              </h3>

              {loading ? (
                <div className="flex items-center justify-center py-10 text-emerald-600 text-xs gap-2">
                  <Loader2 className="animate-spin" size={20} />
                  <span className="font-bold">{t("common.loading")}</span>
                </div>
              ) : error ? (
                <div className="bg-rose-50 text-rose-700 p-4 rounded-2xl text-xs font-bold border border-rose-100 flex items-start gap-2 animate-shake">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              ) : (
                <div className="text-xs text-gray-600 leading-relaxed font-bold whitespace-pre-line bg-emerald-50/30 p-4 rounded-2xl border border-emerald-50/50">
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
