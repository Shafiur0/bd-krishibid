"use client";

import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { mockDb, MarketPrice } from "@/lib/supabase";
import { useLanguage } from "@/lib/LanguageContext";
import { isGrainCrop, toMaund } from "@/lib/marketData";
import { CheckCircle, Save, Loader2, Plus, Trash2, X, Pencil } from "lucide-react";

interface DraftPrice {
  crop_name: string;
  market_name: string;
  district: string;
  price_per_kg: string;
  source: string;
}

const EMPTY_DRAFT: DraftPrice = {
  crop_name: "",
  market_name: "",
  district: "",
  price_per_kg: "",
  source: "",
};

export default function AdminPricesPage() {
  const { t, locale } = useLanguage();
  const label = (bn: string, en: string) => (locale === "bn" ? bn : en);

  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState("");

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState<DraftPrice>(EMPTY_DRAFT);
  const [creating, setCreating] = useState(false);

  // Inline edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<DraftPrice>(EMPTY_DRAFT);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadPrices = async () => {
    setLoading(true);
    try {
      const list = await mockDb.getMarketPrices();
      setPrices(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrices();
  }, []);

  const flash = (message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(""), 3000);
  };

  // Group by crop so the list stays scannable as rows are added.
  const grouped = useMemo(() => {
    const map = new Map<string, MarketPrice[]>();
    prices.forEach((p) => {
      const list = map.get(p.crop_name);
      if (list) list.push(p);
      else map.set(p.crop_name, [p]);
    });
    return Array.from(map.entries());
  }, [prices]);

  const validate = (d: DraftPrice): string | null => {
    if (!d.crop_name.trim() || !d.market_name.trim() || !d.district.trim()) {
      return label("ফসল, বাজার ও জেলার নাম পূরণ করুন।", "Please fill in crop, market and district.");
    }
    const val = parseFloat(d.price_per_kg);
    if (isNaN(val) || val <= 0) {
      return label("সঠিক মূল্য টাইপ করুন।", "Please enter a valid price.");
    }
    return null;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate(draft);
    if (problem) {
      alert(problem);
      return;
    }

    setCreating(true);
    try {
      await mockDb.createMarketPrice({
        crop_name: draft.crop_name.trim(),
        market_name: draft.market_name.trim(),
        district: draft.district.trim(),
        price_per_kg: parseFloat(draft.price_per_kg),
        source: draft.source.trim() || label("প্রশাসক", "Admin"),
      });
      flash(label("নতুন বাজার দর যোগ করা হয়েছে!", "New market price added!"));
      setDraft(EMPTY_DRAFT);
      setShowAdd(false);
      loadPrices();
    } catch {
      alert(t("common.error"));
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (p: MarketPrice) => {
    setEditingId(p.id);
    setEditDraft({
      crop_name: p.crop_name,
      market_name: p.market_name,
      district: p.district,
      price_per_kg: p.price_per_kg.toString(),
      source: p.source,
    });
  };

  const handleSaveEdit = async (id: string) => {
    const problem = validate(editDraft);
    if (problem) {
      alert(problem);
      return;
    }

    setSavingId(id);
    try {
      await mockDb.updateMarketPrice(id, {
        crop_name: editDraft.crop_name.trim(),
        market_name: editDraft.market_name.trim(),
        district: editDraft.district.trim(),
        price_per_kg: parseFloat(editDraft.price_per_kg),
        source: editDraft.source.trim(),
      });
      flash(label("বাজার দর সফলভাবে পরিবর্তন করা হয়েছে!", "Market price updated successfully!"));
      setEditingId(null);
      loadPrices();
    } catch {
      alert(t("common.error"));
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (p: MarketPrice) => {
    const confirmed = window.confirm(
      label(
        `"${p.crop_name} • ${p.market_name}" দরটি মুছে ফেলতে চান? এর দরের ইতিহাসও মুছে যাবে।`,
        `Delete "${p.crop_name} • ${p.market_name}"? Its price history will be removed too.`
      )
    );
    if (!confirmed) return;

    setDeletingId(p.id);
    try {
      await mockDb.deleteMarketPrice(p.id);
      flash(label("বাজার দর মুছে ফেলা হয়েছে।", "Market price deleted."));
      loadPrices();
    } catch {
      alert(t("common.error"));
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  const fieldClass =
    "w-full px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500";

  return (
    <div className="font-bangla pb-20">
      <PageHeader
        title={label("বাজার মূল্য তালিকা", "Market Price List")}
        subtitle={label(
          "ফসলের জেলাভিত্তিক দর যোগ, পরিবর্তন ও মুছে ফেলুন — কৃষকরা সাথে সাথেই দেখতে পাবেন",
          "Add, edit and remove district-level crop prices — farmers see changes immediately"
        )}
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

        {/* Add new price */}
        <div className="bg-white rounded-3xl p-5 card-shadow border border-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              {label("নতুন দর যোগ করুন", "Add New Price")}
            </h3>
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="tap flex h-9 px-3 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white shadow-sm shrink-0"
            >
              {showAdd ? (
                <>
                  <X size={13} className="mr-1" /> {label("বাতিল", "Cancel")}
                </>
              ) : (
                <>
                  <Plus size={13} className="mr-1" /> {label("যোগ করুন", "Add")}
                </>
              )}
            </button>
          </div>

          {showAdd && (
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-1">
                    {label("ফসলের নাম", "Crop name")}
                  </label>
                  <input
                    type="text"
                    value={draft.crop_name}
                    onChange={(e) => setDraft({ ...draft, crop_name: e.target.value })}
                    placeholder={label("যেমন: ধান", "e.g., ধান")}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-1">
                    {label("বাজারের নাম", "Market name")}
                  </label>
                  <input
                    type="text"
                    value={draft.market_name}
                    onChange={(e) => setDraft({ ...draft, market_name: e.target.value })}
                    placeholder={label("যেমন: কারওয়ান বাজার", "e.g., কারওয়ান বাজার")}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-1">
                    {label("জেলা", "District")}
                  </label>
                  <input
                    type="text"
                    value={draft.district}
                    onChange={(e) => setDraft({ ...draft, district: e.target.value })}
                    placeholder={label("যেমন: ঢাকা", "e.g., ঢাকা")}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-1">
                    {label("দর (৳ / কেজি)", "Price (৳ / kg)")}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={draft.price_per_kg}
                    onChange={(e) => setDraft({ ...draft, price_per_kg: e.target.value })}
                    placeholder="32.50"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-1">
                    {label("তথ্যসূত্র", "Source")}
                  </label>
                  <input
                    type="text"
                    value={draft.source}
                    onChange={(e) => setDraft({ ...draft, source: e.target.value })}
                    placeholder={label("যেমন: স্থানীয় বাজার", "e.g., স্থানীয় বাজার")}
                    className={fieldClass}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="tap w-full flex items-center justify-center bg-emerald-600 text-white rounded-2xl font-bold text-xs shadow hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50 py-2.5"
              >
                {creating ? (
                  <Loader2 className="animate-spin" size={14} />
                ) : (
                  <>
                    <Plus size={14} className="mr-1" /> {label("দর সংরক্ষণ করুন", "Save price")}
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Existing prices, grouped by crop */}
        {loading ? (
          <div className="text-center py-10 text-xs text-gray-400">{t("common.loading")}</div>
        ) : grouped.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border-2 border-dashed border-slate-100 text-xs text-gray-400">
            {label("কোনো বাজার দর ডেটা পাওয়া যায়নি।", "No market price data found.")}
          </div>
        ) : (
          grouped.map(([crop, rows]) => (
            <div
              key={crop}
              className="bg-white rounded-3xl p-5 card-shadow border border-slate-100 space-y-4"
            >
              <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
                <span>{crop}</span>
                <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold">
                  {rows.length}
                </span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rows.map((p) => {
                  const isEditing = editingId === p.id;

                  return (
                    <div
                      key={p.id}
                      className="flex flex-col gap-2 p-3.5 bg-slate-50 border border-slate-100 rounded-2xl"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editDraft.crop_name}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, crop_name: e.target.value })
                            }
                            className={fieldClass}
                            placeholder={label("ফসল", "Crop")}
                          />
                          <input
                            type="text"
                            value={editDraft.market_name}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, market_name: e.target.value })
                            }
                            className={fieldClass}
                            placeholder={label("বাজার", "Market")}
                          />
                          <input
                            type="text"
                            value={editDraft.district}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, district: e.target.value })
                            }
                            className={fieldClass}
                            placeholder={label("জেলা", "District")}
                          />
                          <input
                            type="number"
                            step="0.01"
                            value={editDraft.price_per_kg}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, price_per_kg: e.target.value })
                            }
                            className={fieldClass}
                            placeholder={label("দর (৳ / কেজি)", "Price (৳ / kg)")}
                          />
                          <input
                            type="text"
                            value={editDraft.source}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, source: e.target.value })
                            }
                            className={fieldClass}
                            placeholder={label("তথ্যসূত্র", "Source")}
                          />

                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => handleSaveEdit(p.id)}
                              disabled={savingId === p.id}
                              className="tap flex-1 flex h-9 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white shadow-sm disabled:opacity-50"
                            >
                              {savingId === p.id ? (
                                <Loader2 className="animate-spin" size={12} />
                              ) : (
                                <>
                                  <Save size={12} className="mr-1" />{" "}
                                  {label("সংরক্ষণ", "Save")}
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="tap flex h-9 px-3 items-center justify-center rounded-xl bg-white border border-gray-200 text-[11px] font-bold text-gray-500 hover:bg-slate-50"
                            >
                              {label("বাতিল", "Cancel")}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-gray-800 block truncate">
                                {p.market_name}
                              </span>
                              <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">
                                {p.district} • {label("তথ্যসূত্র: ", "Source: ")}
                                {p.source}
                              </span>
                              <span className="text-[9px] text-gray-400 font-semibold block">
                                {label("হালনাগাদ: ", "Updated: ")}
                                {formatDate(p.date)}
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded block">
                                ৳{p.price_per_kg} {label("/ কেজি", "/ kg")}
                              </span>
                              {isGrainCrop(p.crop_name) && (
                                <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">
                                  ≈ ৳{toMaund(p.price_per_kg).toLocaleString()}{" "}
                                  {label("/ মণ", "/ maund")}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2 border-t border-slate-200/50">
                            <button
                              onClick={() => startEdit(p)}
                              className="tap flex-1 flex h-9 items-center justify-center rounded-xl bg-white border border-gray-200 text-[11px] font-bold text-gray-600 hover:bg-slate-50"
                            >
                              <Pencil size={12} className="mr-1" />{" "}
                              {label("পরিবর্তন", "Edit")}
                            </button>
                            <button
                              onClick={() => handleDelete(p)}
                              disabled={deletingId === p.id}
                              className="tap flex h-9 px-3 items-center justify-center rounded-xl bg-rose-50 border border-rose-100 text-[11px] font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                            >
                              {deletingId === p.id ? (
                                <Loader2 className="animate-spin" size={12} />
                              ) : (
                                <Trash2 size={12} />
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
