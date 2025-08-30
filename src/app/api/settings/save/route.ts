// src/app/api/settings/save/route.ts
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const diet_type = String(body?.diet_type || "Omnivore");
  const jain = !!body?.jain;
  const halal = !!body?.halal;

  const { data: existing, error: e1 } = await sb
    .from("profiles")
    .select("prefs")
    .eq("user_id", user.id)
    .maybeSingle();

  if (e1) return NextResponse.json({ error: e1.message }, { status: 500 });

  const prefs = Object.assign({}, (existing?.prefs as any) || {}, { jain, halal });

  const { error } = await sb
    .from("profiles")
    .update({ diet_type, prefs })
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}



