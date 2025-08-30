// src/lib/tts.ts
export function stripMarkdown(md: string): string {
  if (!md) return "";
  return md
    .replace(/\r/g, " ")
    .replace(/\*\*/g, "")                 // **bold**
    .replace(/[_`>#-]/g, "")              // misc md symbols
    .replace(/\* /g, "")                  // bullet stars at line starts
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")   // [text](url) -> text
    .replace(/\n{2,}/g, "\n")             // collapse extra newlines
    .replace(/\n/g, " ")                  // single line for TTS
    .trim();
}



