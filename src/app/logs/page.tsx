// src/app/logs/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

type Log = {
  id: string;
  dish_name: string;
  meal_time: string;
  source: string;
  kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  image_url?: string | null;
}

type Targets = {
  protein_min_g?: number;
  calorie_budget_kcal?: number;
}

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function endOfDay(d: Date) { const x = new Date(d); x.setHours(23,59,59,999); return x; }

export default function LogsPage() {
  const sb = supabaseBrowser();
  const [uid, setUid] = useState<string | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [targets, setTargets] = useState<Targets>({});
  const [mode, setMode] = useState<"day"|"week"|"custom">("day");
  const [from, setFrom] = useState<string>(()=> new Date().toISOString().slice(0,10));
  const [to, setTo] = useState<string>(()=> new Date().toISOString().slice(0,10));

  useEffect(()=> {
    (async ()=>{
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return;
      setUid(user.id);
      const prof = await sb.from("profiles").select("targets").eq("user_id", user.id).maybeSingle();
      if (prof?.data?.targets) setTargets(prof.data.targets as Targets);
    })();
  }, []);

  useEffect(()=> { if (uid) load(); }, [uid, mode, from, to]);

  async function load() {
    let start: Date, end: Date;
    const today = new Date();
    if (mode === "day") {
      start = startOfDay(today);
      end = endOfDay(today);
    } else if (mode === "week") {
      const d = new Date();
      const dow = d.getDay(); // 0 Sun
      const monday = new Date(d); monday.setDate(d.getDate() - ((dow+6)%7));
      start = startOfDay(monday);
      end = endOfDay(new Date(monday.getTime() + 6*86400000));
    } else {
      start = startOfDay(new Date(from));
      end = endOfDay(new Date(to));
    }
    const { data, error } = await sb.from("meal_logs")
      .select("*")
      .gte("meal_time", start.toISOString())
      .lte("meal_time", end.toISOString())
      .order("meal_time", { ascending: false });
    if (!error && data) setLogs(data as Log[]);
  }

  const totals = useMemo(()=> {
    return logs.reduce((acc, r) => {
      acc.kcal += r.kcal || 0;
      acc.protein += r.protein_g || 0;
      acc.carbs += r.carbs_g || 0;
      acc.fat += r.fat_g || 0;
      return acc;
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  }, [logs]);

  const proteinPct = useMemo(()=> {
    const min = targets.protein_min_g || 0;
    if (!min) return 0;
    return Math.min(100, Math.round((totals.protein / min) * 100));
  }, [totals, targets]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Logs</h1>

      <Card>
        <CardHeader><CardTitle>Filters</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="flex gap-2">
            <Button variant={mode==="day"?"default":"secondary"} onClick={()=>setMode("day")}>Day</Button>
            <Button variant={mode==="week"?"default":"secondary"} onClick={()=>setMode("week")}>Week</Button>
            <Button variant={mode==="custom"?"default":"secondary"} onClick={()=>setMode("custom")}>Custom</Button>
          </div>
          {mode==="custom" && (
            <div className="flex items-end gap-3">
              <div>
                <Label>From</Label>
                <Input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} />
              </div>
              <div>
                <Label>To</Label>
                <Input type="date" value={to} onChange={(e)=>setTo(e.target.value)} />
              </div>
              <Button onClick={load}>Apply</Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Totals</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge>{totals.kcal} kcal</Badge>
            <Badge variant="secondary">Protein {Math.round(totals.protein)} g</Badge>
            <Badge variant="secondary">Carbohydrates {Math.round(totals.carbs)} g</Badge>
            <Badge variant="secondary">Fat {Math.round(totals.fat)} g</Badge>
          </div>
          <div>
            <div className="text-xs mb-1">Protein progress {Math.round(totals.protein)} g / {(targets.protein_min_g||0)} g</div>
            <Progress value={proteinPct} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Entries</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {logs.length===0 && <div className="text-sm text-muted-foreground">No entries for the selected period.</div>}
          {logs.map((r)=>(
            <div key={r.id} className="flex items-center gap-3 rounded-md border p-3">
              {r.image_url ? <img src={r.image_url} className="h-10 w-14 rounded object-cover" /> : <div className="h-10 w-14 rounded bg-muted" />}
              <div className="min-w-0">
                <div className="font-medium truncate">{r.dish_name}</div>
                <div className="text-xs text-muted-foreground">{new Date(r.meal_time).toLocaleString()} • {r.source}</div>
              </div>
              <div className="ml-auto flex gap-2 text-xs">
                {typeof r.kcal === "number" && <Badge>{r.kcal} kcal</Badge>}
                {typeof r.protein_g === "number" && <Badge variant="secondary">Protein {r.protein_g} g</Badge>}
                {typeof r.carbs_g === "number" && <Badge variant="secondary">Carbohydrates {r.carbs_g} g</Badge>}
                {typeof r.fat_g === "number" && <Badge variant="secondary">Fat {r.fat_g} g</Badge>}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
