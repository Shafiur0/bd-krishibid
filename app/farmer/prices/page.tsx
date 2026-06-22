"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { useLanguage } from "@/lib/LanguageContext";
import { MARKET_PRICES } from "@/lib/marketData";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, ShoppingBag, Loader2, Sparkles, AlertCircle } from "lucide-react";

export default function PricePredictorPage() {
  const { t, locale } = useLanguage();

  const [selectedCrop, setSelectedCrop] = useState<"paddy" | "potato" | "onion">("paddy");
  const [selectedDistrict, setSelectedDistrict] = useState("ঢাকা");
  
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const cropData = MARKET_PRICES[selectedCrop];

  const fetchAnalysis = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/prices/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropName: cropData.name_bn,
          trendData: cropData.trend,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setAnalysis(data.analysis);
      } else {
        setError(locale === "bn" ? "বাজার পরিস্থিতি বিশ্লেষণ করা যায়নি।" : "Failed to load market analysis.");
      }
    } catch {
      setError(t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, [selectedCrop]);

  const cropOptions = [
    { value: "paddy", label: "ধান" },
    { value: "potato", label: "আলু" },
    { value: "onion", label: "পেঁয়াজ" },
  ];
  const districtOptions = ["ঢাকা", "বগুড়া", "রংপুর", "মুন্সিগঞ্জ", "যশোর"];

  const currentPrice = cropData.markets[0]?.price || 0;

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={t("prices.title")}
        subtitle={t("prices.subtitle")}
        emoji="📈"
        fallbackUrl="/farmer"
      />

      <div className="p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Selections, Price, Markets */}
          <div className="space-y-5">
            {/* Dropdowns */}
            <div className="grid grid-cols-2 gap-3 bg-white p-4 rounded-3xl card-shadow border border-emerald-50/50">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 mb-1.5">{t("prices.cropSelect")}</label>
                <select
                  value={selectedCrop}
                  onChange={(e) => setSelectedCrop(e.target.value as any)}
                  className="w-full text-xs font-semibold px-2 py-2.5 rounded-xl border border-gray-200 outline-none bg-white text-gray-700 focus:border-emerald-500"
                >
                  {cropOptions.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 mb-1.5">{t("prices.districtSelect")}</label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="w-full text-xs font-semibold px-2 py-2.5 rounded-xl border border-gray-200 outline-none bg-white text-gray-700 focus:border-emerald-500"
                >
                  {districtOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Current Price and Recommendation Card */}
            <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-3xl p-5 shadow-lg space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] text-emerald-100 uppercase tracking-widest block font-semibold">
                    {t("prices.currentPrice")}
                  </span>
                  <div className="text-3xl font-black mt-1">
                    ৳{currentPrice} <span className="text-xs text-emerald-200 font-normal">/ {cropData.unit}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-white/10 px-3 py-1.5 rounded-xl text-xs font-bold border border-white/5">
                  <TrendingUp size={14} />
                  <span>{locale === "bn" ? "দাম উর্ধ্বমুখী" : "Rising"}</span>
                </div>
              </div>

              <div className="bg-white/10 rounded-2xl p-3 border border-white/5 flex gap-2.5 items-start">
                <ShoppingBag className="shrink-0 mt-0.5" size={16} />
                <div>
                  <span className="text-[10px] text-emerald-100 font-bold block">{t("prices.recommendation")}</span>
                  <span className="text-xs font-bold mt-1 block">
                    {cropData.advice}
                  </span>
                </div>
              </div>
            </div>

            {/* Nearby Markets Table */}
            <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                {t("prices.nearbyMarkets")}
              </h3>
              <div className="overflow-hidden border border-emerald-50 rounded-2xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-emerald-50/50 text-emerald-800 uppercase font-bold border-b border-emerald-50">
                    <tr>
                      <th className="px-4 py-2.5">{locale === "bn" ? "বাজারের নাম" : "Market"}</th>
                      <th className="px-4 py-2.5 text-right">{locale === "bn" ? "দর" : "Price"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700 font-semibold">
                    {cropData.markets.map((m, idx) => (
                      <tr key={idx} className={m.name.includes(cropData.bestMarket) ? "bg-emerald-50/20" : ""}>
                        <td className="px-4 py-3 flex items-center gap-1">
                          <span>{m.name}</span>
                          {m.name.includes(cropData.bestMarket) && (
                            <span className="bg-emerald-100 text-emerald-800 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase">
                              {locale === "bn" ? "সর্বোত্তম" : "Best"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-800 font-bold">
                          ৳{m.price} / {cropData.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Chart & AI Analysis */}
          <div className="space-y-5">
            {/* Recharts 6-Month Trend Chart */}
            <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                {locale === "bn" ? "গত ৬ মাসের দর বিশ্লেষণ" : "6-Month Trend"}
              </h3>
              <div className="h-44 w-full text-xs font-bold text-gray-400">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cropData.trend} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="m" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip />
                    <Line type="monotone" dataKey="price" stroke="#1D9E75" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* AI Analysis Card */}
            <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={16} className="text-emerald-600 animate-spin" />
                <span>{t("prices.aiAnalysis")}</span>
              </h3>

              {loading ? (
                <div className="flex items-center justify-center py-6 text-emerald-600 text-xs gap-1.5">
                  <Loader2 className="animate-spin" size={16} />
                  <span>{t("common.loading")}</span>
                </div>
              ) : error ? (
                <div className="bg-rose-50 text-rose-700 p-3 rounded-2xl text-xs font-semibold border border-rose-100 flex items-start gap-1">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              ) : (
                <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                  {analysis}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
