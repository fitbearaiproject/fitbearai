// src/lib/gemini.ts
import { GoogleGenerativeAI } from "@google/generative-ai";

export function gemini() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Missing GEMINI_API_KEY");
  return new GoogleGenerativeAI(key);
}

// Optional helper if you want retries in routes (copy pattern into routes as needed)
export async function genWithRetry<T>(fn: ()=>Promise<T>) {
  let lastErr: any = null;
  const tries = [0, 800, 1600]; // ms
  for (const t of tries) {
    if (t) await new Promise(r => setTimeout(r, t));
    try {
      return await fn();
    } catch (e: any) {
      if (String(e?.message || "").includes("429")) {
        lastErr = e;
        continue;
      }
      throw e;
    }
  }
  throw lastErr || new Error("gemini_busy");
}
