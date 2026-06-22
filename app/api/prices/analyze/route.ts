import { NextRequest, NextResponse } from "next/server";
import { anthropic, CHAT_MODEL, isAiMockMode } from "@/lib/anthropic";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { cropName, trendData } = await req.json();

    if (!cropName || !trendData) {
      return NextResponse.json({ error: "Missing crop details or trend data" }, { status: 400 });
    }

    const prompt = `ফসল: ${cropName}, গত ৭ দিনের দাম: ${JSON.stringify(trendData)}। 
বাজার পরিস্থিতি বিশ্লেষণ করুন এবং কৃষককে বাংলায় পরামর্শ দিন (২-৩ বাক্যে)।`;

    let analysis = "";

    if (isAiMockMode) {
      if (cropName === "ধান") {
        analysis = "বর্তমানে উত্তরবঙ্গে নতুন ধান কাটার কারণে সরবরাহ বেড়েছে, তবে চাহিদা বেশি থাকায় দাম স্থিতিশীল রয়েছে। আগামী ২ সপ্তাহে দাম মণপ্রতি আরও ৩০-৫০ টাকা বৃদ্ধি পাওয়ার সম্ভাবনা রয়েছে। তাই এখন স্টক করে এক সপ্তাহ পরে বিক্রি করাই বুদ্ধিমানের কাজ হবে।";
      } else if (cropName === "আলু") {
        analysis = "হিমাগারগুলোতে আলুর মজুদ বাড়ার কারণে স্থানীয় বাজারে দাম কিছুটা কমছে। তবে ঢাকার পাইকারি বাজারগুলোতে এখনও ভালো দাম পাওয়া যাচ্ছে। ক্ষতি এড়াতে ঢাকার আড়তে সরাসরি আজই বিক্রি করুন।";
      } else {
        analysis = `বর্তমানে ${cropName} এর বাজার চাহিদা মোটামুটি স্থিতিশীল। আগামী ৭ দিনে দামে তেমন কোনো বড় পরিবর্তনের সম্ভাবনা নেই। তাই স্থানীয় হাটে সরাসরি খুচরা মূল্যে বিক্রি করতে পারেন।`;
      }
    } else {
      const response = await anthropic!.messages.create({
        model: CHAT_MODEL,
        max_tokens: 300,
        messages: [{ role: "user", content: prompt }],
      });

      const textBlock = response.content?.find((c: any) => c.type === "text");
      if (textBlock && textBlock.type === "text") {
        analysis = textBlock.text;
      } else {
        analysis = "বাজার দর বিশ্লেষণ করা যাচ্ছে না। দয়া করে পরে আবার চেষ্টা করুন।";
      }
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Prices Analyze API Error:", error);
    return NextResponse.json({ error: "Failed to analyze crop prices" }, { status: 500 });
  }
}
