// src/lib/embeddings.ts
import { gemini } from "@/lib/gemini";

// Return a 768-dim embedding using text-embedding-004
export async function embedText(text: string): Promise<number[]> {
  const client = gemini();
  const res: any = await (client as any).embedContent({
    model: "text-embedding-004",
    content: { parts: [{ text }] },
    taskType: "RETRIEVAL_QUERY",
    outputDimensionality: 768
  });
  // SDKs differ slightly; normalize shape
  const values =
    res?.embedding?.values ||
    res?.embeddings?.[0]?.values ||
    res?.data?.[0]?.embedding;
  if (!values || !Array.isArray(values)) throw new Error("embed failed");
  return values as number[];
}



