// src/app/api/settings/targets/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));

    // Accept numeric or empty; coerce to number or undefined
    const clean = (v: any) => {
      if (v === null || v === undefined || v === "") return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const patch: any = {
      kcal: clean(body.kcal),
      protein_min: clean(body.protein_min),
      fibre_g: clean(body.fibre_g),
      sodium_mg: clean(body.sodium_mg),
      sugar_g: clean(body.sugar_g),
    };

    // Remove undefined keys so we only set what user provided
    Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);

    // Merge into profiles.targets JSON
    const { data, error } = await sb.rpc("merge_profile_targets", {
      p_user_id: user.id,
      p_targets_patch: patch,
    });

    if (error) throw error;
    return NextResponse.json({ ok: true, targets: data });
  } catch (e: any) {
    console.error("settings/targets error:", e);
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}



