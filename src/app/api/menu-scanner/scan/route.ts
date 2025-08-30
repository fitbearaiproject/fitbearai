// src/app/api/menu-scanner/scan/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { gemini } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json();
    const image = body?.image; // { data: base64, mime }
    if (!image?.data) return NextResponse.json({ error: "missing_image" }, { status: 400 });

    const { data: profile } = await sb
      .from("profiles")
      .select("diet, jain, conditions, targets, gender, activity_level, bps_notes, locale")
      .eq("user_id", user.id)
      .maybeSingle();

    const genai = gemini();
    const model = genai.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-2.5-flash" });

    const sys =
`You are a Menu Scanner for an Indian-first nutrition app. Always reply in **English only**.
Use the user's BPS profile (diet type, Jain flag, conditions, and targets) to rank dishes from a menu photo.
Output strict JSON:
{
  "model":"name",
  "prefs": { "diet":"...", "jain":boolean, "conditions":[...] },
  "results":{
    "picks":[ { "name":"", "protein":"low|medium|high", "tags":[...], "score": number, "reason":"", "serving":"", "kcal": number, "protein_g": number, "carbs_g": number, "fat_g": number, "pair_with":["..."] } ],
    "alternates":[ ... same shape ... ],
    "avoid":[ { "name":"", "reason":"", "tags":[...], "score": number } ]
  }
}`;

    const prompt =
`USER CONTEXT (JSON):
${JSON.stringify({
  profile: profile || {},
  date: new Date().toISOString().slice(0,10),
})}

TASK:
1) Read the menu from the image.
2) Normalize dish names (keep Indian names as-is where possible).
3) Apply diet filters (Vegetarian / Ovo-Vegetarian / Pescatarian / Non-Vegetarian / Vegan as applicable).
4) Consider conditions (e.g., diabetes, hypertension); penalize high-sugar, high-sodium when not suitable.
5) Choose at least 2 alternates even if only one strong pick exists.
6) Return calories/macros as *sensible estimates* per suggested serving, and simple pairings (e.g., "roti", "plain dahi").

IMAGE BELOW.`;

    const result = await model.generateContent([
      { text: sys },
      { text: prompt },
      {
        inlineData: {
          data: image.data.replace(/^data:.*;base64,/, ""),
          mimeType: image.mime || "image/jpeg",
        },
      }
    ] as any);

    const text = result.response.text();
    // Attempt to parse JSON safely
    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    let payload: any = null;
    if (jsonStart >= 0 && jsonEnd > jsonStart) {
      try {
        payload = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
      } catch {}
    }
    if (!payload?.results) {
      return NextResponse.json({ error: "parse_failed", raw: text }, { status: 500 });
    }
    // Fallbacks
    payload.results.picks = payload.results.picks || [];
    payload.results.alternates = payload.results.alternates || [];
    payload.results.avoid = payload.results.avoid || [];
    if (payload.results.alternates.length === 0 && payload.results.picks.length >= 1) {
      payload.results.alternates = payload.results.picks.slice(1, 3);
    }

    // Stamp model name for UI
    payload.model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    return NextResponse.json(payload);
  } catch (e: any) {
    if (String(e?.message || "").includes("429")) {
      return NextResponse.json({ error: "Gemini is busy. Please retry in a moment." }, { status: 429 });
    }
    console.error("menu-scan", e);
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}
