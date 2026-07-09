"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, SeedOrder } from "@/lib/supabase";
import {
  Calendar,
  MapPin,
  Phone,
  User,
  ShoppingBag,
  CreditCard,
  Truck,
  Loader2,
  AlertCircle
} from "lucide-react";

export default function AdminSeedsPage() {
  const { user } = useAuth();
  const { locale } = useLanguage();

  const [orders, setOrders] = useState<SeedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await mockDb.getSeedOrders();
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: SeedOrder["status"]) => {
    try {
      const updated = await mockDb.updateSeedOrderStatus(orderId, newStatus);
      if (updated) {
        // Refresh orders list
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
      }
    } catch (err) {
      console.error(err);
      alert("Failed to update status");
    }
  };

  if (!user || user.role !== "admin") return null;

  // Filter orders
  const filteredOrders = orders.filter((o) => {
    return filterStatus === "all" || o.status === filterStatus;
  });

  const statusOptions = [
    { key: "all", bn: "সব অর্ডার", en: "All Orders" },
    { key: "pending", bn: "বকেয়া", en: "Pending" },
    { key: "processing", bn: "প্রক্রিয়াকরণ", en: "Processing" },
    { key: "shipped", bn: "পাঠানো হয়েছে", en: "Shipped" },
    { key: "delivered", bn: "পৌঁছেছে", en: "Delivered" },
    { key: "cancelled", bn: "বাতিল", en: "Cancelled" }
  ];

  const statusColorMap = {
    pending: "bg-amber-100 text-amber-800 border-amber-200",
    processing: "bg-blue-100 text-blue-800 border-blue-200",
    shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
    delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
    cancelled: "bg-rose-100 text-rose-800 border-rose-200"
  };

  return (
    <div className="font-bangla pb-24">
      <PageHeader
        title={locale === "bn" ? "বীজ অর্ডার পরিচালনা" : "Seed Orders Management"}
        subtitle={locale === "bn" ? "সিস্টেমের সকল বীজ ক্রয় ও ডেলিভারি পরিচালনা করুন" : "Manage all seed purchases and delivery parameters"}
        emoji="📦"
        fallbackUrl="/admin"
      />

      <div className="p-4 space-y-4">
        {/* Status Filters */}
        <div className="bg-white p-3.5 rounded-3xl card-shadow border border-emerald-50/50 flex gap-2 overflow-x-auto no-scrollbar scroll-smooth">
          {statusOptions.map((opt) => {
            const active = filterStatus === opt.key;
            return (
              <button
                key={opt.key}
                onClick={() => setFilterStatus(opt.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10 scale-[1.02]"
                    : "bg-slate-50 hover:bg-slate-100 text-gray-500 border border-slate-100"
                }`}
              >
                {locale === "bn" ? opt.bn : opt.en}
              </button>
            );
          })}
        </div>

        {/* Orders Listing */}
        {loading ? (
          <div className="text-center py-20 flex flex-col items-center justify-center gap-2">
            <Loader2 className="animate-spin text-emerald-600" size={28} />
            <span className="text-xs text-gray-400 font-bold">{locale === "bn" ? "লোড হচ্ছে..." : "Loading..."}</span>
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-3xl p-5 border border-emerald-50/60 card-shadow space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Order header row */}
                  <div className="flex justify-between items-start border-b border-slate-100 pb-2.5">
                    <div>
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">
                        {locale === "bn" ? "অর্ডার আইডি" : "Order ID"}
                      </span>
                      <h4 className="text-xs font-mono font-bold text-emerald-800">#{order.id}</h4>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      {/* Status select dropdown */}
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value as SeedOrder["status"])}
                        className={`text-[10px] font-bold px-2 py-1 rounded-full border focus:outline-none cursor-pointer ${
                          statusColorMap[order.status]
                        }`}
                      >
                        <option value="pending">{locale === "bn" ? "বকেয়া (Pending)" : "Pending"}</option>
                        <option value="processing">{locale === "bn" ? "প্রক্রিয়াকরণ (Processing)" : "Processing"}</option>
                        <option value="shipped">{locale === "bn" ? "পাঠানো হয়েছে (Shipped)" : "Shipped"}</option>
                        <option value="delivered">{locale === "bn" ? "পৌঁছেছে (Delivered)" : "Delivered"}</option>
                        <option value="cancelled">{locale === "bn" ? "বাতিল (Cancelled)" : "Cancelled"}</option>
                      </select>
                    </div>
                  </div>

                  {/* Customer Information */}
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-100/50 rounded-2xl p-3 text-xs text-gray-600 font-semibold">
                    <div className="space-y-1">
                      <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">
                        {locale === "bn" ? "ক্রেতা কৃষক" : "Buyer Farmer"}
                      </span>
                      <span className="text-gray-800 flex items-center gap-1">
                        <User size={13} className="text-slate-400" />
                        {order.farmer_name}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">
                        {locale === "bn" ? "মোবাইল নম্বর" : "Mobile Number"}
                      </span>
                      <span className="text-gray-800 flex items-center gap-1 font-mono">
                        <Phone size={13} className="text-slate-400" />
                        {order.farmer_phone}
                      </span>
                    </div>
                  </div>

                  {/* Order Line Items */}
                  <div className="space-y-2">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      <ShoppingBag size={12} />
                      <span>{locale === "bn" ? "অর্ডারকৃত বীজ সমূহ" : "Ordered Seeds List"}</span>
                    </span>

                    <div className="space-y-1.5">
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center text-xs font-semibold bg-slate-50/50 px-3 py-2 rounded-xl border border-slate-100"
                        >
                          <span className="text-gray-800 truncate max-w-[200px]">
                            {locale === "bn" ? item.name : item.name_en}
                          </span>
                          <span className="text-gray-500 text-[11px] font-bold">
                            {item.quantity} {locale === "bn" ? "কেজি" : "kg"} x ৳{item.price}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Address info */}
                  <div className="space-y-1 text-xs text-gray-600 font-semibold pt-1">
                    <div className="flex gap-1.5 items-start">
                      <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">
                          {locale === "bn" ? "শিপিং ঠিকানা" : "Shipping Address"}
                        </span>
                        <span className="text-gray-700 leading-normal block">{order.shipping_address}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer totals & payment method */}
                <div className="border-t border-slate-100 pt-3 mt-2 space-y-2 text-xs">
                  <div className="flex justify-between items-center font-bold text-gray-700">
                    <div className="flex items-center gap-1.5">
                      <CreditCard size={13} className="text-gray-400" />
                      <span className="font-semibold text-gray-500">{locale === "bn" ? "পেমেন্ট পদ্ধতি:" : "Payment Method:"}</span>
                      <span className="text-gray-800">
                        {order.payment_method === "cod" 
                          ? (locale === "bn" ? "ক্যাশ অন ডেলিভারি" : "Cash on Delivery") 
                          : (locale === "bn" ? "বিকাশ পেমেন্ট" : "bKash Payment")}
                        {order.bkash_number && ` (${order.bkash_number})`}
                      </span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[9px] text-gray-400 font-semibold uppercase leading-none">
                        {locale === "bn" ? "সর্বমোট বিল" : "Total Bill"}
                      </span>
                      <span className="text-emerald-800 text-sm mt-0.5">৳{order.total_amount}</span>
                    </div>
                  </div>

                  {/* Transaction ID if bKash */}
                  {order.transaction_id && (
                    <div className="bg-pink-50/50 text-[#df146e] border border-pink-100 px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold flex justify-between">
                      <span>bKash TrxID:</span>
                      <span>{order.transaction_id}</span>
                    </div>
                  )}

                  {/* Timestamp row */}
                  <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold">
                    <Calendar size={11} />
                    <span>
                      {locale === "bn" ? "অর্ডারের তারিখ: " : "Order Date: "}
                      {new Date(order.created_at).toLocaleString(locale === "bn" ? "bn-BD" : "en-US")}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-emerald-100/70 flex flex-col items-center justify-center gap-2">
            <AlertCircle className="text-slate-300" size={32} />
            <p className="text-xs text-gray-400 font-bold">
              {locale === "bn" ? "এই ক্যাটাগরিতে কোন বীজের অর্ডার পাওয়া যায়নি।" : "No seed orders found in this category."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
