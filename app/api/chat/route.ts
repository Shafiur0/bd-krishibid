import { NextRequest, NextResponse } from "next/server";
import { getChatCompletion, getSystemPrompt } from "@/lib/anthropic";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let activeLocale: "bn" | "en" = "bn";
  try {
    const { messages, systemPrompt, locale } = await req.json();
    activeLocale = locale === "en" ? "en" : "bn";

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "Invalid messages format" }, { status: 400 });
    }

    const conversationHistory = messages.map((m: any) => ({
      role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
      content: m.content,
    }));

    const reply = await getChatCompletion(
      conversationHistory,
      systemPrompt || getSystemPrompt(activeLocale),
      activeLocale
    );

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error("AgriGPT API Error:", error);
    return NextResponse.json(
      {
        error:
          activeLocale === "en"
            ? "The AI server is not responding. Please try again."
            : "এআই সার্ভার কাজ করছে না। অনুগ্রহ করে আবার চেষ্টা করুন।",
      },
      { status: 500 }
    );
  }
}
