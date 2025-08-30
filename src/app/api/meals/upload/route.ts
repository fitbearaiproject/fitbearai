// src/app/api/meals/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const contentType = req.headers.get("content-type") || "";
    let buf: Buffer | null = null;
    let mime = "image/jpeg";
    let ext = "jpg";

    if (contentType.includes("application/json")) {
      const body = await req.json();
      const b64 = String(body?.image?.data || "");
      mime = String(body?.image?.mime || "image/jpeg");
      if (!b64.startsWith("data:")) {
        // raw base64
        buf = Buffer.from(b64.replace(/^data:.*;base64,/, ""), "base64");
      } else {
        buf = Buffer.from(b64.split(",")[1] || "", "base64");
      }
    } else if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file") as File | null;
      if (!file) return NextResponse.json({ error: "file_missing" }, { status: 400 });
      mime = file.type || "image/jpeg";
      const arr = await file.arrayBuffer();
      buf = Buffer.from(arr);
    } else {
      return NextResponse.json({ error: "unsupported_content_type" }, { status: 400 });
    }

    if (!buf || buf.length === 0) {
      return NextResponse.json({ error: "empty_image" }, { status: 400 });
    }

    if (mime.includes("png")) ext = "png";
    else if (mime.includes("webp")) ext = "webp";
    else if (mime.includes("jpeg") || mime.includes("jpg")) ext = "jpg";

    const path = `${user.id}/${Date.now()}.${ext}`;

    const { error: upErr } = await sb.storage.from("meal-photos").upload(path, buf, {
      contentType: mime,
      upsert: false
    });
    if (upErr) throw upErr;

    const { data: pub } = sb.storage.from("meal-photos").getPublicUrl(path);

    return NextResponse.json({ url: pub.publicUrl, path });
  } catch (e: any) {
    console.error("meals/upload", e);
    return NextResponse.json({ error: e.message || "server_error" }, { status: 500 });
  }
}
