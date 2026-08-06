import { NextRequest, NextResponse } from "next/server";
import { uploadImage } from "@/lib/cloudinary";
import { getVisionCompletion, getMockDiagnosisResponse, isAiMockMode } from "@/lib/anthropic";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { imageBase64, mediaType, symptoms, farmerId } = await req.json();

    if (!imageBase64) {
      return NextResponse.json({ error: "Image is required" }, { status: 400 });
    }

    // 1. Upload to Cloudinary
    const imageUrl = await uploadImage(imageBase64, mediaType || "image/jpeg");

    let diagnosisResult;

    if (isAiMockMode) {
      diagnosisResult = getMockDiagnosisResponse(symptoms || "");
    } else {
      const prompt = `এই ছবিটি বিশ্লেষণ করুন এবং শুধুমাত্র JSON ফরম্যাটে উত্তর দিন:
{
  "crop_name": "ছবিতে যে ফসল দেখা যাচ্ছে তার বাংলা নাম - শুধুমাত্র এগুলো থেকে বেছে নিন: ধান, আলু, গম, বেগুন, টমেটো, অন্যান্য",
  "disease_name": "রোগের নাম বাংলায়",
  "severity": "healthy|mild|moderate|severe",
  "confidence": 85,
  "treatment": "চিকিৎসার ধাপসমূহ বাংলায়",
  "medicine_name": "বাংলাদেশে পাওয়া যায় এমন ওষুধের নাম",
  "medicine_dosage": "মাত্রা ও প্রয়োগ পদ্ধতি",
  "fertilizer_needed": "প্রয়োজনীয় সারের নাম (যদি থাকে)",
  "key": "leaf_spot|blight|pest_aphid|healthy"
}`;

      const contentText = await getVisionCompletion(imageBase64, mediaType || "image/jpeg", prompt);
      
      const jsonStart = contentText.indexOf("{");
      const jsonEnd = contentText.lastIndexOf("}") + 1;
      
      if (jsonStart !== -1 && jsonEnd !== -1) {
        const rawJson = contentText.slice(jsonStart, jsonEnd);
        diagnosisResult = JSON.parse(rawJson);
      } else {
        throw new Error("Could not parse JSON from vision response");
      }
    }

    return NextResponse.json({
      imageUrl,
      ...diagnosisResult,
    });
  } catch (error: any) {
    console.error("Diagnosis API Error:", error);
    return NextResponse.json(
      { error: "রোগ নির্ণয় করা যায়নি। দয়া করে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
