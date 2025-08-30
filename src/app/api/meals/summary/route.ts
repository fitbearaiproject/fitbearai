// src/app/api/meals/summary/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

function toIsoStart(d: Date) {
  const x = new Date(d);
  x.setHours(0,0,0,0);
  return x.toISOString();
}
function toIsoEnd(d: Date) {
  const x = new Date(d);
  x.setHours(23,59,59,999);
  return x.toISOString();
}

export async function GET(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const startParam = searchParams.get("start"); // YYYY-MM-DD
    const endParam = searchParams.get("end");     // YYYY-MM-DD

    let startIso: string;
    let endIso: string;

    if (startParam && endParam) {
      const s = new Date(startParam + "T00:00:00");
      const e = new Date(endParam   + "T00:00:00");
      if (isNaN(s.getTime()) || isNaN(e.getTime())) {
        return NextResponse.json({ error: "invalid_date" }, { status: 400 });
      }
      startIso = toIsoStart(s);
      endIso = toIsoEnd(e);
    } else {
      // default: today
      const today = new Date();
      startIso = toIsoStart(today);
      endIso = toIsoEnd(today);
    }

    // Pull profile targets (if present)
    const { data: prof, error: profErr } = await sb
      .from("profiles")
      .select("targets")
      .eq("id", user.id)
      .maybeSingle();

    const targets = (prof?.targets ?? {}) as any;
    const proteinTarget = Number(targets?.protein_min) || null;
    const calorieBudget = Number(targets?.calorie_budget) || null;

    // Fetch logs within range
    const { data: rows, error } = await sb
      .from("meal_logs")
      .select("id, meal_time, dish_name, kcal, protein_g, carbs_g, fat_g, image_url")
      .eq("user_id", user.id)
      .gte("meal_time", startIso)
      .lte("meal_time", endIso)
      .order("meal_time", { ascending: false });

    if (error) throw error;

    // Totals
    const sum = (arr: any[], key: string) =>
      arr.reduce((t, r) => t + (Number.isFinite(+r[key]) ? +r[key] : 0), 0);

    const totals = {
      calories: Math.round(sum(rows || [], "kcal")),
      protein_g: Math.round(sum(rows || [], "protein_g")),
      carbs_g: Math.round(sum(rows || [], "carbs_g")),
      fat_g: Math.round(sum(rows || [], "fat_g")),
    };

    const progress = proteinTarget
      ? Math.max(0, Math.min(1, totals.protein_g / proteinTarget))
      : null;

    return NextResponse.json({
      range: { start: startIso, end: endIso },
      targets: { protein_min: proteinTarget, calorie_budget: calorieBudget },
      totals,
      progress,
      entries: rows || [],
    });
  } catch (e: any) {
    console.error("meals/summary error:", e);
    return NextResponse.json({ error: e?.message || "server_error" }, { status: 500 });
  }
}



