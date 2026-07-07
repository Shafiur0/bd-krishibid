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
  const [showHardwareModal, setShowHardwareModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // Real-time Graph states
  const [history, setHistory] = useState<any[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<"moisture" | "temperature" | "humidity">("moisture");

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

        // Update real-time chart history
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
              moisture: Number(data.moisture) || 0,
              temperature: Number(data.temperature) || 0,
              humidity: Number(data.humidity) || 0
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
      setMoisture(Number(iotState.moisture));
    }
  };

  useEffect(() => {
    fetchAdvice();
  }, [cropType, soilType, user]);

  // Run initial load and set polling interval for IoT State
  useEffect(() => {
    // Generate initial history points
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
        moisture: 40 + Math.floor(Math.random() * 10),
        temperature: 24 + Math.floor(Math.random() * 3),
        humidity: 60 + Math.floor(Math.random() * 5)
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

  const formatLastSeen = (timestamp: string) => {
    if (!timestamp) return locale === "bn" ? "কখনো না" : "Never";
    const seconds = Math.floor((new Date().getTime() - new Date(timestamp).getTime()) / 1000);
    if (seconds < 5) return t("irrigation.justNow");
    if (seconds < 60) {
      return locale === "bn" 
        ? `${toBanglaNum(seconds)} সেকেন্ড আগে` 
        : `${seconds}s ago`;
    }
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
      return locale === "bn" 
        ? `${toBanglaNum(minutes)} মিনিট আগে` 
        : `${minutes}m ago`;
    }
    const hours = Math.floor(minutes / 60);
    return locale === "bn" 
      ? `${toBanglaNum(hours)} ঘণ্টা আগে` 
      : `${hours}h ago`;
  };

  // preconfigured Arduino C++ code
  const arduinoCode = `/*
  * BD Krishibid (BDকৃষিবিদ) Smart Irrigation Controller
  * Hardware: ESP32 DevKit V1, Soil Moisture Sensor, DHT Sensor, 2-Channel Relay
  * Connections:
  *   - Soil Moisture Sensor Analog Out -> Pin 34 (ADC1)
  *   - DHT Temperature & Humidity Sensor -> Pin 4
  *   - Relay 1 (Water Pump) -> Pin 25
  *   - Relay 2 (Aux Light/Fan) -> Pin 26
  *   - Built-in Blue LED -> Pin 2
  */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h> // Make sure to install this library via Library Manager
#include <DHT.h>         // Make sure to install DHT sensor library via Library Manager

// WiFi Credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Server API Endpoint (Vercel Production Endpoint)
const char* serverUrl = "https://bd-krishibid.vercel.app/api/iot";

// Pin Configurations
const int SOIL_SENSOR_PIN = 34; // Analog input
const int RELAY_PUMP_PIN = 25;  // Digital output
const int RELAY_AUX_PIN = 26;   // Digital output
const int BLUE_LED_PIN = 2;     // Built-in blue LED on ESP32 DevKit V1

// DHT Sensor Configuration
const int DHT_PIN = 4;          // Digital pin connected to the DHT sensor (GPIO 4)
#define DHT_TYPE DHT22          // Set to DHT11 or DHT22 depending on your sensor
DHT dht(DHT_PIN, DHT_TYPE);

// Relay Active Logic (Set to true if using an Active-Low relay module)
const bool RELAY_ACTIVE_LOW = true; 

// Sensor Calibration values (Read raw values for 0% and 100% moisture)
const int DRY_VALUE = 3200; // Raw analog value in dry air
const int WET_VALUE = 1200; // Raw analog value in water

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  dht.begin(); // Initialize DHT sensor
  
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  pinMode(RELAY_AUX_PIN, OUTPUT);
  pinMode(BLUE_LED_PIN, OUTPUT);
  
  // Set relays to initial off state
  writeRelay(RELAY_PUMP_PIN, false);
  writeRelay(RELAY_AUX_PIN, false);
  digitalWrite(BLUE_LED_PIN, LOW);

  // Connect to Wi-Fi
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    // Blink blue LED rapidly while connecting to Wi-Fi
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));
    delay(200);
    Serial.print(".");
  }
  Serial.println("\\nConnected successfully!");
  
  // Flash LED twice to confirm connection
  for (int i = 0; i < 4; i++) {
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));
    delay(150);
  }
  digitalWrite(BLUE_LED_PIN, LOW);
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // Read raw soil moisture and map to percentage
    int rawVal = analogRead(SOIL_SENSOR_PIN);
    int moisturePercent = map(rawVal, DRY_VALUE, WET_VALUE, 0, 100);
    moisturePercent = constrain(moisturePercent, 0, 100);

    Serial.printf("Raw Analog: %d, Soil Moisture: %d%%\\n", rawVal, moisturePercent);

    // Read temperature and humidity from DHT sensor
    float tempVal = dht.readTemperature();
    float humidVal = dht.readHumidity();

    bool dhtValid = !isnan(tempVal) && !isnan(humidVal);
    if (!dhtValid) {
      Serial.println("Warning: Failed to read from DHT sensor!");
    } else {
      Serial.printf("DHT Temp: %.1f C, Humidity: %.1f%%\\n", tempVal, humidVal);
    }

    // Send payload to Next.js API
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    StaticJsonDocument<300> doc;
    doc["device_id"] = "esp32_01";
    doc["moisture"] = moisturePercent;
    if (dhtValid) {
      doc["temperature"] = tempVal;
      doc["humidity"] = humidVal;
    }

    String jsonString;
    serializeJson(doc, jsonString);

    // Flicker built-in blue LED briefly to indicate data transmission activity
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));
    delay(100);
    digitalWrite(BLUE_LED_PIN, !digitalRead(BLUE_LED_PIN));

    int httpCode = http.POST(jsonString);

    if (httpCode > 0) {
      String response = http.getString();
      Serial.println("Response: " + response);

      StaticJsonDocument<500> responseDoc;
      DeserializationError error = deserializeJson(responseDoc, response);

      if (!error) {
        // Parse relay instructions from the server
        bool pumpState = responseDoc["pump"];
        bool auxState = responseDoc["aux"];
        
        writeRelay(RELAY_PUMP_PIN, pumpState);
        writeRelay(RELAY_AUX_PIN, auxState);
        
        // Actuate built-in blue LED to mirror pump state
        digitalWrite(BLUE_LED_PIN, pumpState ? HIGH : LOW);
        
        Serial.printf("Relay Pump: %s | Relay Aux: %s | built-in LED: %s\\n", 
                      pumpState ? "ON" : "OFF", 
                      auxState ? "ON" : "OFF",
                      pumpState ? "ON" : "OFF");
      }
    } else {
      Serial.printf("HTTP POST Request failed: %s\\n", http.errorToString(httpCode).c_str());
    }
    http.end();
  } else {
    Serial.println("WiFi Disconnected. Reconnecting...");
    WiFi.disconnect();
    WiFi.reconnect();
    digitalWrite(BLUE_LED_PIN, LOW); // Turn off LED if WiFi is down
  }
  
  delay(5000); // Poll server every 5 seconds
}

void writeRelay(int pin, bool state) {
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(pin, state ? LOW : HIGH);
  } else {
    digitalWrite(pin, state ? HIGH : LOW);
  }
}
\`;LED if WiFi is down
  }
  
  delay(5000); // Poll server every 5 seconds
}

void writeRelay(int pin, bool state) {
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(pin, state ? LOW : HIGH);
  } else {
    digitalWrite(pin, state ? HIGH : LOW);
  }
}
`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(arduinoCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
        {/* IoT CONTROL PANEL CARD */}
        <div className="bg-white rounded-3xl p-6 card-shadow border border-emerald-50/50 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50/20 rounded-full -mr-20 -mt-20 blur-3xl -z-10"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-sky-50/20 rounded-full -ml-20 -mb-20 blur-3xl -z-10"></div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 pb-4 mb-6">
            <div>
              <h2 className="text-base font-black text-gray-800 flex items-center gap-2">
                <Cpu className="text-emerald-600 animate-pulse" size={20} />
                <span>{t("irrigation.iotControlPanel")}</span>
              </h2>
              <p className="text-xs text-gray-400 mt-1 font-bold">
                {locale === "bn"
                  ? "রিয়েল-টাইম সেন্সর মনিটরিং ও রিমোট রিলে সুইচ কন্ট্রোল"
                  : "Real-time sensor monitoring & remote relay switch control"}
              </p>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
              {/* Connection Status Badge */}
              <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-1.5 rounded-full border border-gray-100">
                <span className="text-xs font-bold text-gray-500">{t("irrigation.iotStatus")}:</span>
                {iotState?.is_online ? (
                  <span className="flex items-center gap-1.5 text-emerald-700 font-extrabold text-xs">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                    <span>{t("irrigation.online")}</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-slate-400 font-bold text-xs">
                    <span className="h-2 w-2 rounded-full bg-slate-300"></span>
                    <span>{t("irrigation.offline")}</span>
                  </span>
                )}
              </div>

              {/* Developer guide btn */}
              <button
                type="button"
                onClick={() => setShowHardwareModal(true)}
                className="tap flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-100 hover:bg-emerald-100 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all"
              >
                <Code size={14} />
                <span>{t("irrigation.hardwareGuide")}</span>
              </button>
            </div>
          </div>

          {iotLoading ? (
            <div className="flex flex-col items-center justify-center py-10 text-emerald-600 gap-2">
              <Loader2 className="animate-spin" size={28} />
              <span className="text-xs font-bold">{t("common.loading")}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {/* Card 1: Soil Moisture Sensor Reading */}
              <div className="bg-slate-50/50 border border-gray-100 rounded-2xl p-5 flex flex-col items-center justify-between text-center relative shadow-sm">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">
                  {locale === "bn" ? "সেন্সর মাটির আর্দ্রতা" : "Sensor Moisture"}
                </span>

                {/* Animated Circular Gauge representation */}
                <div className="relative flex items-center justify-center h-28 w-28">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      className="text-slate-100"
                      strokeWidth="10"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      className="text-sky-500 transition-all duration-1000"
                      strokeWidth="10"
                      strokeDasharray={301.6}
                      strokeDashoffset={301.6 - (301.6 * (iotState?.moisture || 0)) / 100}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-slate-800">
                      {locale === "bn" ? toBanglaNum(iotState?.moisture || 0) : iotState?.moisture}%
                    </span>
                    <span className="text-[9px] text-sky-600 font-black mt-0.5 flex items-center gap-0.5">
                      <Droplet size={10} className="animate-bounce" />
                      <span>{iotState?.moisture && iotState.moisture < 35 ? (locale === "bn" ? "শুষ্ক" : "Dry") : (locale === "bn" ? "ভেজা" : "Moist")}</span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={syncSensorMoisture}
                  disabled={!iotState}
                  className="tap mt-4 flex items-center gap-1.5 bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-100 disabled:opacity-50 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all w-full justify-center"
                >
                  <Sliders size={12} />
                  <span>{t("irrigation.useSensorValue")}</span>
                </button>
              </div>

              {/* Card 2: Air Temperature (DHT) */}
              <div className="bg-slate-50/50 border border-gray-100 rounded-2xl p-5 flex flex-col items-center justify-between text-center relative shadow-sm">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">
                  {locale === "bn" ? "বাতাসের তাপমাত্রা (DHT)" : "Air Temperature (DHT)"}
                </span>

                <div className="relative flex items-center justify-center h-28 w-28">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      className="text-slate-100"
                      strokeWidth="10"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      className="text-amber-500 transition-all duration-1000"
                      strokeWidth="10"
                      strokeDasharray={301.6}
                      strokeDashoffset={301.6 - (301.6 * Math.min(Math.max(iotState?.temperature || 0, 0), 50)) / 50}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-slate-800">
                      {locale === "bn" ? toBanglaNum((iotState?.temperature || 0).toFixed(1)) : (iotState?.temperature || 0).toFixed(1)}°C
                    </span>
                    <span className="text-[9px] text-amber-600 font-black mt-0.5 flex items-center gap-0.5">
                      <Thermometer size={10} className="animate-pulse" />
                      <span>{locale === "bn" ? "তাপমাত্রা" : "Temperature"}</span>
                    </span>
                  </div>
                </div>

                <div className="text-[10px] text-gray-400 font-bold mt-4">
                  {locale === "bn" ? "বাস্তব সময় রিডিং" : "Real-time reading"}
                </div>
              </div>

              {/* Card 3: Air Humidity (DHT) */}
              <div className="bg-slate-50/50 border border-gray-100 rounded-2xl p-5 flex flex-col items-center justify-between text-center relative shadow-sm">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">
                  {locale === "bn" ? "বাতাসের আর্দ্রতা (DHT)" : "Air Humidity (DHT)"}
                </span>

                <div className="relative flex items-center justify-center h-28 w-28">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      className="text-slate-100"
                      strokeWidth="10"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      className="text-teal-500 transition-all duration-1000"
                      strokeWidth="10"
                      strokeDasharray={301.6}
                      strokeDashoffset={301.6 - (301.6 * (iotState?.humidity || 0)) / 100}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-slate-800">
                      {locale === "bn" ? toBanglaNum(Math.round(iotState?.humidity || 0)) : Math.round(iotState?.humidity || 0)}%
                    </span>
                    <span className="text-[9px] text-teal-600 font-black mt-0.5 flex items-center gap-0.5">
                      <Droplet size={10} />
                      <span>{locale === "bn" ? "আর্দ্রতা" : "Humidity"}</span>
                    </span>
                  </div>
                </div>

                <div className="text-[10px] text-gray-400 font-bold mt-4">
                  {locale === "bn" ? "বাস্তব সময় রিডিং" : "Real-time reading"}
                </div>
              </div>

              {/* Card 2: Control Mode Toggle */}
              <div className="bg-slate-50/50 border border-gray-100 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
                <div>
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                    {t("irrigation.controlMode")}
                  </span>
                  <p className="text-[10px] text-gray-500 font-semibold mb-4 leading-normal">
                    {locale === "bn"
                      ? "অটোমেটিক মোডে মাটির আর্দ্রতা নির্দিষ্ট সীমার নিচে গেলে নিজে থেকেই সেচ পাম্প অন হবে।"
                      : "In Auto Mode, the pump turns on automatically when soil moisture falls below the threshold."}
                  </p>
                </div>

                <div className="space-y-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => updateIotControl({ mode: "manual" })}
                    className={`tap w-full py-2.5 rounded-xl text-xs font-black transition-all border ${
                      iotState?.mode === "manual"
                        ? "bg-white border-emerald-500 text-emerald-800 shadow-sm"
                        : "bg-transparent border-gray-200 text-gray-500"
                    }`}
                  >
                    🛠️ {t("irrigation.manual")}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateIotControl({ mode: "auto" })}
                    className={`tap w-full py-2.5 rounded-xl text-xs font-black transition-all border ${
                      iotState?.mode === "auto"
                        ? "bg-white border-emerald-500 text-emerald-800 shadow-sm"
                        : "bg-transparent border-gray-200 text-gray-500"
                    }`}
                  >
                    ⚡ {t("irrigation.auto")}
                  </button>
                </div>
              </div>

              {/* Card 3: Relay 1 - Water Pump Control */}
              <div className={`border rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 shadow-sm ${
                iotState?.pump 
                  ? "bg-sky-50/50 border-sky-200 shadow-sky-50" 
                  : "bg-slate-50/50 border-gray-100"
              }`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                      {t("irrigation.pumpStatus")}
                    </span>
                    <span className="text-[10px] text-gray-500 font-bold block mt-0.5">
                      {iotState?.mode === "auto" 
                        ? (locale === "bn" ? "অটোমেটিক মোড সক্রিয়" : "Controlled by Auto Mode") 
                        : (locale === "bn" ? "ম্যানুয়াল কন্ট্রোল" : "Manual Control")}
                    </span>
                  </div>
                  <span className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                    iotState?.pump ? "bg-sky-500 text-white animate-pulse" : "bg-gray-200 text-gray-400"
                  }`}>
                    <Power size={16} />
                  </span>
                </div>

                <div className="mt-8 flex justify-between items-center">
                  <span className={`text-xs font-black ${iotState?.pump ? "text-sky-700" : "text-gray-400"}`}>
                    {iotState?.pump 
                      ? (locale === "bn" ? "চলছে (চালু)" : "Running (ON)") 
                      : (locale === "bn" ? "বন্ধ" : "Stopped (OFF)")}
                  </span>

                  <button
                    type="button"
                    disabled={iotState?.mode === "auto"}
                    onClick={() => updateIotControl({ pump: !iotState?.pump })}
                    className={`tap relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      iotState?.pump ? "bg-sky-500" : "bg-gray-200"
                    } ${iotState?.mode === "auto" ? "opacity-40 cursor-not-allowed" : ""}`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        iotState?.pump ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Card 4: Relay 2 - Auxiliary Switch */}
              <div className={`border rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 shadow-sm ${
                iotState?.aux 
                  ? "bg-amber-50/50 border-amber-200 shadow-amber-50" 
                  : "bg-slate-50/50 border-gray-100"
              }`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                      {t("irrigation.auxStatus")}
                    </span>
                    <span className="text-[10px] text-gray-500 font-bold block mt-0.5">
                      {locale === "bn" ? "সহায়ক লাইট / ফ্যান" : "Auxiliary Light/Fan"}
                    </span>
                  </div>
                  <span className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                    iotState?.aux ? "bg-amber-500 text-white" : "bg-gray-200 text-gray-400"
                  }`}>
                    <Power size={16} />
                  </span>
                </div>

                <div className="mt-8 flex justify-between items-center">
                  <span className={`text-xs font-black ${iotState?.aux ? "text-amber-700" : "text-gray-400"}`}>
                    {iotState?.aux 
                      ? (locale === "bn" ? "চালু" : "ON") 
                      : (locale === "bn" ? "বন্ধ" : "OFF")}
                  </span>

                  <button
                    type="button"
                    onClick={() => updateIotControl({ aux: !iotState?.aux })}
                    className={`tap relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      iotState?.aux ? "bg-amber-500" : "bg-gray-200"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        iotState?.aux ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Last Seen / Server Ping Indicator */}
          {iotState && (
            <div className="mt-6 pt-4 border-t border-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center text-[10px] font-bold text-gray-400 gap-2">
              <div className="flex items-center gap-1.5">
                <Info size={12} className="text-gray-300" />
                <span>
                  {locale === "bn"
                    ? `ডিভাইস আইডি: ${iotState.id}`
                    : `Device ID: ${iotState.id}`}
                </span>
              </div>
              <div>
                <span>{t("irrigation.lastSeen")}: </span>
                <span className="text-emerald-700 font-extrabold">{formatLastSeen(iotState.last_seen)}</span>
              </div>
            </div>
          )}

          {/* Auto mode threshold configuration bar */}
          {iotState?.mode === "auto" && (
            <div className="mt-6 bg-emerald-50/30 border border-emerald-50/50 rounded-2xl p-4 space-y-2.5 animate-fadeIn">
              <div className="flex justify-between items-center text-xs font-black text-emerald-800">
                <span className="flex items-center gap-1.5">
                  <Sliders size={14} />
                  <span>{t("irrigation.thresholdLabel")}</span>
                </span>
                <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-lg text-xs">
                  {locale === "bn" ? toBanglaNum(iotState.threshold) : iotState.threshold}%
                </span>
              </div>

              <input
                type="range"
                min="10"
                max="80"
                value={iotState.threshold}
                onChange={(e) => setIotState({ ...iotState, threshold: Number(e.target.value) })}
                onMouseUp={() => updateIotControl({ threshold: iotState.threshold })}
                onTouchEnd={() => updateIotControl({ threshold: iotState.threshold })}
                className="w-full h-2 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />

              <p className="text-[10px] text-emerald-600/70 font-semibold leading-relaxed">
                {locale === "bn"
                  ? `* আপনার মাটির আর্দ্রতা ${toBanglaNum(iotState.threshold)}% এর নিচে গেলে পানি পাম্প অটো চালু হবে এবং এর ওপরে উঠলে অটো বন্ধ হয়ে যাবে।`
                  : `* The water pump will automatically turn ON if moisture falls below ${iotState.threshold}% and turn OFF once it reaches/exceeds it.`}
              </p>
            </div>
          )}

          {/* Real-time Sensor History Graph */}
          {iotState && history.length > 0 && (
            <div className="mt-6 pt-6 border-t border-gray-100 space-y-4 animate-fadeIn">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-xs font-black text-emerald-950 uppercase tracking-widest flex items-center gap-1.5">
                    <span>📈</span>
                    <span>{locale === "bn" ? "রিয়েল-টাইম সেন্সর রিডিং গ্রাফ" : "Real-time Sensor History Graph"}</span>
                  </h3>
                  <p className="text-[10px] text-gray-400 font-semibold mt-1">
                    {locale === "bn"
                      ? "সেন্সর ডাটার ক্রমাগত পরিবর্তন ও রিয়েল-টাইম গ্রাফিক্যাল ট্রেন্ড"
                      : "Continuous variation and graphical trends of sensor metrics"}
                  </p>
                </div>

                {/* Metric selection buttons */}
                <div className="flex bg-slate-50 border border-slate-100 p-1 rounded-xl text-[10px] font-black">
                  <button
                    type="button"
                    onClick={() => setSelectedMetric("moisture")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      selectedMetric === "moisture"
                        ? "bg-white text-sky-700 shadow-sm border border-slate-100/50"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    💧 {locale === "bn" ? "মাটির আর্দ্রতা" : "Moisture"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMetric("temperature")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      selectedMetric === "temperature"
                        ? "bg-white text-amber-700 shadow-sm border border-slate-100/50"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    🔥 {locale === "bn" ? "তাপমাত্রা" : "Temperature"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMetric("humidity")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      selectedMetric === "humidity"
                        ? "bg-white text-teal-700 shadow-sm border border-slate-100/50"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    💨 {locale === "bn" ? "বাতাসের আর্দ্রতা" : "Humidity"}
                  </button>
                </div>
              </div>

              {/* Chart container */}
              <div className="h-48 w-full text-[10px] font-bold text-gray-400 pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={
                            selectedMetric === "moisture"
                              ? "rgb(14, 165, 233)"
                              : selectedMetric === "temperature"
                              ? "rgb(245, 158, 11)"
                              : "rgb(20, 184, 166)"
                          }
                          stopOpacity={0.2}
                        />
                        <stop
                          offset="95%"
                          stopColor={
                            selectedMetric === "moisture"
                              ? "rgb(14, 165, 233)"
                              : selectedMetric === "temperature"
                              ? "rgb(245, 158, 11)"
                              : "rgb(20, 184, 166)"
                          }
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="time" stroke="#94a3b8" />
                    <YAxis
                      stroke="#94a3b8"
                      domain={selectedMetric === "temperature" ? [0, 50] : [0, 100]}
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
                        `${locale === "bn" ? toBanglaNum(value) : value}${
                          selectedMetric === "temperature" ? "°C" : "%"
                        }`,
                        selectedMetric === "moisture"
                          ? (locale === "bn" ? "মাটির আর্দ্রতা" : "Soil Moisture")
                          : selectedMetric === "temperature"
                          ? (locale === "bn" ? "বাতাসের তাপমাত্রা" : "Air Temperature")
                          : (locale === "bn" ? "বাতাসের আর্দ্রতা" : "Air Humidity")
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey={selectedMetric}
                      stroke={
                        selectedMetric === "moisture"
                          ? "rgb(2, 132, 199)"
                          : selectedMetric === "temperature"
                          ? "rgb(217, 119, 6)"
                          : "rgb(13, 148, 136)"
                      }
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorMetric)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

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

      {/* HARDWARE AND ARDUINO GUIDE MODAL */}
      {showHardwareModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl animate-scaleUp border border-gray-100 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-700 to-emerald-600 text-white px-6 py-4 flex justify-between items-center shadow-md">
              <div className="flex items-center gap-2">
                <Cpu size={20} />
                <h3 className="font-black text-sm">{t("irrigation.deviceConfig")}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHardwareModal(false)}
                className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-gray-700">
              {/* Wiring Section */}
              <section className="space-y-3">
                <h4 className="font-black text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-1.5 text-xs">
                  <span>📍</span>
                  <span>১. হার্ডওয়্যার সংযোগ গাইড (Wiring Diagram)</span>
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Moisture sensor wiring card */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-gray-200/50 space-y-2">
                    <span className="font-black text-sky-800 block">মাটির আর্দ্রতা সেন্সর (Soil Moisture Sensor)</span>
                    <table className="w-full text-left font-bold text-[11px] leading-relaxed">
                      <thead>
                        <tr className="border-b border-gray-200 text-gray-400">
                          <th className="py-1">Sensor Pin</th>
                          <th className="py-1">ESP32 Pin</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="py-1 text-gray-800">VCC</td>
                          <td className="py-1 text-emerald-700">3V3 (3.3V Power)</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-gray-800">GND</td>
                          <td className="py-1 text-emerald-700">GND (Ground)</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-gray-800">A0 (Analog Out)</td>
                          <td className="py-1 text-emerald-700">GPIO 34 (ADC1_CH6)</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* DHT sensor wiring card */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-gray-200/50 space-y-2">
                    <span className="font-black text-teal-800 block">বাতাসের তাপমাত্রা ও আর্দ্রতা সেন্সর (DHT11/22)</span>
                    <table className="w-full text-left font-bold text-[11px] leading-relaxed">
                      <thead>
                        <tr className="border-b border-gray-200 text-gray-400">
                          <th className="py-1">Sensor Pin</th>
                          <th className="py-1">ESP32 Pin</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="py-1 text-gray-800">VCC</td>
                          <td className="py-1 text-emerald-700">3V3 (3.3V Power)</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-gray-800">GND</td>
                          <td className="py-1 text-emerald-700">GND (Ground)</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-gray-800">DATA</td>
                          <td className="py-1 text-emerald-700">GPIO 4</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Relay module wiring card */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-gray-200/50 space-y-2">
                    <span className="font-black text-amber-800 block">২-চ্যানেল রিলে মডিউল (2-Ch Relay)</span>
                    <table className="w-full text-left font-bold text-[11px] leading-relaxed">
                      <thead>
                        <tr className="border-b border-gray-200 text-gray-400">
                          <th className="py-1">Relay Pin</th>
                          <th className="py-1">ESP32 Pin / Power</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="py-1 text-gray-800">VCC</td>
                          <td className="py-1 text-emerald-700">VIN (5V USB Power)</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-gray-800">GND</td>
                          <td className="py-1 text-emerald-700">GND (Ground)</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-gray-800">IN1 (Pump Relay)</td>
                          <td className="py-1 text-emerald-700">GPIO 25</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-gray-800">IN2 (Aux Relay)</td>
                          <td className="py-1 text-emerald-700">GPIO 26</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-100 p-3 rounded-2xl flex gap-2 font-bold text-[11px] text-amber-900 leading-normal">
                  <HelpCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    <b>সতর্কতা:</b> রিলে মডিউলের VCC পিনটি ESP32-এর VIN পিনের সাথে সংযুক্ত করুন (কারণ রিলে ট্রিগার করতে ৫ ভোল্টের প্রয়োজন)। পানি পাম্পের লাইনে রিলে সংযোগের সময় সতর্ক থাকুন এবং এসি কারেন্ট ব্যবহারের সময় কোনো অনভিজ্ঞ ব্যক্তি নিজে কাজ করা পরিহার করুন।
                  </span>
                </div>
              </section>

              {/* Code Upload Section */}
              <section className="space-y-3">
                <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                  <h4 className="font-black text-gray-900 flex items-center gap-1.5 text-xs">
                    <span>💻</span>
                    <span>২. আরডুইনো স্কেচ কোড (Arduino Sketch Code)</span>
                  </h4>
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition-all font-bold text-[11px]"
                  >
                    {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    <span>{copied ? "কপি করা হয়েছে!" : "কোড কপি করুন"}</span>
                  </button>
                </div>

                <p className="text-[10px] text-gray-500 font-semibold leading-normal">
                  Arduino IDE-তে নিচের কোডটি পেস্ট করুন। আপনার ওয়াইফাই নাম (<code className="bg-slate-100 px-1 py-0.5 rounded text-rose-600">YOUR_WIFI_SSID</code>) এবং পাসওয়ার্ড (<code className="bg-slate-100 px-1 py-0.5 rounded text-rose-600">YOUR_WIFI_PASSWORD</code>) পরিবর্তন করুন। লাইব্রেরি ম্যানেজার থেকে অবশ্যই <code className="bg-slate-100 px-1 py-0.5 rounded font-black">ArduinoJson</code> লাইব্রেরিটি ইনস্টল করে নিবেন।
                </p>

                <div className="relative">
                  <pre className="bg-slate-900 text-slate-100 p-4 rounded-2xl overflow-x-auto text-[11px] font-mono leading-relaxed max-h-[300px]">
                    <code>{arduinoCode}</code>
                  </pre>
                </div>
              </section>
            </div>
            
            {/* Modal Footer */}
            <div className="bg-slate-50 px-6 py-4 flex justify-end border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowHardwareModal(false)}
                className="tap bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-600/10"
              >
                {locale === "bn" ? "ঠিক আছে" : "Got It"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Icon wrapper for close button
function X({ size = 16, className = "" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
}
