// src/app/api/meal-scanner/analyze/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { gemini } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json();
    const image_url = String(body?.image_url || "");
    if (!image_url) return NextResponse.json({ error: "missing_image_url" }, { status: 400 });

    const { data: profile } = await sb
      .from("profiles")
      .select("diet, jain, conditions, targets, gender, activity_level, bps_notes, locale")
      .eq("user_id", user.id)
      .maybeSingle();

    const genai = gemini();
    const model = genai.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-2.5-flash" });

    const sys =
`You are a Meal Photo Analyzer for an Indian-first nutrition app. Always reply in English only.
Detect dishes in the photo URL, estimate portions, calories and macros, and propose logging items.
Output JSON:
{
  "items":[
    { "name":"", "serving":"", "kcal": number, "protein_g": number, "carbs_g": number, "fat_g": number, "tags":[...] }
  ],
  "notes":""
}`;

    const prompt =
`USER CONTEXT (JSON):
${JSON.stringify({
  profile: profile || {},
  date: new Date().toISOString().slice(0,10),
})}

TASK:
1) Identify dishes and portions from the photo.
2) Respect diet type and Jain flag; consider conditions (e.g., hypertension: flag high sodium).
3) Provide realistic calories & macros for each item; avoid overprecision.
4) Return at least one item.`;

    const result = await model.generateContent([
      { text: sys },
      { text: prompt },
      { imageUrl: image_url } as any
    ]);
    const text = result.response.text();

    const s = text.indexOf("{"), e = text.lastIndexOf("}");
    let payload: any = null;
    if (s >= 0 && e > s) {
      try { payload = JSON.parse(text.slice(s, e + 1)); } catch {}
    }
    if (!payload?.items || !Array.isArray(payload.items)) {
      return NextResponse.json({ error: "parse_failed", raw: text }, { status: 500 });
    }
    return NextResponse.json({ model: process.env.GEMINI_MODEL || "gemini-2.5-flash", ...payload });
  } catch (e: any) {
    if (String(e?.message || "").includes("429")) {
      return NextResponse.json({ error: "Gemini is busy. Please retry in a moment." }, { status: 429 });
    }
    console.error("meal-analyze", e);
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}
