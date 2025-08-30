// src/lib/targets.ts
type Profile = {
  height_cm?: number | null;
  weight_kg?: number | null;
  activity_level?: string | null; // "sedentary" | "light" | "moderate" | "active" | "athlete"
  prefs?: any | null;
};

export function estimateTargets(p: Profile) {
  const w = Number(p?.weight_kg) || 70;
  const h = Number(p?.height_cm) || 170;
  // If no age/sex, use a neutral rough estimate (Mifflin-St Jeor style fallback)
  const bmr = 10 * w + 6.25 * h - 5 * 30; // assume 30y
  const act = String(p?.activity_level || "light").toLowerCase();
  const mult =
    act.includes("athlete") ? 1.9 :
    act.includes("active") ? 1.7 :
    act.includes("moderate") ? 1.55 :
    act.includes("light") ? 1.375 : 1.2;
  const tdee = Math.round(bmr * mult);
  // protein: 1.6 g/kg default (flexible, safe for general fitness)
  const proteinGoal = Math.round(w * 1.6);
  // simple macro guide
  const carbsGoal = Math.round((0.45 * tdee) / 4);
  const fatGoal = Math.round((0.30 * tdee) / 9);
  return { tdee, proteinGoal, carbsGoal, fatGoal };
}



