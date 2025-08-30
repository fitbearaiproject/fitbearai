// src/app/api/coach/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getProfileContext, renderProfileHeader } from "@/lib/profile/context";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = body?.question || "";

    const pctx = await getProfileContext();
    const header = renderProfileHeader(pctx);

    const messages = [
      {
        role: "system",
        content: `You are Coach C — a practical, Indian-first fitness & nutrition coach.
Always reply in English, concise, warm, and actionable.
Respect the user’s profile, dietary filters, health conditions, and daily targets.
Use this profile context when scoring foods, suggesting meals, setting portions, and flagging nutrients:

${header}`,
      },
      { role: "user", content: question },
    ];

    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GOOGLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ contents: messages }),
    });

    if (!r.ok) throw new Error(await r.text());
    const data = await r.json();

    return NextResponse.json({ reply: data });
  } catch (e: any) {
    console.error("coach error:", e);
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}



