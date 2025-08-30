// src/app/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Log = {
  id: string;
  dish_name: string;
  meal_time: string;
  kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  image_url?: string | null;
};

export default function DashboardPage() {
  const sb = supabaseBrowser();
  const [ready, setReady] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await sb.auth.getSession();
      if (!user) return;
      const { data } = await sb
        .from("meal_logs")
        .select("id, dish_name, meal_time, kcal, protein_g, carbs_g, fat_g, image_url")
        .eq("user_id", user.id)
        .order("meal_time", { ascending: false })
        .limit(5);
      setLogs(data || []);
      setReady(true);
    })();
  }, []);

  if (!ready) return <div>Loading…</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <Card>
        <CardHeader>
          <CardTitle>Recent Meals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {logs.length === 0 && <div className="text-sm text-muted-foreground">No meals yet. Try logging from Menu Scanner or Meal Scanner.</div>}
          {logs.map((l) => (
            <div key={l.id} className="flex items-center gap-3 border rounded p-2">
              {l.image_url ? (
                <img src={l.image_url} alt="" className="h-12 w-12 rounded object-cover border" />
              ) : (
                <div className="h-12 w-12 rounded bg-muted border flex items-center justify-center text-xs">No photo</div>
              )}
              <div className="min-w-0">
                <div className="font-medium truncate">{l.dish_name}</div>
                <div className="text-xs text-muted-foreground">
                  {new Date(l.meal_time).toLocaleString()}
                </div>
                <div className="text-xs mt-1">
                  {(l.kcal ?? 0)} kcal · {(l.protein_g ?? 0)}g Protein · {(l.carbs_g ?? 0)}g Carbs · {(l.fat_g ?? 0)}g Fat
                </div>
              </div>
              <div className="ml-auto">
                <Badge variant="outline">Logged</Badge>
              </div>
            </div>
          ))}
          <div className="pt-2">
            <a href="/logs" className="text-sm underline">Open full Logs →</a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}



