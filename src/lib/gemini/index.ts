// src/lib/gemini/index.ts
import { GoogleGenerativeAI } from "@google/generative-ai";

export function gemini() {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) {
    throw new Error("GOOGLE_API_KEY missing. Add it to .env.local and restart the dev server.");
  }
  return new GoogleGenerativeAI(key);
}



