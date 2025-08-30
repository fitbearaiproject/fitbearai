// src/app/api/meals/recent/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "week";

  let from: string | null = null;
  let to: string = new Date().toISOString();

  if (range === "day") {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    from = d.toISOString();
  } else if (range === "week") {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    from = d.toISOString();
  } else if (range === "custom") {
    from = searchParams.get("from");
    to = searchParams.get("to") || to;
  }

  let query = sb.from("meal_logs").select("*").eq("user_id", user.id).order("meal_time", { ascending: false });
  if (from) query = query.gte("meal_time", from);
  if (to) query = query.lte("meal_time", to);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Aggregate totals
  const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  data.forEach((m: any) => {
    totals.kcal += m.kcal || 0;
    totals.protein += m.protein_g || 0;
    totals.carbs += m.carbs_g || 0;
    totals.fat += m.fat_g || 0;
  });

  return NextResponse.json({ data, totals });
}



