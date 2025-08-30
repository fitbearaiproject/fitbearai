// src/lib/profile/context.ts
import { supabaseServer } from "@/lib/supabase/server";

export type Targets = {
  kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number;
  fiber_g?: number; sugar_g?: number; sodium_mg?: number;
};

export type ProfileContext = {
  diet_type: "omnivore"|"vegetarian"|"ovo_vegetarian"|"pescatarian"|"vegan";
  is_jain: boolean;
  is_halal: boolean;
  activity_level?: string | null;
  age_years?: number | null;
  sex?: "male"|"female"|"other" | null;
  sleep_hours?: number | null;
  stress_level?: "low"|"moderate"|"high" | null;
  allergies?: string[];
  cuisines?: string[];
  targets: Targets;
  flags: Record<string, any>;
};

export async function getProfileContext(): Promise<ProfileContext> {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error("unauthorized");

  const { data: p } = await sb
    .from("profiles")
    .select("diet, is_jain, is_halal, activity_level, age_years, sex, sleep_hours, stress_level, allergies, cuisines, targets, flags")
    .eq("user_id", user.id)
    .maybeSingle();

  const targets = (p?.targets ?? {}) as Targets;
  return {
    diet_type: (p?.diet ?? "omnivore") as ProfileContext["diet_type"],
    is_jain: !!p?.is_jain,
    is_halal: !!p?.is_halal,
    activity_level: p?.activity_level ?? null,
    age_years: p?.age_years ?? null,
    sex: (p?.sex ?? null) as any,
    sleep_hours: p?.sleep_hours ?? null,
    stress_level: (p?.stress_level ?? null) as any,
    allergies: Array.isArray(p?.allergies) ? p!.allergies as string[] : [],
    cuisines: Array.isArray(p?.cuisines) ? p!.cuisines as string[] : [],
    targets: {
      kcal: targets.kcal,
      protein_g: targets.protein_g ?? 100,
      carbs_g: targets.carbs_g,
      fat_g: targets.fat_g,
      fiber_g: targets.fiber_g ?? 30,
      sugar_g: targets.sugar_g ?? 35,
      sodium_mg: targets.sodium_mg ?? 2000,
    },
    flags: (p?.flags ?? {}) as Record<string, any>,
  };
}



