// src/app/api/meals/recent-photos/route.ts
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await sb
    .from("meal_logs")
    .select("id, meal_time, dish_name, kcal, protein_g, carbs_g, fat_g, image_url")
    .eq("user_id", user.id)
    .not("image_url", "is", null)
    .order("meal_time", { ascending: false })
    .limit(5);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}



