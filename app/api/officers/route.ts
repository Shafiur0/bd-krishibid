import { NextRequest, NextResponse } from "next/server";
import { mockDb } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const district = searchParams.get("district") || "";
    const specialty = searchParams.get("specialty") || "";

    const verifiedOnly = searchParams.get("verified") === "true";
    const profiles = await mockDb.getOfficerProfiles(verifiedOnly);

    // Filter by district or specialty
    let filtered = profiles;
    if (district) {
      filtered = filtered.filter((p) => p.district.toLowerCase().includes(district.toLowerCase()));
    }
    if (specialty) {
      filtered = filtered.filter((p) =>
        p.specialties.some((s) => s.toLowerCase().includes(specialty.toLowerCase()))
      );
    }

    return NextResponse.json(filtered);
  } catch (error) {
    console.error("GET Officers API Error:", error);
    return NextResponse.json({ error: "Failed to fetch officers list" }, { status: 500 });
  }
}
