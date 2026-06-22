import { NextRequest, NextResponse } from "next/server";
import { getChatCompletion, SYSTEM_PROMPT } from "@/lib/anthropic";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { messages, systemPrompt } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "Invalid messages format" }, { status: 400 });
    }

    const conversationHistory = messages.map((m: any) => ({
      role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
      content: m.content,
    }));

    const reply = await getChatCompletion(conversationHistory, systemPrompt || SYSTEM_PROMPT);

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error("AgriGPT API Error:", error);
    return NextResponse.json(
      { error: "এআই সার্ভার কাজ করছে না। অনুগ্রহ করে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
