// src/app/api/profile/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await sb
    .from("profiles")
    .select("display_name, height_cm, weight_kg, activity_level, diet, is_jain, is_halal, targets, flags")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ profile: data ?? null });
}

export async function PUT(req: NextRequest) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const patch: any = {};

  if (typeof body.display_name === "string") patch.display_name = body.display_name.trim();
  if (["sedentary","light","moderate","active","athlete"].includes(body.activity_level)) patch.activity_level = body.activity_level;
  if (typeof body.height_cm === "number") patch.height_cm = body.height_cm;
  if (typeof body.weight_kg === "number") patch.weight_kg = body.weight_kg;

  if (["omnivore","vegetarian","ovo_vegetarian","pescatarian","vegan"].includes(body.diet)) patch.diet = body.diet;
  if (typeof body.is_jain === "boolean") patch.is_jain = body.is_jain;
  if (typeof body.is_halal === "boolean") patch.is_halal = body.is_halal;

  if (body.targets && typeof body.targets === "object") patch.targets = body.targets;
  if (body.flags && typeof body.flags === "object") patch.flags = body.flags;

  const { error } = await sb
    .from("profiles")
    .update(patch)
    .eq("user_id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}



