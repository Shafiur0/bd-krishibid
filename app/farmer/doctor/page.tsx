"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Volume2, VolumeX, ShoppingCart, Send, Calendar, AlertTriangle, ShieldCheck, MessageSquare, CheckCircle, X } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import VoiceButton, { speak, SPEECH_STATE_EVENT } from "@/components/VoiceButton";
import Markdown, { InlineMarkdown } from "@/components/Markdown";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import { mockDb } from "@/lib/supabase";
import { recommendFor } from "@/lib/products";

function fileToBase64(file: File, maxWidth = 1024, maxHeight = 1024, quality = 0.7): Promise<{ base64: string; mediaType: string }> {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        const base64 = res.split(",")[1];
        resolve({ base64, mediaType: file.type });
      };
      reader.onerror = () => resolve({ base64: "", mediaType: file.type });
      reader.readAsDataURL(file);
      return;
    }

    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        // Fallback if canvas context creation fails
        const reader = new FileReader();
        reader.onload = () => {
          const res = reader.result as string;
          const base64 = res.split(",")[1];
          resolve({ base64, mediaType: file.type });
        };
        reader.readAsDataURL(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const base64 = dataUrl.split(",")[1];
      resolve({ base64, mediaType: "image/jpeg" });
    };

    img.onerror = () => {
      // Fallback if image load fails
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        const base64 = res.split(",")[1];
        resolve({ base64, mediaType: file.type });
      };
      reader.readAsDataURL(file);
    };
  });
}

const sevColor = {
  healthy: "bg-emerald-100 text-emerald-800 border-emerald-200",
  mild: "bg-amber-100 text-amber-800 border-amber-200",
  moderate: "bg-orange-100 text-orange-800 border-orange-200",
  severe: "bg-rose-100 text-rose-800 border-rose-200",
};

const sevLabels = {
  bn: { healthy: "সুস্থ", mild: "মৃদু", moderate: "মাঝারি", severe: "তীব্র" },
  en: { healthy: "Healthy", mild: "Mild", moderate: "Moderate", severe: "Severe" },
};

export default function CropDoctorPage() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const label = (bn: string, en: string) => (locale === "bn" ? bn : en);
  const router = useRouter();

  const [preview, setPreview] = useState<string | null>(null);
  const [image, setImage] = useState<{ base64: string; mediaType: string } | null>(null);
  const [symptoms, setSymptoms] = useState("");
  const [voiceNote, setVoiceNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [cropType, setCropType] = useState("আলু");
  const [customCropName, setCustomCropName] = useState("");

  // Payment & Expert review states
  const [showQrModal, setShowQrModal] = useState(false);
  const [availableOfficers, setAvailableOfficers] = useState<any[]>([]);
  const [selectedOfficerId, setSelectedOfficerId] = useState("");
  const [bookingOfficer, setBookingOfficer] = useState(false);
  const [officerSuccessMsg, setOfficerSuccessMsg] = useState("");

  // Real-time comparison states
  const [comparisonText, setComparisonText] = useState("");
  const [comparisonColor, setComparisonColor] = useState("");
  const [comparisonIcon, setComparisonIcon] = useState("");
  const [prevSeverityText, setPrevSeverityText] = useState("");

  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string; timestamp: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [speakingText, setSpeakingText] = useState("");

  useEffect(() => {
    const handleSpeech = (e: any) => {
      setSpeakingText(e.detail.text || "");
    };
    if (typeof window !== "undefined") {
      setSpeakingText((window as any).__currentlySpeakingText || "");
    }
    window.addEventListener(SPEECH_STATE_EVENT, handleSpeech);
    return () => window.removeEventListener(SPEECH_STATE_EVENT, handleSpeech);
  }, []);

  useEffect(() => {
    if (result) {
      setChatMessages([
        {
          role: "assistant",
          content: locale === "bn"
            ? `আসসালামু আলাইকুম! আপনার '${result.disease_name}' সনাক্ত হয়েছে। এই রোগ, ওষুধ বা প্রয়োগ পদ্ধতি সম্পর্কে যেকোনো প্রশ্ন সরাসরি জিজ্ঞেস করুন!`
            : `Assalamu Alaikum! Your crop has been diagnosed with '${result.disease_name}'. Feel free to ask me any questions about the treatment, dosage, or prevention steps.`,
          timestamp: new Date().toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", { hour: "2-digit", minute: "2-digit" }),
        }
      ]);
      setChatInput("");
      setChatError("");
    } else {
      setChatMessages([]);
    }
  }, [result, locale]);

  useEffect(() => {
    const fetchOfficers = async () => {
      try {
        const res = await fetch("/api/officers");
        const data = await res.json();
        if (res.ok && data.length > 0) {
          setAvailableOfficers(data);
          setSelectedOfficerId(data[0].user_id);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchOfficers();
  }, []);

  async function handleSendToOfficer() {
    if (!user || !result || !selectedOfficerId) return;
    setBookingOfficer(true);
    setOfficerSuccessMsg("");
    setErrorMsg("");
    
    try {
      const selectedOfficer = availableOfficers.find(o => o.user_id === selectedOfficerId);
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmerId: user.id,
          officerId: selectedOfficerId,
          slotTime: locale === "bn" ? "তাৎক্ষণিক রোগ পর্যালোচনা" : "Instant Diagnosis Review",
          fee: 20,
          cropImage: result.imageUrl,
          diseaseName: result.disease_name,
          symptoms: symptoms.trim() || (locale === "bn" ? "কোন লক্ষণ বর্ণিত নেই" : "No symptoms described"),
          severity: result.severity,
          treatment: result.treatment,
          aiMedicineName: result.medicine_name,
          aiMedicineDosage: result.medicine_dosage,
          fertilizerNeeded: result.fertilizer_needed,
          confidenceScore: result.confidence,
        }),
      });
      
      const data = await res.json();
      setBookingOfficer(false);
      
      if (res.ok && data.success) {
        setOfficerSuccessMsg(
          locale === "bn" 
            ? `সফলভাবে পাঠানো হয়েছে! কৃষি কর্মকর্তা ${selectedOfficer?.name || "কর্মকর্তা"} দ্রুত এটি পর্যালোচনা করে প্রেসক্রিপশন প্রদান করবেন।` 
            : `Sent successfully! Officer ${selectedOfficer?.name || "Officer"} will review and prescribe soon.`
        );
        setShowQrModal(false);
      } else {
        setErrorMsg(data.error || t("common.error"));
      }
    } catch {
      setBookingOfficer(false);
      setErrorMsg(t("common.error"));
    }
  }

  async function handleSendChatMessage(textToSend?: string) {
    const text = (textToSend || chatInput).trim();
    if (!text || !result) return;

    setChatError("");
    const userMsg = {
      role: "user" as const,
      content: text,
      timestamp: new Date().toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    setChatInput("");
    setChatLoading(true);

    const systemPrompt = locale === "en"
      ? `
You are AgriGPT — an experienced agriculture expert for Bangladesh. You are speaking directly with the user as part of a crop diagnosis page.

Previous diagnosis details:
- Crop disease: ${result.disease_name}
- Severity: ${result.severity}
- Disease type/key: ${result.key}
- AI treatment advice: ${result.treatment}
- Suggested medicine: ${result.medicine_name} (${result.medicine_dosage})
- Fertilizer needed: ${result.fertilizer_needed || "None"}
- Symptoms described by user: ${symptoms || "Not specified"}

Your responsibilities:
- Answer the user's questions about this diagnosed disease, medicine, application method, or irrigation/prevention with specific solutions.
- Always answer in simple, clear English that farmers can easily understand.
- Keep answers concise and practical.
`
      : `
আপনি AgriGPT — বাংলাদেশের একজন অভিজ্ঞ কৃষি বিশেষজ্ঞ। আপনি রোগ নির্ণয় পৃষ্ঠার অংশ হিসাবে ব্যবহারকারীর সাথে সরাসরি কথা বলছেন।

পূর্ববর্তী রোগ নির্ণয়ের বিবরণ:
- ফসলের রোগ: ${result.disease_name}
- তীব্রতা: ${result.severity}
- রোগের ধরণ/কী: ${result.key}
- এআই চিকিৎসা পরামর্শ: ${result.treatment}
- প্রস্তাবিত ওষুধ: ${result.medicine_name} (${result.medicine_dosage})
- প্রয়োজনীয় সার: ${result.fertilizer_needed || "নেই"}
- ব্যবহারকারীর বর্ণিত লক্ষণ: ${symptoms || "উল্লেখ নেই"}

আপনার দায়িত্ব:
- ব্যবহারকারী এই নির্ণয়কৃত রোগ, ওষুধ, প্রয়োগ পদ্ধতি বা সেচ/প্রতিরোধ নিয়ে যে প্রশ্ন করবেন, তার নির্দিষ্ট সমাধান দিন।
- সবসময় সহজ বাংলায় কথা বলুন। গ্রামের কৃষকরা সহজে বুঝতে পারে এমন ভাষা ব্যবহার করুন।
- উত্তর সংক্ষিপ্ত এবং বাস্তবসম্মত রাখুন।
`;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
          systemPrompt,
          locale,
        }),
      });

      const data = await res.json();

      if (res.ok && data.reply) {
        const assistantMsg = {
          role: "assistant" as const,
          content: data.reply,
          timestamp: new Date().toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", { hour: "2-digit", minute: "2-digit" }),
        };
        setChatMessages([...updatedMessages, assistantMsg]);
      } else {
        setChatError(data.error || t("common.error"));
      }
    } catch {
      setChatError(t("common.error"));
    } finally {
      setChatLoading(false);
    }
  }

  async function triggerAutoDiagnose(imgBase64: string, imgMediaType: string) {
    if (!user) return;
    setErrorMsg("");
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imgBase64,
          mediaType: imgMediaType,
          symptoms: symptoms.trim(),
          farmerId: user.id,
          locale,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setResult(data);
        let cropNameFinal = cropType;

        // --- Use crop_name returned directly by the AI (most reliable) ---
        const validCrops = ["ধান", "আলু", "গম", "বেগুন", "টমেটো", "অন্যান্য"];
        if (data.crop_name && validCrops.includes(data.crop_name)) {
          cropNameFinal = data.crop_name;
          setCropType(data.crop_name);
        } else {
          // Fallback: keyword matching on disease name
          const lowercaseDisease = data.disease_name ? data.disease_name.toLowerCase() : "";
          if (lowercaseDisease.includes("ধান") || lowercaseDisease.includes("rice") || lowercaseDisease.includes("blast")) {
            cropNameFinal = "ধান";
            setCropType("ধান");
          } else if (lowercaseDisease.includes("আলু") || lowercaseDisease.includes("potato")) {
            cropNameFinal = "আলু";
            setCropType("আলু");
          } else if (lowercaseDisease.includes("গম") || lowercaseDisease.includes("wheat")) {
            cropNameFinal = "গম";
            setCropType("গম");
          } else if (lowercaseDisease.includes("বেগুন") || lowercaseDisease.includes("eggplant")) {
            cropNameFinal = "বেগুন";
            setCropType("বেগুন");
          } else if (lowercaseDisease.includes("টমেটো") || lowercaseDisease.includes("tomato")) {
            cropNameFinal = "টমেটো";
            setCropType("টমেটো");
          } else if (cropType === "অন্যান্য") {
            cropNameFinal = customCropName.trim() || (locale === "bn" ? "অন্যান্য" : "Other");
          }
        }
        
        // Retrieve previous diagnoses to run real-time health comparison
        const historyDiags = await mockDb.getDiagnosesByFarmer(user.id);
        const cropHistory = historyDiags.filter((d) => (d.crop_name || (locale === "bn" ? "আলু" : "Potato")) === cropNameFinal);
        
        if (cropHistory.length > 0) {
          const prevDiag = cropHistory[0]; // index 0 is the most recent previous diagnosis
          const currentVal = data.severity === "healthy" ? 0 : data.severity === "mild" ? 1 : data.severity === "moderate" ? 2 : 3;
          const prevVal = prevDiag.severity === "healthy" ? 0 : prevDiag.severity === "mild" ? 1 : prevDiag.severity === "moderate" ? 2 : 3;
          
          const prevLabels = { healthy: "সুস্থ", mild: "মৃদু", moderate: "মাঝারি", severe: "তীব্র" };
          setPrevSeverityText(locale === "bn" ? `পূর্ববর্তী অবস্থা: ${prevLabels[prevDiag.severity as "healthy" | "mild" | "moderate" | "severe"]}` : `Previous state: ${prevDiag.severity}`);
          
          if (currentVal < prevVal) {
            setComparisonText(locale === "bn" ? "ফসলের স্বাস্থ্যের উন্নতি হচ্ছে! (ভালো)" : "Crop Health Improving! (Good)");
            setComparisonColor("bg-emerald-50 text-emerald-800 border-emerald-200");
            setComparisonIcon("📈");
          } else if (currentVal > prevVal) {
            setComparisonText(locale === "bn" ? "ফসলের স্বাস্থ্যের অবনতি হচ্ছে! (খারাপ)" : "Crop Health Worsening! (Bad)");
            setComparisonColor("bg-rose-50 text-rose-800 border-rose-200");
            setComparisonIcon("📉");
          } else {
            setComparisonText(locale === "bn" ? "ফসলের অবস্থা স্থিতিশীল।" : "Crop Health Stable.");
            setComparisonColor("bg-amber-50 text-amber-800 border-amber-200");
            setComparisonIcon("➡️");
          }
        } else {
          setPrevSeverityText("");
          setComparisonText(locale === "bn" ? "ফসলের প্রথম রোগ নির্ণয় রেকর্ড।" : "First record for this crop.");
          setComparisonColor("bg-blue-50 text-blue-800 border-blue-200");
          setComparisonIcon("🔍");
        }

        // Save to Supabase diagnoses table
        await mockDb.createDiagnosis({
          farmer_id: user.id,
          image_url: data.imageUrl,
          disease_name: data.disease_name,
          severity: data.severity as any,
          treatment_text: data.treatment,
          medicine_name: data.medicine_name,
          medicine_url: recommendFor(data.key)?.[0]?.buyUrl || "https://www.daraz.com.bd",
          confidence_score: data.confidence,
          crop_name: cropNameFinal,
        });
      } else {
        setErrorMsg(data.error || t("common.error"));
      }
    } catch {
      setErrorMsg(t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setResult(null);
    setPreview(URL.createObjectURL(file));
    try {
      const { base64, mediaType } = await fileToBase64(file);
      setImage({ base64, mediaType });
      // Automatically diagnose
      await triggerAutoDiagnose(base64, mediaType);
    } catch {
      setErrorMsg(locale === "bn" ? "ছবি লোড করতে সমস্যা হয়েছে।" : "Failed to load image.");
    }
  }

  async function diagnose() {
    if (!image) {
      setErrorMsg(locale === "bn" ? "অনুগ্রহ করে ফসলের একটি ছবি যুক্ত করুন।" : "Please upload a crop image.");
      return;
    }
    await triggerAutoDiagnose(image.base64, image.mediaType);
  }

  async function runTestUpload() {
    setErrorMsg("");
    setResult(null);
    try {
      const res = await fetch("/api/test-image-base64");
      const data = await res.json();
      if (data.base64) {
        setImage({ base64: data.base64, mediaType: "image/jpeg" });
        setPreview(`data:image/jpeg;base64,${data.base64}`);
        // Automatically diagnose
        await triggerAutoDiagnose(data.base64, "image/jpeg");
      } else {
        setErrorMsg("Test image not loaded: " + (data.error || "Unknown error"));
      }
    } catch (e: any) {
      setErrorMsg("Failed to fetch test image: " + e.message);
    }
  }

  const products = result ? recommendFor(result.key) : [];

  return (
    <div className="font-bangla">
      <PageHeader
        title={t("doctor.title")}
        subtitle={t("doctor.subtitle")}
        emoji="🩺"
        fallbackUrl="/farmer"
      />

      <div className="p-4 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Diagnostics Input */}
          <div className="space-y-5">
            {/* Upload Card with Camera + Gallery Options */}
            <div className="flex flex-col gap-3.5 rounded-3xl border-2 border-dashed border-emerald-300 bg-white p-6 text-center card-shadow">
              <div className="flex justify-center text-emerald-600">
                <Camera size={40} className="animate-pulse" />
              </div>
              <div>
                <span className="font-bold text-sm block text-gray-800">{t("doctor.uploadArea")}</span>
                <span className="text-[11px] text-gray-400 mt-1 block">
                  {locale === "bn" ? "রোগ নির্ণয়ের জন্য ছবি নির্বাচন করুন" : "Choose an option to upload crop leaf photo"}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-3.5 mt-1">
                {/* Camera Button */}
                <label className="tap flex flex-col items-center justify-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-100/70 p-4 text-center cursor-pointer hover:bg-emerald-100/50 transition-all duration-200 active:scale-95">
                  <span className="text-2xl">📸</span>
                  <span className="text-[13px] font-bold text-emerald-800">
                    {locale === "bn" ? "ক্যামেরা (Camera)" : "Camera"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={onPick}
                    className="hidden"
                  />
                </label>

                {/* Gallery Button */}
                <label className="tap flex flex-col items-center justify-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-100/70 p-4 text-center cursor-pointer hover:bg-emerald-100/50 transition-all duration-200 active:scale-95">
                  <span className="text-2xl">🖼️</span>
                  <span className="text-[13px] font-bold text-emerald-800">
                    {locale === "bn" ? "গ্যালারি (Gallery)" : "Gallery"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onPick}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button
              id="mock-upload-btn"
              onClick={runTestUpload}
              className="bg-emerald-100 text-emerald-800 text-[11px] font-bold py-2 px-4 rounded-2xl hover:bg-emerald-200 transition-all self-center shadow-sm border border-emerald-200 w-full"
            >
              🧪 {label("টেস্ট ইমেজ লোড করুন", "Load Test Image")}
            </button>

            {preview && (
              <div className="relative rounded-3xl overflow-hidden shadow-md border border-emerald-100">
                <img
                  src={preview}
                  alt={label("আপলোড করা ছবি", "Uploaded crop image")}
                  className="h-52 w-full object-cover"
                />
              </div>
            )}

            {/* Crop Selection */}
            <div className="space-y-2.5 rounded-3xl bg-white p-4 card-shadow border border-emerald-50/50">
              <label className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                {locale === "bn" ? "ফসলের ধরন বা ক্ষেত নির্বাচন করুন" : "Select Crop Type / Field"}
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none bg-white focus:border-emerald-500 transition-colors"
                >
                  <option value="আলু">{locale === "bn" ? "আলু (Potato)" : "Potato"}</option>
                  <option value="ধান">{locale === "bn" ? "ধান (Rice)" : "Rice"}</option>
                  <option value="গম">{locale === "bn" ? "গম (Wheat)" : "Wheat"}</option>
                  <option value="বেগুন">{locale === "bn" ? "বেগুন (Eggplant)" : "Eggplant"}</option>
                  <option value="টমেটো">{locale === "bn" ? "টমেটো (Tomato)" : "Tomato"}</option>
                  <option value="অন্যান্য">{locale === "bn" ? "অন্যান্য (Custom)" : "Custom"}</option>
                </select>
                {cropType === "অন্যান্য" && (
                  <input
                    type="text"
                    value={customCropName}
                    onChange={(e) => setCustomCropName(e.target.value)}
                    placeholder={locale === "bn" ? "ক্ষেত বা ফসলের নাম লিখুন" : "Enter field/crop name"}
                    className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-emerald-500 transition-colors"
                  />
                )}
              </div>
            </div>

            {/* Symptoms / Voice helper */}
            <div className="space-y-2.5 rounded-3xl bg-white p-4 card-shadow border border-emerald-50/50">
              <label className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                {t("doctor.symptomsLabel")}
              </label>
              <div className="flex items-start gap-2.5">
                <VoiceButton
                  onResult={(t) => {
                    setVoiceNote("");
                    setSymptoms((s) => (s ? `${s} ${t}` : t));
                  }}
                  onError={(msg) => msg && setVoiceNote(msg)}
                />
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  rows={2}
                  placeholder={locale === "bn" ? "যেমন: পাতার গোড়ায় হলুদ দাগ..." : "e.g., Yellow spots at leaf base..."}
                  className="flex-1 resize-none rounded-2xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              {voiceNote && (
                <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
                  🎤 {voiceNote}
                </p>
              )}
            </div>

            {errorMsg && (
              <div className="bg-rose-50 text-rose-700 px-4 py-2.5 rounded-2xl text-xs font-semibold border border-rose-100">
                ⚠️ {errorMsg}
              </div>
            )}

            <button
              onClick={diagnose}
              disabled={loading}
              className="tap flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
            >
              <Send size={16} />
              <span>{t("doctor.diagnoseBtn")}</span>
            </button>

            {loading && (
              <div className="flex items-center justify-center gap-2 rounded-3xl bg-white p-6 text-emerald-700 card-shadow border border-emerald-50">
                <Loader2 className="animate-spin text-emerald-600" />
                <span className="text-sm font-semibold">{t("doctor.analyzing")}</span>
              </div>
            )}
          </div>

          {/* Right Column: Results & Chat */}
          <div className="space-y-5">
            {/* Diagnosis Results Card */}
            {result && (
              <div className="space-y-4 rounded-3xl bg-white p-5 card-shadow border border-emerald-50">
                <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <h2 className="text-md font-bold text-gray-800 leading-tight">
                      {result.disease_name}
                    </h2>
                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-0.5 text-[10px] font-bold border ${
                        sevColor[result.severity as "mild" | "moderate" | "severe"] || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {t("doctor.severity")}: {sevLabels[locale === "en" ? "en" : "bn"][result.severity as "healthy" | "mild" | "moderate" | "severe"] || result.severity}
                    </span>
                  </div>
                  <div className="text-center bg-emerald-50 px-3 py-1.5 rounded-2xl border border-emerald-100">
                    <div className="text-xl font-bold text-emerald-700">
                      {result.confidence}%
                    </div>
                    <div className="text-[9px] text-emerald-600 font-semibold">{t("doctor.confidence")}</div>
                  </div>
                </div>

                {/* Real-time Crop Health Trend Comparison Diagram */}
                {comparisonText && (
                  <div className={`p-4 rounded-2xl border flex flex-col gap-1.5 shadow-sm ${comparisonColor}`}>
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <span>{comparisonIcon}</span>
                      <span>{comparisonText}</span>
                    </div>
                    {prevSeverityText && (
                      <div className="text-[10px] text-gray-500 font-semibold leading-normal">
                        {prevSeverityText} ➡️ {locale === "bn" ? `বর্তমান অবস্থা: ${sevLabels.bn[result.severity as "healthy" | "mild" | "moderate" | "severe"]}` : `Current: ${sevLabels.en[result.severity as "healthy" | "mild" | "moderate" | "severe"]}`}
                      </div>
                    )}
                  </div>
                )}

                {/* Warning if confidence score is low (<70%) */}
                {result.confidence < 70 && (
                  <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-100 flex items-start gap-2.5 text-amber-900">
                    <AlertTriangle size={18} className="shrink-0 text-amber-600 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-bold block">
                        {locale === "bn" ? "নিশ্চয়তা কম!" : "Low confidence!"}
                      </span>
                      <span className="mt-0.5 block leading-relaxed text-amber-800">
                        {locale === "bn"
                          ? "রোগ নির্ণয়ের নিশ্চয়তা ৭০% এর নিচে। আমরা সঠিক পরামর্শের জন্য একজন বিশেষজ্ঞ কৃষি অফিসারের সাথে সরাসরি যোগাযোগের পরামর্শ দিচ্ছি।"
                          : "Analysis is under 70% certain. We recommend contacting an expert officer."}
                      </span>
                      <button
                        onClick={() => router.push("/farmer/consult")}
                        className="tap mt-2 flex items-center justify-center gap-1.5 px-3 py-1 bg-amber-600 text-white rounded-xl font-bold text-xs shadow hover:bg-amber-700"
                      >
                        <Calendar size={13} />
                        <span>{t("doctor.bookOfficerBtn")}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="mb-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                    {t("doctor.treatment")}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-gray-600 leading-relaxed pl-1">
                    {result.treatment.split("\n").map((stepStr: string, i: number) => (
                      <li key={i} className="flex gap-2">
                        <span className="h-4 w-4 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[9px] font-bold mt-0.5">
                          {i + 1}
                        </span>
                        <span><InlineMarkdown text={stepStr.replace(/^\d+[\.\s]*/, "")} /></span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Medicine suggestions */}
                {(result.medicine_name || products.length > 0) && (
                  <div>
                    <h3 className="mb-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                      {t("doctor.medicine")}
                    </h3>
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3.5 space-y-3">
                      <div className="flex gap-2 items-start">
                        <ShieldCheck className="text-emerald-700 shrink-0 mt-0.5" size={16} />
                        <div>
                          <span className="font-bold text-xs text-gray-800 block">
                            {result.medicine_name}
                          </span>
                          <span className="text-[10px] text-gray-500 mt-0.5 block leading-relaxed">
                            {result.medicine_dosage} {result.fertilizer_needed && `• ${result.fertilizer_needed}`}
                          </span>
                        </div>
                      </div>

                      {products.length > 0 && products.map((p) => (
                        <a
                          key={p.name}
                          href={p.buyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tap flex items-center justify-between gap-3 bg-white hover:bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-1.5"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-[11px] text-gray-700 truncate block">{p.name}</span>
                            <span className="text-[9px] text-gray-400 block">{p.type} • {p.dose}</span>
                          </div>
                          <span className="flex items-center gap-1 bg-emerald-600 text-white rounded-lg px-2.5 py-1 text-[10px] font-bold shadow-sm">
                            <ShoppingCart size={11} />
                            <span>{locale === "bn" ? "কিনুন" : "Buy"}</span>
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() =>
                    speak(
                      `${result.disease_name}. ${label("সমাধান", "Solution")}: ${result.treatment}`,
                      locale === "bn" ? "bn-BD" : "en-US"
                    )
                  }
                  className={`tap flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold transition-all ${
                    speakingText === `${result.disease_name}. ${label("সমাধান", "Solution")}: ${result.treatment}`
                      ? "bg-rose-50 text-rose-700 hover:bg-rose-100 animate-pulse border border-rose-100"
                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  }`}
                >
                  {speakingText === `${result.disease_name}. ${label("সমাধান", "Solution")}: ${result.treatment}` ? (
                    <>
                      <VolumeX size={16} />
                      <span>{locale === "bn" ? "পজ করুন" : "Mute Result"}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 size={16} />
                      <span>{locale === "bn" ? "ফলাফল শুনুন" : "Listen Result"}</span>
                    </>
                  )}
                </button>

                {/* Send to Professional Human Agri Doctor with QR Payment */}
                <div className="border-t border-slate-100 pt-4 mt-3 space-y-3">
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-start gap-2.5 text-slate-800">
                    <span className="text-base shrink-0 mt-0.5">🤖</span>
                    <div className="text-xs">
                      <span className="font-extrabold text-slate-900 block">
                        {locale === "bn" ? "এটি একটি এআই (AI) বিশ্লেষণ" : "This is an AI Analysis"}
                      </span>
                      <span className="mt-1 block leading-relaxed text-slate-600 font-medium font-semibold">
                        {locale === "bn"
                          ? "এই রোগ নির্ণয় ও পরামর্শ সম্পূর্ণ কৃত্রিম বুদ্ধিমত্তা দ্বারা স্বয়ংক্রিয়ভাবে তৈরি। আরও সঠিক ও নিশ্চিত সমাধানের জন্য শুধুমাত্র এর উপর পুরোপুরি নির্ভরশীল না হয়ে আমাদের বিশেষজ্ঞ কর্মকর্তার পরামর্শ (Human Expert Doctor Review) নেওয়ার জন্য অনুরোধ করা হচ্ছে।"
                          : "This diagnosis is automatically generated by AI. You should not be fully dependent on this; for better suggestions, you should get a Human Expert Doctor Review."}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowQrModal(true)}
                    className="tap flex w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 text-xs shadow-sm transition-all"
                  >
                    <span>👨‍⚕️ {locale === "bn" ? "কৃষি কর্মকর্তার মতামত নিন" : "Get Human Expert Doctor Review"}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Follow-up chat UI */}
            {result && chatMessages.length > 0 && (
              <div className="space-y-4 rounded-3xl bg-white p-5 card-shadow border border-emerald-50">
                <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                  <MessageSquare className="text-emerald-700 animate-bounce" size={18} />
                  <h2 className="text-sm font-bold text-gray-800">
                    {locale === "bn" ? t("doctor.chatTitle") : "Discuss this disease"}
                  </h2>
                </div>

                {/* Chat Messages Log */}
                <div className="max-h-60 overflow-y-auto space-y-3 pr-1 no-scrollbar flex flex-col">
                  {chatMessages.map((m, idx) => (
                    <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm ${
                          m.role === "user"
                            ? "bg-slate-100 text-gray-800 rounded-tr-none border border-slate-200"
                            : "bg-emerald-50 text-emerald-800 rounded-tl-none border border-emerald-100"
                        }`}
                      >
                        {m.role === "assistant" ? (
                          <Markdown content={m.content} className="leading-relaxed font-medium" />
                        ) : (
                          <p className="leading-relaxed whitespace-pre-line font-medium">{m.content}</p>
                        )}
                        <div className="mt-1 flex items-center justify-between gap-3 text-[9px]">
                          <span className="text-gray-400">{m.timestamp}</span>
                          {m.role === "assistant" && (
                            <button
                              onClick={() => speak(m.content, locale === "bn" ? "bn-BD" : "en-US")}
                              className={`flex items-center justify-center p-1 rounded-full transition-colors ${
                                speakingText === m.content ? "bg-rose-100 text-rose-700 hover:bg-rose-200 animate-pulse" : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              }`}
                            >
                              {speakingText === m.content ? <VolumeX size={11} /> : <Volume2 size={11} />}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="flex justify-start animate-pulse">
                      <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl rounded-tl-none px-3.5 py-2.5 shadow-sm flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full animate-bounce"></span>
                        <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full animate-bounce delay-100"></span>
                        <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full animate-bounce delay-200"></span>
                      </div>
                    </div>
                  )}

                  {chatError && (
                    <div className="bg-rose-50 text-rose-700 p-2.5 rounded-xl text-center text-[11px] font-semibold border border-rose-100">
                      ⚠️ {chatError}
                    </div>
                  )}
                </div>

                {/* Chat Input Panel */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  <VoiceButton
                    onResult={(t) => handleSendChatMessage(t)}
                    onError={(msg) => setChatError(msg)}
                  />

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendChatMessage();
                    }}
                    className="flex-1 flex gap-2"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={locale === "bn" ? t("doctor.chatPlaceholder") : "Ask about the medicine, prevention steps, etc..."}
                      className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-emerald-500 transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading || !chatInput.trim()}
                      className="tap flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white disabled:opacity-40 active:scale-95 hover:bg-emerald-700 shadow transition-all"
                    >
                      <Send size={12} />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Officer review success banner */}
            {officerSuccessMsg && (
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-800 text-xs font-semibold flex items-start gap-2 animate-in fade-in">
                <CheckCircle size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                <span>{officerSuccessMsg}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* QR Code Scan and Pay Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl relative overflow-hidden flex flex-col space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-gray-800">
                  {locale === "bn" ? "কিউআর কোড স্ক্যান পেমেন্ট" : "Scan QR Code Payment"}
                </h3>
                <p className="text-[10px] text-gray-400 mt-0.5">{label("ফি প্রদান করে কৃষি অফিসারের রিভিউ নিন", "Pay the fee to get an agriculture officer review")}</p>
              </div>
              <button
                onClick={() => setShowQrModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* Officer Select Dropdown */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                {locale === "bn" ? "কৃষি কর্মকর্তা নির্বাচন করুন" : "Select Agriculture Officer"}
              </label>
              <select
                value={selectedOfficerId}
                onChange={(e) => setSelectedOfficerId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 outline-none text-xs bg-white text-gray-700 font-semibold focus:border-emerald-500 transition-colors"
              >
                {availableOfficers.map((o) => (
                  <option key={o.user_id} value={o.user_id}>
                    {o.name} ({o.district} • {o.specialties.join(", ")})
                  </option>
                ))}
              </select>
            </div>

            {/* QR Code Graphic Card */}
            <div className="flex flex-col items-center justify-center p-5 border border-dashed border-emerald-200 rounded-2xl bg-slate-50 space-y-3.5">
              <div className="relative p-2.5 bg-white rounded-2xl shadow-sm border border-emerald-50 flex items-center justify-center">
                <svg width="120" height="120" viewBox="0 0 100 100" className="text-emerald-800">
                  <path d="M5,5 h20 v20 h-20 z M9,9 h12 v12 h-12 z" fill="currentColor" />
                  <path d="M75,5 h20 v20 h-20 z M79,9 h12 v12 h-12 z" fill="currentColor" />
                  <path d="M5,75 h20 v20 h-20 z M9,79 h12 v12 h-12 z" fill="currentColor" />
                  <path d="M35,5 h5 v10 h-5 z M45,5 h10 v5 h-10 z M60,5 h10 v15 h-10 z" fill="currentColor" />
                  <path d="M35,25 h15 v5 h-15 z M55,20 h10 v10 h-10 z M70,25 h5 v5 h-5 z" fill="currentColor" />
                  <path d="M5,35 h10 v5 h-10 z M20,35 h10 v10 h-10 z M35,35 h15 v5 h-15 z M55,35 h20 v5 h-20 z" fill="currentColor" />
                  <path d="M5,50 h15 v5 h-15 z M25,45 h5 v10 h-5 z M35,50 h10 v5 h-10 z M50,45 h20 v10 h-20 z M75,40 h20 v5 h-20 z" fill="currentColor" />
                  <path d="M5,60 h10 v10 h-10 z M25,60 h15 v5 h-15 z M45,60 h20 v10 h-20 z M75,60 h10 v15 h-10 z" fill="currentColor" />
                  <path d="M35,75 h10 v5 h-10 z M50,75 h15 v10 h-15 z M70,80 h25 v5 h-25 z" fill="currentColor" />
                  <path d="M35,90 h20 v5 h-20 z M60,90 h15 v5 h-15 z M80,90 h15 v5 h-15 z" fill="currentColor" />
                  <rect x="42" y="42" width="16" height="16" rx="4" fill="#10B981" />
                  <text x="50" y="52" fontSize="9" fontWeight="bold" fill="white" textAnchor="middle">Agri</text>
                </svg>
              </div>
              <div className="text-center">
                <span className="text-[9px] uppercase font-bold text-emerald-700 tracking-wider">bKash / Nagad Merchant Scan</span>
                <span className="block text-sm font-bold text-gray-800 mt-0.5">{label("৳২০.০০ ফি", "BDT 20 fee")}</span>
              </div>
            </div>

            <div className="w-full flex gap-3.5">
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="tap flex-1 flex items-center justify-center rounded-2xl bg-slate-100 hover:bg-slate-200 text-gray-600 text-xs font-bold py-2.5 transition-all"
              >
                {locale === "bn" ? "বাতিল করুন" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSendToOfficer}
                disabled={bookingOfficer}
                className="tap flex-1 flex items-center justify-center rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 shadow-md transition-all disabled:opacity-50"
              >
                {bookingOfficer ? (
                  <Loader2 className="animate-spin" size={14} />
                ) : (
                  (locale === "bn" ? "পেমেন্ট নিশ্চিত করুন" : "Confirm Payment")
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
