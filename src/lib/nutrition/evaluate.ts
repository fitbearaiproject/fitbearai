// src/lib/nutrition/evaluate.ts
import type { Targets } from "@/lib/profile/context";

export type MacroLine = {
  kcal?: number;
  macros?: { protein_g?: number; carbs_g?: number; fat_g?: number; fiber_g?: number; sugar_g?: number; sodium_mg?: number; };
};

export function flagsForItem(item: MacroLine, targets: Targets, userFlags: Record<string, any>): string[] {
  const out: string[] = [];
  const m = item?.macros || {};

  // Hypertension → flag high sodium
  if (userFlags?.hypertension) {
    if (typeof m.sodium_mg === "number") {
      const limit = targets?.sodium_mg ?? 2000;
      if (m.sodium_mg >= 0.3 * limit || m.sodium_mg >= 700) out.push("high sodium");
    } else {
      // unknown sodium — leave unflagged
    }
  }

  // Diabetes → flag added sugar and very high carbs
  if (userFlags?.diabetes) {
    if (typeof m.sugar_g === "number" && m.sugar_g > 10) out.push("high sugar");
    if (typeof m.carbs_g === "number" && m.carbs_g > 60) out.push("high carbs");
  }

  // Kidney → very high protein per dish may be a caution (rough heuristic)
  if (userFlags?.kidney && typeof m.protein_g === "number" && m.protein_g > 35) out.push("very high protein");

  // Baseline → low fibre helpful nudge
  if (typeof m.fiber_g === "number" && m.fiber_g < 3) out.push("low fibre");

  return Array.from(new Set(out));
}



