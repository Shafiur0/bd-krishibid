import { NextRequest, NextResponse } from "next/server";
import { getIotState, updateIotSensorData } from "@/lib/iot";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getIotState();
    return NextResponse.json(state);
  } catch (error) {
    console.error("GET /api/iot error:", error);
    return NextResponse.json({ error: "Failed to fetch IoT state" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { moisture, temperature, humidity } = body;

    if (moisture === undefined || isNaN(Number(moisture))) {
      return NextResponse.json({ error: "Invalid or missing moisture level" }, { status: 400 });
    }

    const updatedState = await updateIotSensorData(
      Math.round(Number(moisture)),
      temperature !== undefined ? Number(temperature) : undefined,
      humidity !== undefined ? Number(humidity) : undefined
    );
    return NextResponse.json(updatedState);
  } catch (error) {
    console.error("POST /api/iot error:", error);
    return NextResponse.json({ error: "Failed to update IoT sensor data" }, { status: 500 });
  }
}
