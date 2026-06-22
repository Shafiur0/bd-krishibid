import { NextRequest, NextResponse } from "next/server";
import { mockDb } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { 
      farmerId, 
      officerId, 
      slotTime, 
      fee, 
      cropImage, 
      diseaseName, 
      symptoms,
      severity,
      treatment,
      aiMedicineName,
      aiMedicineDosage,
      fertilizerNeeded,
      confidenceScore
    } = await req.json();

    if (!farmerId || !officerId || !slotTime || !fee) {
      return NextResponse.json({ error: "Missing required booking details" }, { status: 400 });
    }

    // Create the booking
    const booking = await mockDb.createConsultation({
      farmer_id: farmerId,
      officer_id: officerId,
      slot_time: slotTime,
      fee: Number(fee),
      crop_image: cropImage || undefined,
      disease_name: diseaseName || undefined,
      symptoms: symptoms || undefined,
      severity: severity || undefined,
      treatment: treatment || undefined,
      ai_medicine_name: aiMedicineName || undefined,
      ai_medicine_dosage: aiMedicineDosage || undefined,
      fertilizer_needed: fertilizerNeeded || undefined,
      confidence_score: confidenceScore ? Number(confidenceScore) : undefined,
    });

    // Mock payment completed instantly
    const paymentRef = "BKASH-" + Math.random().toString(36).substr(2, 9).toUpperCase();
    const updatedBooking = await mockDb.updateConsultation(booking.id, {
      status: "paid",
      payment_ref: paymentRef,
    });

    // Mock SMS notification log
    console.log(`[SMS NOTIFICATION] SMS successfully sent to farmer (ID: ${farmerId}). Message: "আপনার কৃষি কর্মকর্তা বুকিং নিশ্চিত হয়েছে। স্লট সময়: ${slotTime}. পেমেন্ট রেফারেন্স: ${paymentRef}."`);

    return NextResponse.json({
      success: true,
      booking: updatedBooking,
    });
  } catch (error) {
    console.error("POST Consultations API Error:", error);
    return NextResponse.json({ error: "Failed to book slot" }, { status: 500 });
  }
}
