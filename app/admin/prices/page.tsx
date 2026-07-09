"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { mockDb, MarketPrice } from "@/lib/supabase";
import { useLanguage } from "@/lib/LanguageContext";
import { CheckCircle, TrendingUp, Save, Loader2 } from "lucide-react";

export default function AdminPricesPage() {
  const { t, locale } = useLanguage();
  
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [editPriceMap, setEditPriceMap] = useState<Record<string, string>>({});
  
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [success, setSuccess] = useState("");

  const loadPrices = async () => {
    setLoading(true);
    try {
      const list = await mockDb.getMarketPrices();
      setPrices(list);
      
      const priceMap: Record<string, string> = {};
      list.forEach((p) => {
        priceMap[p.id] = p.price_per_kg.toString();
      });
      setEditPriceMap(priceMap);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrices();
  }, []);

  const handlePriceChange = (id: string, value: string) => {
    setEditPriceMap({
      ...editPriceMap,
      [id]: value,
    });
  };

  const handleUpdatePrice = async (id: string) => {
    const val = parseFloat(editPriceMap[id]);
    if (isNaN(val) || val <= 0) {
      alert(locale === "bn" ? "সঠিক মূল্য টাইপ করুন।" : "Please enter a valid price.");
      return;
    }

    setUpdatingId(id);
    setSuccess("");

    try {
      await mockDb.updateMarketPrice(id, val);
      setSuccess(locale === "bn" ? "বাজার দর সফলভাবে পরিবর্তন করা হয়েছে!" : "Market price updated successfully!");
      loadPrices();
    } catch {
      alert(t("common.error"));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={locale === "bn" ? "বাজার মূল্য তালিকা" : "Market Price List"}
        subtitle={locale === "bn" ? "ফসলের জেলাভিত্তিক খুচরা ও পাইকারি মূল্য পরিবর্তন করুন" : "Edit district-level retail & wholesale crop prices"}
        emoji="📈"
        fallbackUrl="/admin"
      />

      <div className="p-4 space-y-4">
        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle size={16} className="text-emerald-700 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="bg-white rounded-3xl p-5 card-shadow border border-slate-100 space-y-4">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
            {locale === "bn" ? "চলমান ফসলের দরসমূহ" : "Current Crop Market Rates"}
          </h3>

          {loading ? (
            <div className="text-center py-6 text-xs text-gray-400">{t("common.loading")}</div>
          ) : prices.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {prices.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col gap-2 p-3.5 bg-slate-50 border border-slate-100 rounded-2xl"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-bold text-gray-800 block">
                        {p.crop_name} • {p.district}
                      </span>
                      <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">
                        {locale === "bn" ? "বাজার: " : "Market: "}{p.market_name}
                      </span>
                    </div>
                    <span className="text-[8px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                      ৳{p.price_per_kg} {locale === "bn" ? "/ কেজি" : "/ kg"}
                    </span>
                  </div>

                  {/* Edit Form */}
                  <div className="flex gap-2 items-center pt-2 border-t border-slate-200/50">
                    <div className="flex-1 flex items-center bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-700">
                      <span className="text-gray-400 mr-1.5">৳</span>
                      <input
                        type="number"
                        step="0.01"
                        value={editPriceMap[p.id] || ""}
                        onChange={(e) => handlePriceChange(p.id, e.target.value)}
                        className="w-full bg-transparent outline-none"
                      />
                      <span className="text-gray-400 ml-1.5">{locale === "bn" ? "/ কেজি" : "/ kg"}</span>
                    </div>

                    <button
                      onClick={() => handleUpdatePrice(p.id)}
                      disabled={updatingId === p.id}
                      className="tap flex h-9 px-3 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white shadow-sm shrink-0"
                    >
                      {updatingId === p.id ? (
                        <Loader2 className="animate-spin" size={12} />
                      ) : (
                        <>
                          <Save size={12} className="mr-1" /> {locale === "bn" ? "আপডেট" : "Update"}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-xs text-gray-400">
              {locale === "bn" ? "কোনো বাজার দর ডেটা পাওয়া যায়নি।" : "No market price data found."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
