"use client";

import React, { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import Markdown from "@/components/Markdown";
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
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";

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
  // Real-time Graph state for Soil Moisture
  const [history, setHistory] = useState<any[]>([]);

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

  const getMoistureStatus = (val: number) => {
    if (val < 35) return locale === "bn" ? "শুষ্ক" : "Dry";
    if (val < 70) return locale === "bn" ? "উপযুক্ত" : "Optimal";
    return locale === "bn" ? "ভেজা" : "Wet";
  };

  // Fetch AI irrigation recommendations
  const fetchAdvice = async (overrideMoisture?: any) => {
    if (!user) return;
    setLoading(true);
    setError("");
    const finalMoisture = (typeof overrideMoisture === "number") 
      ? overrideMoisture 
      : moisture;

    try {
      const res = await fetch("/api/irrigation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropType,
          area,
          soilType,
          moisture: finalMoisture,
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

        // Update real-time moisture history
        if (data && data.last_seen) {
          setHistory((prev) => {
            const timeStr = new Date(data.last_seen).toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit"
            });

            // Prevent duplicate logs for the same timestamp pings
            if (prev.length > 0 && prev[prev.length - 1].rawTime === data.last_seen) {
              return prev;
            }

            const newPoint = {
              time: timeStr,
              rawTime: data.last_seen,
              moisture: Number(data.moisture) || 0
            };

            const updated = [...prev, newPoint];
            return updated.slice(-15); // keep last 15 points
          });
        }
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
      const val = Number(iotState.moisture);
      setMoisture(val);
      fetchAdvice(val);
    }
  };

  useEffect(() => {
    fetchAdvice();
  }, [cropType, soilType, user]);

  // Run initial load and set polling interval for IoT State
  useEffect(() => {
    // Generate initial moisture history points
    const initialHistory = [];
    const now = new Date();
    for (let i = 10; i >= 1; i--) {
      const timePast = new Date(now.getTime() - i * 5000);
      const timeStr = timePast.toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
      initialHistory.push({
        time: timeStr,
        rawTime: timePast.toISOString(),
        moisture: 40 + Math.floor(Math.random() * 10)
      });
    }
    setHistory(initialHistory);

    fetchIotState();
    const interval = setInterval(fetchIotState, 3000);
    return () => clearInterval(interval);
  }, [locale]);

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
          <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-4 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-50 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl p-2.5 bg-emerald-50 rounded-2xl">📟</span>
                <div>
                  <h4 className="text-xs font-black text-gray-800 flex items-center gap-2">
                    <span>{locale === "bn" ? "মাটির আর্দ্রতা মনিটর (রিয়েল-টাইম)" : "Soil Moisture Monitor (Real-time)"}</span>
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

            {/* Split layout: Gauge on Left, Graph on Right */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Radial Progress Gauge */}
              <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-slate-50/50 rounded-2xl border border-slate-100 relative">
                <span className="text-[10px] font-black text-gray-500 mb-3 tracking-wider uppercase">
                  {locale === "bn" ? "সেন্সর মাটির আর্দ্রতা" : "Sensor Soil Moisture"}
                </span>

                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="48"
                      stroke="#f1f5f9"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="48"
                      stroke="#0284c7"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={301.6}
                      strokeDashoffset={301.6 - (Math.min(100, Math.max(0, iotState.moisture)) / 100) * 301.6}
                      strokeLinecap="round"
                      className="transition-all duration-1000 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-slate-800">{toBanglaNum(iotState.moisture)}%</span>
                    <span className="text-[10px] text-sky-600 font-bold flex items-center gap-0.5">
                      <span>💧</span>
                      <span>{getMoistureStatus(iotState.moisture)}</span>
                    </span>
                  </div>
                </div>

                <span className="text-[9px] font-black text-gray-400 mt-3 tracking-wider uppercase">
                  {locale === "bn" ? "বাস্তব সময় রিডিং" : "Real-time Reading"}
                </span>
              </div>

              {/* Real-time Graph */}
              <div className="md:col-span-8 space-y-2 h-full flex flex-col justify-center">
                {history.length > 0 && (
                  <div className="space-y-2 animate-fadeIn">
                    <div className="flex justify-between items-center text-[10px] font-black text-slate-600">
                      <span>📈 {locale === "bn" ? "মাটির আর্দ্রতা পরিবর্তনের গ্রাফ" : "Soil Moisture Variation Graph"}</span>
                      <span className="bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md text-[9px] font-bold">
                        {locale === "bn" ? `আর্দ্রতা: ${toBanglaNum(iotState.moisture)}%` : `Moisture: ${iotState.moisture}%`}
                      </span>
                    </div>

                    <div className="h-28 w-full text-[10px] font-bold text-gray-400">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={history} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                          <defs>
                            <linearGradient id="colorMoisture" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="rgb(14, 165, 233)" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="rgb(14, 165, 233)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="time" stroke="#94a3b8" />
                          <YAxis
                            stroke="#94a3b8"
                            domain={[0, 100]}
                            tickFormatter={(value) => `${locale === "bn" ? toBanglaNum(value) : value}`}
                          />
                          <Tooltip
                            contentStyle={{
                              background: "#fff",
                              border: "1px solid #f1f5f9",
                              borderRadius: "12px",
                              boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)",
                              fontSize: "11px",
                              fontWeight: "bold",
                              fontFamily: "inherit"
                            }}
                            formatter={(value: any) => [
                              `${locale === "bn" ? toBanglaNum(value) : value}%`,
                              locale === "bn" ? "মাটির আর্দ্রতা" : "Soil Moisture"
                            ]}
                          />
                          <Area
                            type="monotone"
                            dataKey="moisture"
                            stroke="rgb(2, 132, 199)"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorMoisture)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>
            </div>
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
                <div className="text-xs text-gray-600 leading-relaxed font-bold bg-emerald-50/30 p-4 rounded-2xl border border-emerald-50/50">
                  <Markdown content={recommendation} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
