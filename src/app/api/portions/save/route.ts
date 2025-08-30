// src/app/api/portions/save/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json();
    const catalog_key = String(body?.catalog_key || "").trim();
    const serving = String(body?.serving || "").trim();
    const grams = body?.grams ?? null;
    const ml = body?.ml ?? null;

    if (!catalog_key || !serving) {
      return NextResponse.json({ error: "catalog_key and serving required" }, { status: 400 });
    }

    // upsert by (user_id, catalog_key)
    const { error } = await sb
      .from("user_portion_overrides")
      .upsert({
        user_id: user.id,
        catalog_key,
        serving,
        grams,
        ml,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,catalog_key" });

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("portions/save error:", e);
    return NextResponse.json({ error: e?.message ?? "server_error" }, { status: 500 });
  }
}



