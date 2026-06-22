import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface DayForecast {
  d: string;
  temp: number;
  rain: number;
  advice: string;
}

interface ForecastResult {
  city: string;
  days: DayForecast[];
  summary: string;
}

function demo(): ForecastResult {
  return {
    city: "ঢাকা (ডেমো)",
    days: [
      { d: "আজ", temp: 33, rain: 10, advice: "সকালে অল্প সেচ দিন" },
      { d: "কাল", temp: 32, rain: 80, advice: "বৃষ্টি হবে — সেচ লাগবে না" },
      { d: "পরশু", temp: 34, rain: 5, advice: "সেচ দিন" },
      { d: "৪র্থ", temp: 31, rain: 60, advice: "অল্প সেচ" },
      { d: "৫ম", temp: 33, rain: 0, advice: "পূর্ণ সেচ দিন" },
      { d: "৬ষ্ঠ", temp: 30, rain: 70, advice: "সেচ লাগবে না" },
      { d: "৭ম", temp: 32, rain: 20, advice: "সকালে সেচ দিন" },
    ],
    summary:
      "আগামী ৭ দিনে ২ দিন ভালো বৃষ্টি আছে — ওই দিনগুলোতে সেচ বন্ধ রেখে পানি ও খরচ বাঁচান।",
  };
}

export async function GET(req: NextRequest) {
  const key = process.env.OPENWEATHER_API_KEY;
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city") || "Dhaka,BD";

  if (!key) return NextResponse.json(demo());

  try {
    const geo = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${key}`
    ).then((r) => r.json());
    if (!geo?.[0]) return NextResponse.json(demo());
    const { lat, lon } = geo[0];

    const fc = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${key}`
    ).then((r) => r.json());

    // Group 3-hourly into ~daily buckets (take midday slots).
    const byDay: Record<string, { temps: number[]; rain: number }> = {};
    for (const item of fc.list || []) {
      const day = item.dt_txt.split(" ")[0];
      if (!byDay[day]) byDay[day] = { temps: [], rain: 0 };
      byDay[day].temps.push(item.main.temp);
      byDay[day].rain += item.rain?.["3h"] || 0;
    }
    const days = Object.entries(byDay)
      .slice(0, 7)
      .map(([d, v], i) => {
        const temp = Math.round(
          v.temps.reduce((a, b) => a + b, 0) / v.temps.length
        );
        const rainPct = Math.min(100, Math.round(v.rain * 10));
        const advice =
          rainPct > 60
            ? "বৃষ্টি হবে — সেচ লাগবে না"
            : rainPct > 25
            ? "অল্প সেচ দিন"
            : "পূর্ণ সেচ দিন";
        return { d: i === 0 ? "আজ" : `দিন ${i + 1}`, temp, rain: rainPct, advice };
      });

    return NextResponse.json({
      city,
      days,
      summary: "আবহাওয়া অনুযায়ী সেচের পরিকল্পনা করুন — বৃষ্টির দিনে সেচ বন্ধ রাখুন।",
    });
  } catch {
    return NextResponse.json(demo());
  }
}
