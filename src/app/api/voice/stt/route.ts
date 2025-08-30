// src/app/api/voice/stt/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs"; // ensure node (streams)

export async function POST(req: NextRequest) {
  try {
    const key = process.env.DEEPGRAM_API_KEY;
    if (!key) return NextResponse.json({ error: "missing_deepgram_key" }, { status: 500 });

    // Accept raw audio (webm/ogg) as the body and forward to Deepgram Transcribe with multi-language (Nova-3)
    const contentType = req.headers.get("content-type") || "audio/webm";
    const audio = Buffer.from(await req.arrayBuffer());

    const url = "https://api.deepgram.com/v1/listen?model=nova-3&language=multi&smart_format=true&punctuate=true";
    const dg = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Token ${key}`,
        "Content-Type": contentType,
        "Accept": "application/json",
      },
      body: audio
    });

    const json = await dg.json();
    if (!dg.ok) {
      return NextResponse.json({ error: json?.err || "stt_failed", raw: json }, { status: 500 });
    }

    // Normalize output (Deepgram JSON can vary)
    const transcript =
      json?.results?.channels?.[0]?.alternatives?.[0]?.transcript ||
      json?.results?.utterances?.map((u: any) => u.transcript).join(" ") ||
      "";

    return NextResponse.json({ text: transcript || "" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}
