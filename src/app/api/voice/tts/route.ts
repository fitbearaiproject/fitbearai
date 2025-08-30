// src/app/api/voice/tts/route.ts
import { NextRequest, NextResponse } from "next/server";

function sanitize(text: string): string {
  // Strip code blocks, JSON, markdown, asterisks, backticks, <> etc.
  let t = text
    .replace(/```[\s\S]*?```/g, " ")        // code fences
    .replace(/`[^`]*`/g, " ")               // inline code
    .replace(/[*_#>\[\]()~]/g, " ")         // md punctuation
    .replace(/\s{2,}/g, " ")
    .trim();

  // Enforce English-only by removing common Indic scripts (Devanagari, Gurmukhi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam)
  t = t.replace(/[\u0900-\u0D7F]/g, "");
  return t || "Here is a brief answer.";
}

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();
    if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });

    const clean = sanitize(text);

    const key = process.env.DEEPGRAM_API_KEY;
    if (!key) return NextResponse.json({ error: "missing_deepgram_key" }, { status: 500 });

    // Deepgram TTS: Aura 2 Hermes English
    // Endpoint: POST /v1/speak?model=aura-2-hermes-en
    const dg = await fetch("https://api.deepgram.com/v1/speak?model=aura-2-hermes-en", {
      method: "POST",
      headers: {
        "Authorization": `Token ${key}`,
        "Content-Type": "application/json",
        // You can request audio/mpeg by Accept header or default
        "Accept": "audio/mpeg"
      },
      body: JSON.stringify({ text: clean })
    });

    if (!dg.ok) {
      const errTxt = await dg.text().catch(() => "");
      return new NextResponse(JSON.stringify({ error: `deepgram_tts_failed: ${errTxt}` }), { status: 500 });
    }

    const arrayBuf = await dg.arrayBuffer();
    return new NextResponse(Buffer.from(arrayBuf), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store"
      }
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}
