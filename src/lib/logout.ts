// src/lib/logout.ts
"use client";
import { supabaseBrowser } from "@/lib/supabase/browser";

export async function appLogout() {
  const sb = supabaseBrowser();
  await sb.auth.signOut();
  window.location.href = "/";
}



