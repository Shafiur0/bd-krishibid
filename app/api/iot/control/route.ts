import { NextRequest, NextResponse } from "next/server";
import { updateIotControl } from "@/lib/iot";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { pump, aux, mode, threshold } = body;

    const updates: Parameters<typeof updateIotControl>[0] = {};
    if (pump !== undefined) updates.pump = !!pump;
    if (aux !== undefined) updates.aux = !!aux;
    if (mode !== undefined) updates.mode = mode;
    if (threshold !== undefined) updates.threshold = Number(threshold);

    const updatedState = await updateIotControl(updates);
    return NextResponse.json(updatedState);
  } catch (error) {
    console.error("POST /api/iot/control error:", error);
    return NextResponse.json({ error: "Failed to update IoT control state" }, { status: 500 });
  }
}
