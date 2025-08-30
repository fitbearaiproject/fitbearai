// src/app/api/profile/portion/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user }, error: uerr } = await sb.auth.getUser();
    if (uerr) throw uerr;
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const { name, serving_unit, servings } = await req.json().catch(() => ({}));
    const dishName = String(name || "").trim();
    const unit = String(serving_unit || "serving").trim();
    const qty = Number(servings);

    if (!dishName) {
      return NextResponse.json({ error: "name_required" }, { status: 400 });
    }
    if (!isFinite(qty) || qty <= 0) {
      return NextResponse.json({ error: "invalid_servings" }, { status: 400 });
    }

    // Load existing portions JSON
    const { data: prof, error: perr } = await sb
      .from("profiles")
      .select("portions")
      .eq("user_id", user.id)
      .maybeSingle();

    if (perr) throw perr;

    const portions = (prof?.portions ?? {}) as Record<string, any>;
    portions[dishName] = {
      serving_unit: unit,
      servings: qty,
      updated_at: new Date().toISOString(),
    };

    const { error: uperr } = await sb
      .from("profiles")
      .update({ portions })
      .eq("user_id", user.id);

    if (uperr) {
      // Helpful hint if the column doesn't exist yet
      if (String(uperr.message || "").toLowerCase().includes("column") &&
          String(uperr.message || "").toLowerCase().includes("portions")) {
        return NextResponse.json({
          error: "missing_column",
          detail: "profiles.portions JSONB column is missing. Run: ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portions jsonb DEFAULT '{}'::jsonb;",
        }, { status: 500 });
      }
      throw uperr;
    }

    return NextResponse.json({ ok: true, saved: portions[dishName] });
  } catch (e: any) {
    console.error("profile/portion error:", e);
    return NextResponse.json({ error: e?.message || "server_error" }, { status: 500 });
  }
}



