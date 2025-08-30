import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { gemini } from "@/lib/gemini";

const SYSTEM = `
You are Coach C, an empathetic Indian health, fitness, and nutrition coach.
- Personalize using the user's BPS profile and daily targets if available.
- Prefer Indian dishes and practical swaps (tawa vs butter, dal without tadka, grilled vs fried).
- Quantify portions in Indian units (katori, roti count/diameter, ladle).
- No markdown symbols like **stars** or formatting cues in TTS text; output clean sentences.
- Always respond in English only (never use Hindi, Hinglish, or other languages).; stay supportive, concise, actionable; suggest small wins.
- Do not output code-like characters or formatting artifacts.
- Safety: general info only; do not diagnose or prescribe. For severe symptoms, suggest speaking to a clinician.
`;

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "missing message" }, { status: 400 });
    }

    const { data: profile } = await sb
      .from("profiles")
      .select("display_name, height_cm, weight_kg, activity_level, prefs, locale")
      .eq("user_id", user.id)
      .maybeSingle();

    const context = {
      user_email: user.email,
      profile: profile ?? null,
      today_iso: new Date().toISOString().slice(0, 10),
    };

    const genai = gemini();
    const model = genai.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt =
      `${SYSTEM}\n\n` +
      `User Context (JSON): ${JSON.stringify(context)}\n\n` +
      `User: ${message}\n` +
      `Assistant (concise, actionable, India-aware):`;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    return NextResponse.json({ reply });
  } catch (err: any) {
    console.error("coach/chat error:", err);
    return NextResponse.json({ error: err?.message ?? "server_error" }, { status: 500 });
  }
}



