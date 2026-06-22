import { NextRequest, NextResponse } from "next/server";
import { anthropic, CHAT_MODEL, isAiMockMode } from "@/lib/anthropic";

export const dynamic = "force-dynamic";

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY || "";

const MOCK_WEATHER = [
  { day: "সোম", temp: 31, condition: "রৌদ্রোজ্জ্বল", icon: "sunny", rainProb: 10 },
  { day: "মঙ্গল", temp: 30, condition: "আংশিক মেঘলা", icon: "cloudy", rainProb: 20 },
  { day: "বুধ", temp: 29, condition: "বজ্রবৃষ্টি", icon: "rainy", rainProb: 80 },
  { day: "বৃহ", temp: 28, condition: "ভারী বৃষ্টি", icon: "rainy", rainProb: 90 },
  { day: "শুক্র", temp: 30, condition: "মেঘলা", icon: "cloudy", rainProb: 30 },
  { day: "শনি", temp: 32, condition: "রৌদ্রোজ্জ্বল", icon: "sunny", rainProb: 15 },
  { day: "রবি", temp: 31, condition: "রৌদ্রোজ্জ্বল", icon: "sunny", rainProb: 10 },
];

export async function POST(req: NextRequest) {
  try {
    const { cropType, area, soilType, moisture, district } = await req.json();

    if (!cropType || !area || !soilType || moisture === undefined) {
      return NextResponse.json({ error: "Missing irrigation parameters" }, { status: 400 });
    }

    let weatherSummary = "আগামী ৩ দিন রৌদ্রোজ্জ্বল, এরপরের ২ দিন বজ্রসহ বৃষ্টির সম্ভাবনা রয়েছে (তাপমাত্রা ২৯°-৩২° সে.)।";
    let forecastList = MOCK_WEATHER;

    if (OPENWEATHER_API_KEY && district) {
      try {
        const weatherRes = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(district)},BD&appid=${OPENWEATHER_API_KEY}&units=metric&lang=bn`
        );
        if (weatherRes.ok) {
          const data = await weatherRes.json();
          const list = data.list || [];
          const temps = list.slice(0, 8).map((item: any) => item.main.temp);
          const minTemp = Math.min(...temps).toFixed(0);
          const maxTemp = Math.max(...temps).toFixed(0);
          const desc = list[0]?.weather[0]?.description || "আংশিক মেঘলা";
          
          weatherSummary = `আজকের তাপমাত্রা ${minTemp}°-${maxTemp}° সে. এবং আকাশ ${desc}। আগামী ৭ দিন বৃষ্টিপাতের সম্ভাবনা রয়েছে।`;
          
          forecastList = list.filter((_: any, idx: number) => idx % 8 === 0).map((item: any) => {
            const days = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহ", "শুক্র", "শনি"];
            const date = new Date(item.dt * 1000);
            const dayName = days[date.getDay()];
            
            const cond = item.weather[0]?.description || "মেঘলা";
            let icon = "cloudy";
            if (cond.includes("বৃষ্টি") || cond.includes("মেঘ") || cond.includes("বাদল")) icon = "rainy";
            if (cond.includes("রোদ") || cond.includes("পরিষ্কার") || cond.includes("কিনন")) icon = "sunny";

            return {
              day: dayName,
              temp: Math.round(item.main.temp),
              condition: cond,
              icon,
              rainProb: Math.round((item.pop || 0.2) * 100),
            };
          });
        }
      } catch (err) {
        console.warn("Weather API failed, using mock data:", err);
      }
    }

    const prompt = `
ফসল: ${cropType}, জমি: ${area} বিঘা, মাটি: ${soilType}, মাটির আর্দ্রতা: ${moisture}%
আগামী ৭ দিনের আবহাওয়া: ${weatherSummary}
সেচের পরামর্শ বাংলায় দিন: কখন, কতটুকু পানি, কোন পদ্ধতিতে।
`;

    let recommendation = "";

    if (isAiMockMode) {
      if (Number(moisture) < 30) {
        recommendation = `আপনার ${cropType} জমিতে (আয়তন: ${area} বিঘা) মাটির আর্দ্রতা খুবই কম (${moisture}%)। মাটি বর্তমানে শুষ্ক।\n\nপরামর্শ:\n১. আগামী ২ দিনের মধ্যে সেচ প্রদান করুন।\n২. আগামী বুধ-বৃহস্পতিবার বজ্রবৃষ্টির সম্ভাবনা রয়েছে (${forecastList[2].rainProb}% সম্ভাবনা), তাই অতিরিক্ত জল জমা এড়াতে নালা কেটে নিষ্কাশন নিশ্চিত রাখুন।\n৩. বেসিন পদ্ধতিতে সেচ দিন।`;
      } else if (Number(moisture) < 60) {
        recommendation = `আপনার ${cropType} জমিতে (আয়তন: ${area} বিঘা) মাটির আর্দ্রতা স্বাভাবিক (${moisture}%)।\n\nপরামর্শ:\n১. অতিরিক্ত কৃত্রিম সেচ দেওয়ার প্রয়োজন নেই।\n২. আগামী ৪ ও ৫ দিন বৃষ্টিপাতের পূর্বাভাস রয়েছে। তাই বৃষ্টি শেষে প্রয়োজনবোধে মাটি নিড়ানি দিয়ে আলগা করে দিন।`;
      } else {
        recommendation = `আপনার ${cropType} জমিতে মাটির আর্দ্রতা অনেক বেশি (${moisture}%)।\n\nপরামর্শ:\n১. একেবারেই সেচ দিবেন না।\n২. জল নিষ্কাশনের ভালো ব্যবস্থা রাখুন যেন নালা পরিষ্কার থাকে ও অতিরিক্ত জল সহজেই নেমে যায়।`;
      }
    } else {
      const response = await anthropic!.messages.create({
        model: CHAT_MODEL,
        max_tokens: 500,
        messages: [{ role: "user", content: prompt }],
      });

      const textBlock = response.content?.find((c: any) => c.type === "text");
      if (textBlock && textBlock.type === "text") {
        recommendation = textBlock.text;
      } else {
        recommendation = "সেচ পরামর্শ তৈরি করা যাচ্ছে না। দয়া করে পরে আবার চেষ্টা করুন।";
      }
    }

    return NextResponse.json({
      forecast: forecastList,
      recommendation,
    });
  } catch (error) {
    console.error("Irrigation Route Error:", error);
    return NextResponse.json({ error: "Failed to generate irrigation advice" }, { status: 500 });
  }
}
