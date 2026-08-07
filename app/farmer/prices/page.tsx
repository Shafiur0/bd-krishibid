"use client";

import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import Markdown from "@/components/Markdown";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, MarketPrice, PriceHistory } from "@/lib/supabase";
import { isGrainCrop, toMaund, trendDirection } from "@/lib/marketData";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, TrendingDown, Minus, ShoppingBag, Loader2, Sparkles, AlertCircle } from "lucide-react";

const ALL_DISTRICTS = "__all__";

export default function PricePredictorPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [history, setHistory] = useState<PriceHistory[]>([]);
  const [loadingPrices, setLoadingPrices] = useState(true);

  const [selectedCrop, setSelectedCrop] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState(ALL_DISTRICTS);

  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load the shared market price table the admin also edits.
  useEffect(() => {
    const load = async () => {
      try {
        const list = await mockDb.getMarketPrices();
        setPrices(list);
        if (list.length) {
          // Prefer a crop the farmer actually grows, else the first available.
          const owned = (user?.crop_types || []).find((c) =>
            list.some((p) => p.crop_name === c)
          );
          setSelectedCrop(owned || list[0].crop_name);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingPrices(false);
      }
    };
    load();
  }, [user]);

  // Crop and district options come from the data, never a hardcoded list.
  const cropOptions = useMemo(
    () => Array.from(new Set(prices.map((p) => p.crop_name))),
    [prices]
  );

  const districtOptions = useMemo(
    () =>
      Array.from(
        new Set(prices.filter((p) => p.crop_name === selectedCrop).map((p) => p.district))
      ),
    [prices, selectedCrop]
  );

  // Reset a district filter that the newly selected crop has no rows for.
  useEffect(() => {
    if (selectedDistrict !== ALL_DISTRICTS && !districtOptions.includes(selectedDistrict)) {
      setSelectedDistrict(ALL_DISTRICTS);
    }
  }, [districtOptions, selectedDistrict]);

  const cropMarkets = useMemo(
    () =>
      prices
        .filter(
          (p) =>
            p.crop_name === selectedCrop &&
            (selectedDistrict === ALL_DISTRICTS || p.district === selectedDistrict)
        )
        .sort((a, b) => b.price_per_kg - a.price_per_kg),
    [prices, selectedCrop, selectedDistrict]
  );

  // Load recorded history for the chart whenever the selection changes.
  useEffect(() => {
    if (!selectedCrop) return;
    let cancelled = false;
    const load = async () => {
      try {
        const rows = await mockDb.getPriceHistory(
          selectedCrop,
          selectedDistrict === ALL_DISTRICTS ? undefined : selectedDistrict
        );
        if (!cancelled) setHistory(rows);
      } catch (e) {
        console.error(e);
        if (!cancelled) setHistory([]);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedCrop, selectedDistrict]);

  // True when the series is the indicative stand-in rather than recorded
  // readings, so the chart can say so instead of implying real market movement.
  const isDemoSeries = useMemo(
    () => history.length > 0 && history.every((h) => h.id.startsWith("demo-")),
    [history]
  );

  // Build the chart series. Within a single day the latest reading for a given
  // market wins (so correcting a price twice in one day does not average the
  // stale value back in); across markets the day's readings are averaged, which
  // is what makes the "all districts" view readable.
  const chartData = useMemo(() => {
    const days = new Map<string, Map<string, { price: number; at: string }>>();

    history.forEach((h) => {
      const day = h.recorded_at.slice(0, 10);
      let markets = days.get(day);
      if (!markets) {
        markets = new Map();
        days.set(day, markets);
      }
      const existing = markets.get(h.price_id);
      if (!existing || h.recorded_at >= existing.at) {
        markets.set(h.price_id, { price: h.price_per_kg, at: h.recorded_at });
      }
    });

    return Array.from(days.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([day, markets]) => {
        const values = Array.from(markets.values());
        const avg = values.reduce((sum, v) => sum + v.price, 0) / values.length;
        return {
          m: new Date(day).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
            month: "short",
            day: "numeric",
          }),
          price: Math.round(avg * 100) / 100,
        };
      });
  }, [history, locale]);

  // Signature of the plotted values, so the analysis refreshes when the numbers
  // change even if the number of points happens to stay the same.
  const chartSignature = useMemo(() => chartData.map((d) => d.price).join(","), [chartData]);

  const direction = useMemo(
    () => trendDirection(chartData.map((d) => ({ price_per_kg: d.price }))),
    [chartData]
  );

  const topMarket = cropMarkets[0];
  const currentPrice = topMarket?.price_per_kg || 0;
  const showMaund = selectedCrop ? isGrainCrop(selectedCrop) : false;

  const trendLabel =
    direction === "rising"
      ? t("prices.trendRising")
      : direction === "falling"
      ? t("prices.trendFalling")
      : t("prices.trendStable");

  const adviceLabel =
    direction === "rising"
      ? t("prices.adviceRising")
      : direction === "falling"
      ? t("prices.adviceFalling")
      : t("prices.adviceStable");

  const TrendIcon =
    direction === "rising" ? TrendingUp : direction === "falling" ? TrendingDown : Minus;

  // Compact market list for the analysis prompt.
  const marketSummary = useMemo(
    () =>
      cropMarkets.map((m) => ({
        market: m.market_name,
        district: m.district,
        price: m.price_per_kg,
      })),
    [cropMarkets]
  );
  const marketSignature = useMemo(
    () => marketSummary.map((m) => `${m.market}:${m.price}`).join(","),
    [marketSummary]
  );

  // Ask the AI to read the recorded points, in the active language. A crop with
  // no history yet still gets an answer based on today's market spread.
  useEffect(() => {
    if (!selectedCrop || marketSummary.length === 0) {
      setAnalysis("");
      return;
    }

    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/prices/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cropName: selectedCrop,
            district: selectedDistrict === ALL_DISTRICTS ? "" : selectedDistrict,
            trendData: chartData,
            markets: marketSummary,
            locale,
          }),
        });

        const data = await res.json();
        if (cancelled) return;

        if (res.ok && data.analysis) {
          setAnalysis(data.analysis);
        } else {
          setError(
            data.error ||
              (locale === "bn"
                ? "বাজার পরিস্থিতি বিশ্লেষণ করা যায়নি।"
                : "Failed to load market analysis.")
          );
        }
      } catch {
        if (!cancelled) setError(t("common.error"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCrop, selectedDistrict, chartSignature, marketSignature, locale]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={t("prices.title")}
        subtitle={t("prices.subtitle")}
        emoji="📈"
        fallbackUrl="/farmer"
      />

      <div className="p-4">
        {loadingPrices ? (
          <div className="flex items-center justify-center py-20 text-emerald-600 text-xs gap-2">
            <Loader2 className="animate-spin" size={20} />
            <span className="font-bold">{t("common.loading")}</span>
          </div>
        ) : cropOptions.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border-2 border-dashed border-emerald-100/70 text-xs text-gray-400">
            {t("prices.noData")}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left Column: Selections, Price, Markets */}
            <div className="space-y-5">
              {/* Dropdowns */}
              <div className="grid grid-cols-2 gap-3 bg-white p-4 rounded-3xl card-shadow border border-emerald-50/50">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1.5">
                    {t("prices.cropSelect")}
                  </label>
                  <select
                    value={selectedCrop}
                    onChange={(e) => setSelectedCrop(e.target.value)}
                    className="w-full text-xs font-semibold px-2 py-2.5 rounded-xl border border-gray-200 outline-none bg-white text-gray-700 focus:border-emerald-500"
                  >
                    {cropOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1.5">
                    {t("prices.districtSelect")}
                  </label>
                  <select
                    value={selectedDistrict}
                    onChange={(e) => setSelectedDistrict(e.target.value)}
                    className="w-full text-xs font-semibold px-2 py-2.5 rounded-xl border border-gray-200 outline-none bg-white text-gray-700 focus:border-emerald-500"
                  >
                    <option value={ALL_DISTRICTS}>{t("prices.allDistricts")}</option>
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
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0">
                    <span className="text-[10px] text-emerald-100 uppercase tracking-widest block font-semibold">
                      {t("prices.currentPrice")}
                    </span>
                    <div className="text-3xl font-black mt-1">
                      ৳{currentPrice}{" "}
                      <span className="text-xs text-emerald-200 font-normal">
                        / {t("prices.perKg")}
                      </span>
                    </div>
                    {showMaund && currentPrice > 0 && (
                      <div className="text-[11px] text-emerald-100 font-semibold mt-1">
                        ≈ ৳{toMaund(currentPrice).toLocaleString()} / {t("prices.perMaund")}
                      </div>
                    )}
                    {topMarket && (
                      <div className="text-[10px] text-emerald-100/80 font-semibold mt-1 truncate">
                        {topMarket.market_name}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 bg-white/10 px-3 py-1.5 rounded-xl text-xs font-bold border border-white/5 shrink-0">
                    <TrendIcon size={14} />
                    <span>{trendLabel}</span>
                  </div>
                </div>

                <div className="bg-white/10 rounded-2xl p-3 border border-white/5 flex gap-2.5 items-start">
                  <ShoppingBag className="shrink-0 mt-0.5" size={16} />
                  <div>
                    <span className="text-[10px] text-emerald-100 font-bold block">
                      {t("prices.recommendation")}
                    </span>
                    <span className="text-xs font-bold mt-1 block">{adviceLabel}</span>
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
                        <th className="px-4 py-2.5">{t("prices.marketColumn")}</th>
                        <th className="px-4 py-2.5 text-right">{t("prices.priceColumn")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700 font-semibold">
                      {cropMarkets.map((m, idx) => (
                        <tr key={m.id} className={idx === 0 ? "bg-emerald-50/20" : ""}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span>{m.market_name}</span>
                              {idx === 0 && cropMarkets.length > 1 && (
                                <span className="bg-emerald-100 text-emerald-800 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase">
                                  {t("prices.best")}
                                </span>
                              )}
                            </div>
                            <div className="text-[9px] text-gray-400 font-semibold mt-0.5">
                              {m.district} • {t("prices.source")}: {m.source}
                            </div>
                            <div className="text-[9px] text-gray-400 font-semibold">
                              {t("prices.lastUpdated")}: {formatDate(m.date)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right align-top">
                            <div className="text-gray-800 font-bold">
                              ৳{m.price_per_kg} / {t("prices.perKg")}
                            </div>
                            {showMaund && (
                              <div className="text-[9px] text-gray-400 font-semibold mt-0.5">
                                ≈ ৳{toMaund(m.price_per_kg).toLocaleString()} /{" "}
                                {t("prices.perMaund")}
                              </div>
                            )}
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
              {/* Recorded price trend */}
              <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
                <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                  {t("prices.priceTrend")}
                </h3>
                {chartData.length < 2 ? (
                  <div className="py-10 text-center text-xs text-gray-400 font-semibold">
                    {t("prices.noHistory")}
                  </div>
                ) : (
                  <>
                  {isDemoSeries && (
                    <p className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5">
                      {t("prices.demoTrend")}
                    </p>
                  )}
                  <div className="h-44 w-full text-xs font-bold text-gray-400">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="m" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" domain={["auto", "auto"]} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="price"
                          stroke="#1D9E75"
                          strokeWidth={3}
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  </>
                )}
              </div>

              {/* AI Analysis Card */}
              <div className="bg-white rounded-3xl p-5 card-shadow border border-emerald-50/50 space-y-3">
                <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={16} className="text-emerald-600" />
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
                ) : analysis ? (
                  <Markdown
                    content={analysis}
                    className="text-xs text-gray-600 leading-relaxed font-semibold"
                  />
                ) : (
                  <div className="py-4 text-center text-xs text-gray-400 font-semibold">
                    {t("prices.noData")}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
