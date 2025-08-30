// src/app/api/meals/list/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { range = "day" } = await req.json().catch(() => ({ range: "day" as const }));
  const now = new Date();
  const since = new Date(now);
  if (range === "week") since.setDate(now.getDate() - 7);
  if (range === "month") since.setMonth(now.getMonth() - 1);

  const { data, error } = await sb
    .from("meal_logs")
    .select("*")
    .eq("user_id", user.id)
    .gte("meal_time", since.toISOString())
    .order("meal_time", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // totals
  const totals = (data || []).reduce((acc:any, r:any) => {
    acc.kcal += Number(r.kcal || 0);
    acc.protein_g += Number(r.protein_g || 0);
    acc.carbs_g += Number(r.carbs_g || 0);
    acc.fat_g += Number(r.fat_g || 0);
    return acc;
  }, { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });

  return NextResponse.json({ items: data, totals });
}



