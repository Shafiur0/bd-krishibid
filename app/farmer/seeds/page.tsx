"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb, SeedProduct } from "@/lib/supabase";
import {
  Search,
  ShoppingCart,
  X,
  Plus,
  Minus,
  Trash2,
  MapPin,
  CreditCard,
  CheckCircle,
  Sprout,
  Loader2
} from "lucide-react";

interface CartItem {
  product: SeedProduct;
  quantity: number;
}

export default function SeedStorePage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  const [seeds, setSeeds] = useState<SeedProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCrop, setSelectedCrop] = useState("all");
  const [loading, setLoading] = useState(true);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Checkout State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "bkash">("cod");

  // bKash Checkout Wizard Steps:
  // "input_phone" -> "input_otp" -> "input_pin" -> "processing" -> "done"
  const [bkashStep, setBkashStep] = useState<"input_phone" | "input_otp" | "input_pin" | "processing" | "done">("input_phone");
  const [bkashPhone, setBkashPhone] = useState("");
  const [bkashOtp, setBkashOtp] = useState("");
  const [bkashPin, setBkashPin] = useState("");

  const [placingOrder, setPlacingOrder] = useState(false);
  const [successOrderRef, setSuccessOrderRef] = useState("");

  useEffect(() => {
    const loadSeeds = async () => {
      try {
        const data = await mockDb.getSeeds();
        setSeeds(data);
      } catch (err) {
        console.error("Failed to load seeds", err);
      } finally {
        setLoading(false);
      }
    };
    loadSeeds();
  }, []);

  if (!user) return null;

  // Filter seeds
  const filteredSeeds = seeds.filter((seed) => {
    const matchesSearch =
      seed.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      seed.name_en.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCrop =
      selectedCrop === "all" ||
      seed.crop_type === selectedCrop ||
      seed.crop_type_en.toLowerCase() === selectedCrop.toLowerCase();
    return matchesSearch && matchesCrop;
  });

  // Unique crop categories for pills
  const cropCategories = [
    { key: "all", bn: "সব ফসল", en: "All Crops" },
    { key: "ধান", bn: "ধান", en: "Rice" },
    { key: "আলু", bn: "আলু", en: "Potato" },
    { key: "গম", bn: "গম", en: "Wheat" },
    { key: "সবজি", bn: "সবজি", en: "Vegetables" }
  ];

  // Cart Operations
  const addToCart = (product: SeedProduct) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (productId: string, amount: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.product.id === productId) {
            const nextQty = item.quantity + amount;
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Cart calculations
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const deliveryCharge = cart.length > 0 ? 50 : 0;
  const totalAmount = subtotal + deliveryCharge;
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Place Order Action
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingAddress.trim()) {
      alert(locale === "bn" ? "অনুগ্রহ করে ডেলিভারি ঠিকানা লিখুন।" : "Please enter shipping address.");
      return;
    }

    if (paymentMethod === "bkash") {
      setBkashStep("input_phone");
      return; // Open bKash interactive portal
    }

    // Cash on Delivery direct checkout
    setPlacingOrder(true);
    try {
      const orderItems = cart.map((item) => ({
        seed_id: item.product.id,
        name: item.product.name,
        name_en: item.product.name_en,
        quantity: item.quantity,
        price: item.product.price,
      }));

      const newOrder = await mockDb.createSeedOrder({
        farmer_id: user.id,
        farmer_name: user.name,
        farmer_phone: user.phone,
        items: orderItems,
        total_amount: totalAmount,
        shipping_address: shippingAddress,
        payment_method: "cod",
      });

      setSuccessOrderRef(newOrder.id);
      setCart([]);
      setIsCartOpen(false);
    } catch (err) {
      console.error(err);
      alert(t("common.error"));
    } finally {
      setPlacingOrder(false);
    }
  };

  // bKash Portal Finish Action
  const handleBkashSubmit = async () => {
    if (bkashStep === "input_phone") {
      if (bkashPhone.length < 11) {
        alert(locale === "bn" ? "সঠিক ১১ ডিজিটের মোবাইল নম্বর লিখুন।" : "Please enter a valid 11-digit phone number.");
        return;
      }
      setBkashStep("input_otp");
    } else if (bkashStep === "input_otp") {
      if (bkashOtp.length < 4) {
        alert(locale === "bn" ? "সঠিক ওটিপি কোড লিখুন।" : "Please enter correct OTP.");
        return;
      }
      setBkashStep("input_pin");
    } else if (bkashStep === "input_pin") {
      if (bkashPin.length < 4) {
        alert(locale === "bn" ? "পিন নম্বর লিখুন।" : "Please enter correct PIN.");
        return;
      }

      setBkashStep("processing");

      // Simulate network request
      setTimeout(async () => {
        try {
          const orderItems = cart.map((item) => ({
            seed_id: item.product.id,
            name: item.product.name,
            name_en: item.product.name_en,
            quantity: item.quantity,
            price: item.product.price,
          }));

          const newOrder = await mockDb.createSeedOrder({
            farmer_id: user.id,
            farmer_name: user.name,
            farmer_phone: user.phone,
            items: orderItems,
            total_amount: totalAmount,
            shipping_address: shippingAddress,
            payment_method: "bkash",
            bkash_number: bkashPhone,
            transaction_id: "BKSH" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          });

          setSuccessOrderRef(newOrder.id);
          setBkashStep("done");
          setCart([]);
          setIsCartOpen(false);
        } catch (err) {
          console.error(err);
          alert(t("common.error"));
          setBkashStep("input_phone");
        }
      }, 1500);
    }
  };

  const closeSuccessScreen = () => {
    setSuccessOrderRef("");
    setIsCheckoutOpen(false);
    setShippingAddress("");
    setBkashPhone("");
    setBkashOtp("");
    setBkashPin("");
    setBkashStep("input_phone");
  };

  return (
    <div className="font-bangla pb-24">
      <PageHeader
        title={t("seeds.title")}
        subtitle={t("seeds.subtitle")}
        emoji="🌱"
        fallbackUrl="/farmer"
      />

      <div className="p-4 space-y-5">
        {/* Search & Categories Bar */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-white p-4 rounded-3xl card-shadow border border-emerald-50/50">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder={t("seeds.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-emerald-500 font-medium"
            />
          </div>

          {/* Filters */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar scroll-smooth">
            {cropCategories.map((cat) => {
              const active = selectedCrop === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCrop(cat.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10 scale-[1.02]"
                      : "bg-slate-50 hover:bg-slate-100 text-gray-500 border border-slate-100"
                  }`}
                >
                  {locale === "bn" ? cat.bn : cat.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Seeds Catalog Grid */}
        {loading ? (
          <div className="text-center py-20 flex flex-col items-center justify-center gap-2">
            <Loader2 className="animate-spin text-emerald-600" size={28} />
            <span className="text-xs text-gray-400 font-bold">{t("common.loading")}</span>
          </div>
        ) : filteredSeeds.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSeeds.map((seed) => (
              <div
                key={seed.id}
                className="bg-white rounded-3xl overflow-hidden card-shadow border border-emerald-50/60 hover-scale flex flex-col h-full"
              >
                <div className="relative h-44 w-full bg-slate-100 overflow-hidden shrink-0">
                  <img
                    src={seed.image_url}
                    alt={seed.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                    🌱 {locale === "bn" ? seed.crop_type : seed.crop_type_en}
                  </span>
                  <span
                    className={`absolute top-3 right-3 text-[9px] font-bold px-2.5 py-0.5 rounded-full border ${
                      seed.availability === "in_stock"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {seed.availability === "in_stock" ? t("seeds.inStock") : t("seeds.outOfStock")}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-gray-800 leading-tight">
                      {locale === "bn" ? seed.name : seed.name_en}
                    </h3>
                    <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                      {locale === "bn" ? seed.description : seed.description_en}
                    </p>

                    {/* Quality Badges */}
                    <div className="flex gap-2 pt-1">
                      <div className="bg-slate-50 border border-slate-100 rounded-xl px-2.5 py-1 text-[10px] text-gray-600 font-bold flex items-center gap-1">
                        <Sprout size={11} className="text-emerald-600" />
                        <span>
                          {t("seeds.germination")}: {seed.germination_rate}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 rounded-xl px-2.5 py-1 text-[10px] text-gray-600 font-bold flex items-center gap-1">
                        <CheckCircle size={11} className="text-blue-500" />
                        <span>
                          {t("seeds.purity")}: {seed.purity}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-400 font-bold uppercase">
                        {t("seeds.price")}
                      </span>
                      <span className="text-md font-bold text-emerald-800">
                        ৳{seed.price} <span className="text-[10px] font-normal text-gray-500">/{t("seeds.perKg")}</span>
                      </span>
                    </div>

                    <button
                      onClick={() => addToCart(seed)}
                      disabled={seed.availability !== "in_stock"}
                      className="tap bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white rounded-xl text-xs font-bold px-3 py-2 flex items-center gap-1.5"
                    >
                      <ShoppingCart size={13} />
                      <span>{t("seeds.addToCart")}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-emerald-100/70 flex flex-col items-center justify-center gap-2">
            <span className="text-4xl">🌾</span>
            <p className="text-xs text-gray-400 font-bold">
              {locale === "bn" ? "কোন বীজ পাওয়া যায়নি।" : "No seed items found matching search criteria."}
            </p>
          </div>
        )}
      </div>

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <button
          onClick={() => setIsCartOpen(true)}
          className="fixed bottom-20 right-4 z-40 bg-emerald-600 text-white p-3.5 rounded-full shadow-lg hover:bg-emerald-700 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <div className="relative">
            <ShoppingCart size={22} />
            <span className="absolute -top-2.5 -right-2 bg-rose-500 text-white text-[9px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
              {totalItemsCount}
            </span>
          </div>
        </button>
      )}

      {/* Sliding Cart Drawer Backdrop */}
      {isCartOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-50 transition-opacity"
          onClick={() => setIsCartOpen(false)}
        />
      )}

      {/* Cart Drawer Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col transition-transform duration-300 ${
          isCartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex justify-between items-center px-4 py-3.5 border-b border-slate-100 shrink-0">
          <h2 className="text-md font-bold text-gray-800 flex items-center gap-2">
            <ShoppingCart className="text-emerald-600" size={18} />
            <span>{t("seeds.cart")} ({totalItemsCount})</span>
          </h2>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-xl"
          >
            <X size={20} />
          </button>
        </div>

        {/* Cart Items Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-2 text-gray-400">
              <span className="text-4xl">🛒</span>
              <p className="text-xs font-bold">{t("seeds.cartEmpty")}</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product.id}
                className="bg-slate-50 border border-slate-100 rounded-2xl p-3 flex gap-3 items-center"
              >
                <img
                  src={item.product.image_url}
                  alt={item.product.name}
                  className="h-14 w-14 object-cover rounded-xl border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-gray-800 truncate leading-tight">
                    {locale === "bn" ? item.product.name : item.product.name_en}
                  </h4>
                  <span className="text-[10px] text-emerald-800 font-bold block mt-1">
                    ৳{item.product.price} / {t("seeds.kg")}
                  </span>
                  <div className="flex items-center justify-between mt-2">
                    {/* Quantity Selector */}
                    <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-0.5">
                      <button
                        onClick={() => updateQuantity(item.product.id, -1)}
                        className="p-1 text-gray-500 hover:text-emerald-700"
                      >
                        <Minus size={10} />
                      </button>
                      <span className="text-[11px] font-bold text-gray-800 px-1 font-mono">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.product.id, 1)}
                        className="p-1 text-gray-500 hover:text-emerald-700"
                      >
                        <Plus size={10} />
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-rose-500 hover:text-rose-600 p-1"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Bottom Summary */}
        {cart.length > 0 && (
          <div className="border-t border-slate-100 p-4 bg-slate-50 shrink-0 space-y-4 font-semibold text-gray-700">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>{t("seeds.subtotal")}</span>
                <span>৳{subtotal}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>{t("seeds.deliveryCharge")}</span>
                <span>৳{deliveryCharge}</span>
              </div>
              <div className="flex justify-between text-emerald-800 font-bold border-t border-slate-200 pt-2 text-sm">
                <span>{t("seeds.total")}</span>
                <span>৳{totalAmount}</span>
              </div>
            </div>

            <button
              onClick={() => {
                setIsCartOpen(false);
                setIsCheckoutOpen(true);
              }}
              className="tap w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold py-3 text-center block shadow-lg shadow-emerald-600/10"
            >
              👉 {t("seeds.checkout")}
            </button>
          </div>
        )}
      </div>

      {/* Checkout Wizard Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                <MapPin className="text-emerald-600" size={16} />
                <span>{t("seeds.checkout")}</span>
              </h3>
              <button
                onClick={() => isCheckoutOpen && !placingOrder && bkashStep !== "processing" ? setIsCheckoutOpen(false) : null}
                disabled={placingOrder || bkashStep === "processing"}
                className="p-1.5 hover:bg-slate-100 rounded-xl text-gray-400 hover:text-gray-600 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            {successOrderRef ? (
              /* Success screen */
              <div className="p-6 text-center space-y-4 flex flex-col items-center">
                <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
                  <CheckCircle size={38} className="animate-scale-up" />
                </div>
                <h4 className="text-md font-bold text-gray-800 mt-1">{t("seeds.orderSuccess")}</h4>
                <p className="text-xs text-gray-500 max-w-xs leading-normal">
                  {t("seeds.orderSuccessText")}
                </p>
                <div className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-2 font-mono text-xs font-bold text-emerald-700">
                  {t("seeds.orderRef")} {successOrderRef}
                </div>
                <button
                  onClick={closeSuccessScreen}
                  className="tap w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold py-2.5"
                >
                  {t("seeds.close")}
                </button>
              </div>
            ) : bkashStep !== "input_phone" && paymentMethod === "bkash" && bkashStep !== "done" ? (
              /* Simulated bKash Wallet Modal */
              <div className="flex flex-col bg-[#df146e] text-white overflow-hidden p-6 flex-1 justify-center space-y-5">
                <div className="flex justify-between items-center border-b border-white/20 pb-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl">💳</span>
                    <span className="text-xs font-bold font-sans uppercase tracking-wider">{t("seeds.bkashHeader")}</span>
                  </div>
                  <span className="text-xs font-bold font-mono bg-black/20 px-2.5 py-1 rounded">৳{totalAmount}</span>
                </div>

                {bkashStep === "input_otp" && (
                  <div className="space-y-4">
                    <p className="text-xs text-pink-100 font-medium">
                      {locale === "bn"
                        ? "আপনার বিকাশ নম্বরে পাঠানো ওটিপি (OTP) লিখুন। টেস্ট পেমেন্টের জন্য '১২৩৪' লিখুন।"
                        : "Enter the OTP sent to your phone. Use '1234' for sandbox testing."}
                    </p>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-pink-200 uppercase tracking-wider block">
                        {t("seeds.bkashOtp")}
                      </label>
                      <input
                        type="text"
                        placeholder={t("seeds.bkashOtpPlaceholder")}
                        value={bkashOtp}
                        maxLength={4}
                        onChange={(e) => setBkashOtp(e.target.value.replace(/\D/g, ""))}
                        className="w-full bg-white text-gray-800 rounded-xl px-4 py-3 text-xs text-center font-bold tracking-[0.4em] font-mono focus:outline-none focus:ring-2 focus:ring-pink-300"
                      />
                    </div>
                  </div>
                )}

                {bkashStep === "input_pin" && (
                  <div className="space-y-4">
                    <p className="text-xs text-pink-100 font-medium">
                      {locale === "bn"
                        ? "আপনার ৫-সংখ্যার বিকাশ পিন কোডটি দিন।"
                        : "Enter your 5-digit bKash PIN to authorize."}
                    </p>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-pink-200 uppercase tracking-wider block">
                        {t("seeds.bkashPin")}
                      </label>
                      <input
                        type="password"
                        placeholder={t("seeds.bkashPinPlaceholder")}
                        value={bkashPin}
                        maxLength={5}
                        onChange={(e) => setBkashPin(e.target.value.replace(/\D/g, ""))}
                        className="w-full bg-white text-gray-800 rounded-xl px-4 py-3 text-xs text-center font-bold tracking-[0.4em] font-mono focus:outline-none focus:ring-2 focus:ring-pink-300"
                      />
                    </div>
                  </div>
                )}

                {bkashStep === "processing" && (
                  <div className="text-center py-8 space-y-3">
                    <Loader2 className="animate-spin text-white mx-auto" size={32} />
                    <p className="text-xs font-semibold text-pink-100 animate-pulse">{t("seeds.paymentVerifying")}</p>
                  </div>
                )}

                {bkashStep !== "processing" && (
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setBkashStep("input_phone")}
                      className="tap flex-1 bg-black/15 hover:bg-black/25 text-white rounded-xl text-xs font-bold py-2.5 border border-white/10"
                    >
                      {t("seeds.bkashCancel")}
                    </button>
                    <button
                      onClick={handleBkashSubmit}
                      className="tap flex-1 bg-white hover:bg-pink-50 text-[#df146e] rounded-xl text-xs font-bold py-2.5 shadow-md shadow-black/10"
                    >
                      {bkashStep === "input_otp" ? t("login.verifyOtp") : t("seeds.checkout")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Regular Delivery & Checkout Wizard Form */
              <form onSubmit={handlePlaceOrder} className="p-5 space-y-4 overflow-y-auto flex-1">
                {/* Shipping address field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    {t("seeds.shippingAddress")}
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder={t("seeds.addressPlaceholder")}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Payment Option Selector */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    {t("seeds.paymentMethod")}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {/* COD Option */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("cod")}
                      className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                        paymentMethod === "cod"
                          ? "bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-500"
                          : "border-slate-200 text-gray-500 hover:bg-slate-50"
                      }`}
                    >
                      <span className="text-xl">🚚</span>
                      <span>{t("seeds.cod")}</span>
                    </button>

                    {/* bKash Option */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("bkash")}
                      className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                        paymentMethod === "bkash"
                          ? "bg-pink-50 border-pink-500 text-[#df146e] ring-1 ring-pink-500"
                          : "border-slate-200 text-gray-500 hover:bg-slate-50"
                      }`}
                    >
                      <span className="text-xl">💸</span>
                      <span>{t("seeds.bkash")}</span>
                    </button>
                  </div>
                </div>

                {/* Conditional bKash Number Input inside layout */}
                {paymentMethod === "bkash" && (
                  <div className="space-y-1.5 bg-pink-50/50 border border-pink-100 rounded-2xl p-4 space-y-3">
                    <span className="text-[10px] font-bold text-[#df146e] uppercase tracking-wider flex items-center gap-1">
                      <CreditCard size={12} />
                      <span>{locale === "bn" ? "বিকাশ পেমেন্ট প্রসেস" : "bKash checkout Details"}</span>
                    </span>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">
                        {t("seeds.bkashPhone")}
                      </label>
                      <input
                        type="text"
                        placeholder={t("seeds.bkashPhonePlaceholder")}
                        value={bkashPhone}
                        maxLength={11}
                        onChange={(e) => setBkashPhone(e.target.value.replace(/\D/g, ""))}
                        className="w-full bg-white border border-pink-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-800 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Subtotal row */}
                <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 border border-slate-100 text-xs">
                  <div className="flex justify-between text-gray-500 font-semibold">
                    <span>{locale === "bn" ? "অর্ডারকৃত বীজ পরিমাণ:" : "Total Seed Items:"}</span>
                    <span className="font-bold text-gray-700">{totalItemsCount} {t("seeds.kg")}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-bold border-t border-slate-200/50 pt-2 text-sm">
                    <span>{t("seeds.total")}</span>
                    <span>৳{totalAmount}</span>
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={placingOrder}
                  className="tap w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold py-3 text-center flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/10 disabled:opacity-50"
                >
                  {placingOrder ? (
                    <>
                      <Loader2 className="animate-spin" size={13} />
                      <span>{t("common.loading")}</span>
                    </>
                  ) : paymentMethod === "bkash" ? (
                    <span>{locale === "bn" ? "বিকাশ দিয়ে পে করুন" : "Pay with bKash"}</span>
                  ) : (
                    <span>{t("seeds.placeOrder")}</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
