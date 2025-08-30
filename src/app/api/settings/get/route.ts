// src/app/api/settings/get/route.ts
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await sb
    .from("profiles")
    .select("diet_type, prefs, targets")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const prefs = (data?.prefs as any) || {};
  return NextResponse.json({
    diet_type: data?.diet_type ?? "Omnivore",
    jain: !!prefs.jain,
    halal: !!prefs.halal,
    targets: data?.targets || {},
  });
}



