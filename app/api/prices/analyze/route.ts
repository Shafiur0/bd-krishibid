import { NextRequest, NextResponse } from "next/server";
import { getChatCompletion, isAiMockMode } from "@/lib/anthropic";

export const dynamic = "force-dynamic";

const SYSTEM_PROMPT_BN =
  "আপনি একজন অভিজ্ঞ কৃষি অর্থনীতিবিদ। ফসলের বাজার দরের গতিধারা বিশ্লেষণ করে বাংলায় সংক্ষিপ্ত ও সময়োপযোগী পরামর্শ প্রদান করুন।";

const SYSTEM_PROMPT_EN =
  "You are an experienced agricultural economist for Bangladesh. Analyse crop market price trends and give short, timely, practical advice in English.";

function buildPrompt(
  cropName: string,
  district: string,
  trendData: any,
  locale: "bn" | "en"
): string {
  const where = district
    ? locale === "en"
      ? ` in ${district} district`
      : ` (${district} জেলা)`
    : "";

  if (locale === "en") {
    return `Crop: ${cropName}${where}. Recorded price points (৳ per kg, oldest first): ${JSON.stringify(
      trendData
    )}.
Analyse this price movement and advise the farmer in 2-3 sentences on whether to sell now or wait.`;
  }

  return `ফসল: ${cropName}${where}। রেকর্ড করা দর (৳ প্রতি কেজি, পুরোনো থেকে নতুন): ${JSON.stringify(
    trendData
  )}।
এই দরের গতিধারা বিশ্লেষণ করুন এবং এখন বিক্রি করবেন নাকি অপেক্ষা করবেন সে বিষয়ে কৃষককে বাংলায় ২-৩ বাক্যে পরামর্শ দিন।`;
}

function mockAnalysis(cropName: string, locale: "bn" | "en"): string {
  if (locale === "en") {
    if (cropName === "ধান") {
      return "Supply has risen with the new harvest in the north, but steady demand is holding prices up. Rates may climb a little further over the next two weeks, so holding your stock for about a week is the smarter move.";
    }
    if (cropName === "আলু") {
      return "Cold-storage stocks are building, so local prices are easing slightly. Dhaka's wholesale markets are still paying well, so selling directly there today will limit your losses.";
    }
    return `Demand for ${cropName} is fairly steady at the moment and no large price swing is expected over the next week. Selling at retail in your local market is a reasonable choice.`;
  }

  if (cropName === "ধান") {
    return "বর্তমানে উত্তরবঙ্গে নতুন ধান কাটার কারণে সরবরাহ বেড়েছে, তবে চাহিদা বেশি থাকায় দাম স্থিতিশীল রয়েছে। আগামী ২ সপ্তাহে দাম মণপ্রতি আরও ৩০-৫০ টাকা বৃদ্ধি পাওয়ার সম্ভাবনা রয়েছে। তাই এখন স্টক করে এক সপ্তাহ পরে বিক্রি করাই বুদ্ধিমানের কাজ হবে।";
  }
  if (cropName === "আলু") {
    return "হিমাগারগুলোতে আলুর মজুদ বাড়ার কারণে স্থানীয় বাজারে দাম কিছুটা কমছে। তবে ঢাকার পাইকারি বাজারগুলোতে এখনও ভালো দাম পাওয়া যাচ্ছে। ক্ষতি এড়াতে ঢাকার আড়তে সরাসরি আজই বিক্রি করুন।";
  }
  return `বর্তমানে ${cropName} এর বাজার চাহিদা মোটামুটি স্থিতিশীল। আগামী ৭ দিনে দামে তেমন কোনো বড় পরিবর্তনের সম্ভাবনা নেই। তাই স্থানীয় হাটে সরাসরি খুচরা মূল্যে বিক্রি করতে পারেন।`;
}

export async function POST(req: NextRequest) {
  let activeLocale: "bn" | "en" = "bn";
  try {
    const { cropName, district, trendData, locale } = await req.json();
    activeLocale = locale === "en" ? "en" : "bn";

    if (!cropName || !trendData) {
      return NextResponse.json({ error: "Missing crop details or trend data" }, { status: 400 });
    }

    let analysis = "";

    if (isAiMockMode) {
      analysis = mockAnalysis(cropName, activeLocale);
    } else {
      analysis = await getChatCompletion(
        [
          {
            role: "user",
            content: buildPrompt(cropName, district || "", trendData, activeLocale),
          },
        ],
        activeLocale === "en" ? SYSTEM_PROMPT_EN : SYSTEM_PROMPT_BN,
        activeLocale
      );
      if (!analysis) {
        analysis = mockAnalysis(cropName, activeLocale);
      }
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Prices Analyze API Error:", error);
    return NextResponse.json(
      {
        error:
          activeLocale === "en"
            ? "Failed to analyse crop prices. Please try again."
            : "বাজার দর বিশ্লেষণ করা যাচ্ছে না। দয়া করে পরে আবার চেষ্টা করুন।",
      },
      { status: 500 }
    );
  }
}
