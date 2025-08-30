// src/lib/menu.ts
export type Prefs = { veg?: boolean; jain?: boolean; halal?: boolean };

export type CanonicalDish = {
  name: string;
  tags: string[];
  protein: "high" | "medium" | "low";
  jainAdaptable?: boolean;
};

// --- Canonical Catalog (expandable) ---
const CANONICAL: CanonicalDish[] = [
  // Paneer / Veg mains
  { name: "Paneer Tikka Masala", tags: ["veg","paneer","curry","creamy"], protein: "medium", jainAdaptable: false },
  { name: "Paneer Butter Masala", tags: ["veg","paneer","curry","butter"], protein: "medium", jainAdaptable: false },
  { name: "Paneer Kadai", tags: ["veg","paneer","curry","spicy"], protein: "medium", jainAdaptable: false },
  { name: "Paneer Makhani", tags: ["veg","paneer","curry","creamy"], protein: "medium", jainAdaptable: false },
  { name: "Paneer Bhurji", tags: ["veg","paneer","protein"], protein: "high", jainAdaptable: true },

  // Dal / Legumes
  { name: "Dal Fry", tags: ["veg","dal","protein"], protein: "medium", jainAdaptable: true },
  { name: "Dal Tadka", tags: ["veg","dal","protein"], protein: "medium", jainAdaptable: true },
  { name: "Chole", tags: ["veg","chickpeas","fiber"], protein: "medium", jainAdaptable: false },
  { name: "Rajma", tags: ["veg","beans","fiber"], protein: "medium", jainAdaptable: false },

  // Rice
  { name: "Veg Biryani", tags: ["veg","rice","oily"], protein: "low", jainAdaptable: false },
  { name: "Jeera Rice", tags: ["veg","rice"], protein: "low", jainAdaptable: true },
  { name: "Plain Rice", tags: ["veg","rice"], protein: "low", jainAdaptable: true },

  // Breads
  { name: "Roti", tags: ["veg","roti","wholewheat"], protein: "low", jainAdaptable: true },
  { name: "Paratha", tags: ["veg","bread","fried"], protein: "low", jainAdaptable: false },
  { name: "Naan", tags: ["veg","bread","refined"], protein: "low", jainAdaptable: true },

  // World Foods (starter set)
  { name: "Pizza", tags: ["global","refined","cheese"], protein: "low" },
  { name: "Pasta", tags: ["global","carbs"], protein: "low" },
  { name: "Sushi", tags: ["global","fish","protein"], protein: "high" },
  { name: "Burger", tags: ["global","refined"], protein: "low" },
  { name: "Hummus", tags: ["global","protein","veg"], protein: "medium" },
  { name: "Caesar Salad", tags: ["global","salad"], protein: "low" }
];

// --- Strict Normalization ---
function normalizeDish(line: string): CanonicalDish | null {
  const text = line.trim().toLowerCase();
  for (const c of CANONICAL) {
    const cname = c.name.toLowerCase();
    // Match full tokens (not substrings like "tikka" in "tikka masala")
    if (text === cname || text.includes(cname)) {
      return c;
    }
  }
  return null;
}

export function normalizeMenu(lines: string[], prefs: Prefs) {
  const normalized = lines.map((l) => {
    const canonical = normalizeDish(l);
    return { original: l, canonical: canonical || undefined };
  });

  const picks: any[] = [];
  const alternates: any[] = [];
  const avoid: any[] = [];

  for (const n of normalized) {
    if (!n.canonical) continue;
    const c = n.canonical;
    let score = 0;

    // Pref logic
    if (prefs.veg && !c.tags.includes("veg")) score -= 5;
    if (c.protein === "high") score += 5;
    if (c.protein === "low") score -= 2;
    if (c.tags.includes("fried") || c.tags.includes("creamy")) score -= 3;

    const entry = {
      name: c.name,
      protein: c.protein,
      tags: c.tags,
      score,
      reason: `${c.protein} protein; tags=${c.tags.join(", ")}`,
      from_line: n.original
    };

    if (score >= 5) picks.push(entry);
    else if (score >= 0) alternates.push(entry);
    else avoid.push(entry);
  }

  // --- Ensure alternates not empty ---
  if (picks.length > 0 && alternates.length === 0 && avoid.length > 0) {
    alternates.push(avoid.shift()!); // move one borderline item to alternates
  }

  return { normalized, results: { picks, alternates, avoid } };
}



