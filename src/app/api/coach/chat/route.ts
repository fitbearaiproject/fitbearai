// src/app/api/coach/chat/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { gemini } from "@/lib/gemini";

const SYSTEM = `
You are Coach C, an empathetic, Indian-first health and nutrition guide.
- Reply concisely in English only.
- Personalize using user profile: diet_type (vegetarian, ovo_vegetarian, eggetarian, pescatarian, vegan, jain, non_vegetarian), gender, activity_level, conditions, bps_notes, targets.
- Prefer Indian foods, realistic swaps, portioning in Indian units.
- Respect conditions (e.g., diabetes → low GI swaps; hypertension → sodium guidance).
- Never prescribe; for serious symptoms recommend a clinician.
- Return both plain text guidance and foods[] JSON with kcal/macros/flags.
`;

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "missing message" }, { status: 400 });
    }

    const { data: profile } = await sb
      .from("profiles")
      .select("display_name, diet_type, gender, activity_level, conditions, targets, bps_notes")
      .eq("user_id", user.id)
      .maybeSingle();

    const context = {
      user_email: user.email,
      profile: profile ?? null,
      today_iso: new Date().toISOString().slice(0, 10),
    };

    const genai = gemini();
    const model = genai.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
${SYSTEM}

User context (JSON):
${JSON.stringify(context)}

User: ${message}

Respond with JSON:
{
  "reply": "plain English guidance text",
  "foods": [
    { "name": "Paneer Bhurji", "kcal": 250, "protein_g": 18, "carbs_g": 6, "fat_g": 12, "flags": ["vegetarian","high protein"] }
  ]
}
`;

    const result = await model.generateContent(prompt);
    let parsed: any;
    try {
      parsed = JSON.parse(result.response.text());
    } catch {
      parsed = { reply: result.response.text(), foods: [] };
    }
    return NextResponse.json(parsed);
  } catch (err: any) {
    console.error("coach/chat error:", err);
    return NextResponse.json({ error: err?.message ?? "server_error" }, { status: 500 });
  }
}



