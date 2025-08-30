// src/app/api/account/delete/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== "DELETE") {
      return NextResponse.json({ error: "confirmation_required" }, { status: 400 });
    }

    // Clean up storage files for this user
    const admin = supabaseAdmin();

    // list and delete under prefix user.id
    const { data: list, error: listErr } = await admin
      .storage.from("meal-photos")
      .list(user.id, { limit: 1000, offset: 0, search: "" });
    if (!listErr && list && list.length > 0) {
      const paths = list.map((f) => `${user.id}/${f.name}`);
      await admin.storage.from("meal-photos").remove(paths);
    }

    // Delete the user (will cascade if your tables reference auth.users ON DELETE CASCADE)
    const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
    if (delErr) throw delErr;

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("account/delete error:", e);
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}



