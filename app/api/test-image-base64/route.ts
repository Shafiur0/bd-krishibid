import { NextResponse } from "next/server";
import fs from "fs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const imagePath = "C:\\Users\\shafi\\.gemini\\antigravity-ide\\brain\\ff8fc1d4-9644-421f-b6e6-c98903cb7614\\test_infected_leaf_1782074278293.png";
    if (!fs.existsSync(imagePath)) {
      return NextResponse.json({ error: "Test image not found" }, { status: 404 });
    }

    const imageBuffer = fs.readFileSync(imagePath);
    const base64 = imageBuffer.toString("base64");

    return NextResponse.json({ base64 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
