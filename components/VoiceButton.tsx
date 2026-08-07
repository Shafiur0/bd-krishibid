"use client";

import { useState, useEffect, useRef } from "react";
import { Mic, MicOff } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

interface VoiceButtonProps {
  onResult: (text: string) => void;
  onError?: (errorText: string) => void;
  lang?: string;
}

export default function VoiceButton({ onResult, onError, lang }: VoiceButtonProps) {
  const { locale } = useLanguage();
  const recognitionLang = lang || (locale === "bn" ? "bn-BD" : "en-US");
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef<any>(null);

  useEffect(() => {
    const SR =
      typeof window !== "undefined" &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
      
    if (!SR) {
      setSupported(false);
      return;
    }
    
    const rec = new SR();
    rec.lang = recognitionLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (e: any) => {
      const text = e.results?.[0]?.[0]?.transcript?.trim();
      if (text) {
        onResult(text);
      } else {
        onError?.(locale === "bn" ? "কিছু শুনতে পাইনি — আবার বলুন বা নিচে লিখুন।" : "Didn't catch that — please try again or type below.");
      }
    };

    rec.onend = () => setListening(false);

    rec.onerror = (e: any) => {
      setListening(false);
      onError?.(errorMessage(e?.error, locale));
    };

    recRef.current = rec;

    return () => {
      try {
        rec.abort();
      } catch {}
    };
  }, [recognitionLang, onResult, onError, locale]);

  const toggle = () => {
    if (!supported) {
      onError?.(locale === "bn" ? "আপনার ফোনে ভয়েস সাপোর্ট নেই — অনুগ্রহ করে লিখে প্রশ্ন করুন।" : "Voice input is not supported on this device — please type your question.");
      return;
    }
    if (listening) {
      recRef.current?.stop();
      setListening(false);
    } else {
      try {
        recRef.current?.start();
        setListening(true);
      } catch {
        setListening(false);
        onError?.(locale === "bn" ? "মাইক চালু করা গেল না — আবার চেষ্টা করুন বা লিখে দিন।" : "Couldn't start the microphone — please try again or type.");
      }
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={listening ? (locale === "bn" ? "শোনা বন্ধ করুন" : "Stop listening") : (locale === "bn" ? "কথা বলুন" : "Speak")}
      title={supported ? (locale === "bn" ? "কথা বলুন" : "Speak") : (locale === "bn" ? "ভয়েস সাপোর্ট নেই — লিখে দিন" : "No voice support — please type")}
      className={`tap flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
        listening
          ? "bg-rose-600 text-white voice-active shadow-lg"
          : supported
          ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-md hover:scale-105 active:scale-95"
          : "bg-gray-300 text-gray-500 cursor-not-allowed"
      }`}
    >
      {listening ? <MicOff size={22} /> : <Mic size={22} />}
    </button>
  );
}

// Map Web Speech API error codes to friendly guidance in the active language.
function errorMessage(code: string, locale: "bn" | "en" = "bn"): string {
  const bn: Record<string, string> = {
    "not-allowed": "মাইকের অনুমতি দিন (ব্রাউজার সেটিংস) অথবা লিখে প্রশ্ন করুন।",
    "service-not-allowed": "মাইকের অনুমতি দিন (ব্রাউজার সেটিংস) অথবা লিখে প্রশ্ন করুন।",
    "no-speech": "কিছু শুনতে পাইনি — আবার বলুন বা নিচে লিখুন।",
    "audio-capture": "মাইক খুঁজে পাওয়া যায়নি — লিখে প্রশ্ন করুন।",
    "network": "ইন্টারনেট সমস্যা — ভয়েস কাজ করছে না, লিখে দিন।",
    "aborted": "",
    "default": "ভয়েস কাজ করছে না — অনুগ্রহ করে লিখে প্রশ্ন করুন।",
  };
  const en: Record<string, string> = {
    "not-allowed": "Allow microphone access (browser settings) or type your question.",
    "service-not-allowed": "Allow microphone access (browser settings) or type your question.",
    "no-speech": "Didn't catch that — please try again or type below.",
    "audio-capture": "No microphone found — please type your question.",
    "network": "Network issue — voice isn't working, please type.",
    "aborted": "",
    "default": "Voice isn't working — please type your question.",
  };
  const table = locale === "bn" ? bn : en;
  return table[code] ?? table["default"];
}

// Clean text helper to remove markdown formatting symbols and links before reading.
function cleanTextForSpeech(text: string): string {
  if (!text) return "";
  return text
    // Replace hyphens/dashes between numbers with "থেকে" (theke)
    .replace(/([0-9০-৯]{1,4}(?:\.[0-9০-৯]+)?)\s*[-–—]\s*([0-9০-৯]{1,4}(?:\.[0-9০-৯]+)?)/g, "$1 থেকে $2")
    // Strip markdown links, keeping only the link text: [Text](url) -> Text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Strip bold/italic wrappers: **text** -> text, *text* -> text
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    // Strip header markers: ### Header -> Header
    .replace(/#+\s+/g, "")
    // Strip backticks (code): `code` -> code
    .replace(/`([^`]+)`/g, "$1")
    // Strip blockquote symbols: > text -> text
    .replace(/^\s*>\s+/gm, "")
    // Strip bullet point markers at start of lines: * item -> item, - item -> item
    .replace(/^\s*[-*+]\s+/gm, "")
    // Remove any remaining raw markdown symbols: *, #, _, ~, `, >
    .replace(/[*#_~`>]/g, "")
    // Collapse extra whitespaces
    .replace(/\s+/g, " ")
    .trim();
}

// Global event constant for communicating speech synthesis state changes.
export const SPEECH_STATE_EVENT = "bd-krishibid-speech-state";

export function stopSpeaking() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  (window as any).__currentlySpeakingText = "";
  window.dispatchEvent(new CustomEvent(SPEECH_STATE_EVENT, { detail: { speaking: false, text: "" } }));
}

// Helper: speak Bangla text aloud (TTS) or stop if already speaking the same text.
export function speak(text: string, lang = "bn-BD") {
  if (typeof window === "undefined" || !window.speechSynthesis) return;

  const current = (window as any).__currentlySpeakingText || "";
  
  // Toggle off if clicking the same text that is currently speaking.
  if (current === text && window.speechSynthesis.speaking) {
    stopSpeaking();
    return;
  }

  const cleanedText = cleanTextForSpeech(text);
  if (!cleanedText) return; // Prevent empty utterance speech failure
  
  const u = new SpeechSynthesisUtterance(cleanedText);
  u.lang = lang;

  // Crucial: Prevent garbage collection of SpeechSynthesisUtterance (known Chrome/Safari bug)
  (window as any).__activeUtterance = u;


  u.onstart = () => {
    (window as any).__currentlySpeakingText = text;
    window.dispatchEvent(new CustomEvent(SPEECH_STATE_EVENT, { detail: { speaking: true, text } }));
  };

  u.onend = () => {
    if ((window as any).__currentlySpeakingText === text) {
      (window as any).__currentlySpeakingText = "";
      window.dispatchEvent(new CustomEvent(SPEECH_STATE_EVENT, { detail: { speaking: false, text: "" } }));
    }
    (window as any).__activeUtterance = null;
  };

  u.onerror = (e) => {
    console.error("Speech Synthesis error:", e);
    if ((window as any).__currentlySpeakingText === text) {
      (window as any).__currentlySpeakingText = "";
      window.dispatchEvent(new CustomEvent(SPEECH_STATE_EVENT, { detail: { speaking: false, text: "" } }));
    }
    (window as any).__activeUtterance = null;
  };

  // Crucial: Cancel and add a tiny delay before starting to speak.
  // Many browsers freeze the speech engine if cancel() and speak() are called in the same event tick.
  window.speechSynthesis.cancel();
  setTimeout(() => {
    try {
      window.speechSynthesis.speak(u);
    } catch (err) {
      console.error("speechSynthesis.speak execution error:", err);
    }
  }, 100);
}
