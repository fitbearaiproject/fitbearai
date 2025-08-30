// src/app/api/admin/dishes/seed/route.ts
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { embedText } from "@/lib/embeddings";

const SEED: Array<{name:string;cuisine?:string;tags:string[];protein:"high"|"medium"|"low";is_veg?:boolean;jain_adaptable?:boolean}> = [
  { name: "Paneer Tikka Masala", cuisine:"North Indian", tags:["veg","paneer","curry","creamy"], protein:"medium", is_veg:true },
  { name: "Paneer Tikka", cuisine:"North Indian", tags:["veg","paneer","tandoor","grilled","high_protein"], protein:"high", is_veg:true, jain_adaptable:true },
  { name: "Paneer Butter Masala", cuisine:"North Indian", tags:["veg","paneer","curry","butter","creamy"], protein:"medium", is_veg:true },
  { name: "Dal Fry", cuisine:"North Indian", tags:["veg","dal","protein"], protein:"medium", is_veg:true },
  { name: "Dal Tadka", cuisine:"North Indian", tags:["veg","dal","protein"], protein:"medium", is_veg:true },
  { name: "Rajma", cuisine:"North Indian", tags:["veg","beans","fiber"], protein:"medium", is_veg:true },
  { name: "Chole", cuisine:"North Indian", tags:["veg","chickpeas","fiber"], protein:"medium", is_veg:true },
  { name: "Veg Biryani", cuisine:"Indian", tags:["veg","rice","oily","refined"], protein:"low", is_veg:true },
  { name: "Jeera Rice", cuisine:"Indian", tags:["veg","rice","refined"], protein:"low", is_veg:true, jain_adaptable:true },
  { name: "Roti", cuisine:"Indian", tags:["veg","roti","wholewheat"], protein:"low", is_veg:true, jain_adaptable:true },
  { name: "Plain Dosa", cuisine:"South Indian", tags:["veg","tawa"], protein:"low", is_veg:true, jain_adaptable:true },
  { name: "Idli", cuisine:"South Indian", tags:["veg","steam"], protein:"low", is_veg:true, jain_adaptable:true },
  { name: "Masala Dosa", cuisine:"South Indian", tags:["veg","tawa","oily","refined"], protein:"low", is_veg:true },
  { name: "Margherita Pizza", cuisine:"Italian", tags:["global","refined","cheese"], protein:"low" },
  { name: "Spaghetti Arrabbiata", cuisine:"Italian", tags:["global","carbs"], protein:"low" },
  { name: "Grilled Chicken Breast", cuisine:"Global", tags:["nonveg","grilled","high_protein"], protein:"high" },
  { name: "Grilled Salmon", cuisine:"Global", tags:["nonveg","fish","grilled","high_protein"], protein:"high" },
  { name: "Sushi (Salmon Nigiri)", cuisine:"Japanese", tags:["global","fish","protein"], protein:"high" },
  { name: "Hummus", cuisine:"Middle Eastern", tags:["global","veg","protein"], protein:"medium", is_veg:true },
  { name: "Falafel", cuisine:"Middle Eastern", tags:["global","veg","fried","beans"], protein:"medium", is_veg:true },
  { name: "Caesar Salad", cuisine:"Global", tags:["global","salad"], protein:"low" },
  { name: "Greek Salad", cuisine:"Global", tags:["global","salad","veg"], protein:"low", is_veg:true },
  { name: "Tofu Stir Fry", cuisine:"Asian", tags:["global","veg","tofu","high_protein"], protein:"high", is_veg:true },
  { name: "Chicken Biryani", cuisine:"Indian", tags:["nonveg","rice","oily"], protein:"medium" }
];

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "disabled in production" }, { status: 403 });
  }
  const sb = supabaseServer();

  let ok = 0;
  for (const item of SEED) {
    const emb = await embedText(item.name);
    const embeddingVectorLiteral = `[${emb.join(",")}]`;

    const { error } = await (sb as any).rpc("upsert_dish_admin", {
      p_name: item.name,
      p_cuisine: item.cuisine ?? null,
      p_tags: item.tags,
      p_protein_level: item.protein,
      p_is_veg: item.is_veg ?? null,
      p_jain_adaptable: item.jain_adaptable ?? null,
      p_embedding_text: embeddingVectorLiteral
    });

    if (error) {
      console.error("upsert_dish_admin error:", error.message, "for", item.name);
      return NextResponse.json({ error: error.message, name: item.name }, { status: 500 });
    }
    ok++;
  }

  return NextResponse.json({ ok: true, count: ok });
}



