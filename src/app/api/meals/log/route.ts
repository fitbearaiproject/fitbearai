// src/app/api/meals/log/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json();
    const dish_name = String(body?.dish_name || "").trim();
    const source = String(body?.source || "menu");
    const meal_time = body?.meal_time ? new Date(body.meal_time).toISOString() : new Date().toISOString();

    if (!dish_name) {
      return NextResponse.json({ error: "dish_name required" }, { status: 400 });
    }

    const payload: Record<string, any> = {
      user_id: user.id,
      dish_name,
      source,
      meal_time,
      quantity: body?.quantity ?? 1,
      unit: body?.unit ?? "serving",
      notes: body?.notes ?? null,
      kcal: body?.kcal ?? null,
      protein_g: body?.protein_g ?? null,
      carbs_g: body?.carbs_g ?? null,
      fat_g: body?.fat_g ?? null,
      image_url: body?.image_url ?? null,  // keep photo URL
    };

    const { error } = await sb.from("meal_logs").insert(payload);
    if (error) {
      // Unique violation (duplicate same-day log) is Postgres 23505
      if ((error as any).code === "23505") {
        return NextResponse.json({ error: "You’ve already logged this dish today." }, { status: 400 });
      }
      throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("meals/log error:", err);
    return NextResponse.json({ error: err?.message ?? "server_error" }, { status: 500 });
  }
}



