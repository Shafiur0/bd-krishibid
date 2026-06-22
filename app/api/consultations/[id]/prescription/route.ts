import { NextRequest, NextResponse } from "next/server";
import { mockDb } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const consultationId = params.id;
    const { medicineName, dosage, productUrl, notes } = await req.json();

    if (!consultationId || !medicineName || !dosage) {
      return NextResponse.json({ error: "Missing prescription fields" }, { status: 400 });
    }

    // 1. Create prescription record
    const prescription = await mockDb.createPrescription({
      consultation_id: consultationId,
      medicine_name: medicineName,
      dosage,
      product_url: productUrl || `https://www.daraz.com.bd/catalog/?q=${encodeURIComponent(medicineName)}`,
      notes: notes || "",
    });

    // 2. Mark consultation as completed
    await mockDb.updateConsultation(consultationId, {
      status: "completed",
    });

    return NextResponse.json({
      success: true,
      prescription,
    });
  } catch (error) {
    console.error("Prescription API Error:", error);
    return NextResponse.json({ error: "Failed to submit prescription" }, { status: 500 });
  }
}
