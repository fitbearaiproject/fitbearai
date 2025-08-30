// src/app/menu-scanner/page.tsx
"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

type ScanOut = {
  model: string;
  prefs: { diet?: string; jain?: boolean; conditions?: string[] };
  results: {
    picks: Item[];
    alternates: Item[];
    avoid: AvoidItem[];
  };
};
type Item = {
  name: string;
  protein: string;
  tags: string[];
  score: number;
  reason: string;
  serving?: string;
  kcal?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  pair_with?: string[];
};
type AvoidItem = { name: string; reason: string; tags: string[]; score: number };

function fileToBase64(file: File): Promise<{ data: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => resolve({ data: String(reader.result), mime: file.type || "image/jpeg" });
    reader.readAsDataURL(file);
  });
}

async function logMeal(dish: Item) {
  const res = await fetch("/api/meals/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      dish_name: dish.name,
      source: "menu",
      quantity: 1,
      unit: dish.serving || "serving",
      kcal: dish.kcal ?? null,
      protein_g: dish.protein_g ?? null,
      carbs_g: dish.carbs_g ?? null,
      fat_g: dish.fat_g ?? null
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 409) {
      toast.warning("Already logged for today");
      return "dup";
    }
    throw new Error(data?.error || "Failed to log");
  }
  toast.success("Logged to your diary");
  return "ok";
}

function Suggestion({ item }: { item: Item }) {
  const [saved, setSaved] = useState<"no"|"ok"|"dup">("no");
  return (
    <div className="rounded-md border p-3 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-medium truncate">{item.name}</div>
          <div className="text-xs text-muted-foreground mt-1 truncate">{item.reason}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="secondary">{item.protein || "—"}</Badge>
          <Badge>score {item.score ?? 0}</Badge>
          {saved === "ok" ? (
            <span className="text-xs text-green-600">Saved ✓</span>
          ) : saved === "dup" ? (
            <span className="text-xs text-amber-600">Already logged</span>
          ) : (
            <Button size="sm" onClick={async () => {
              const r = await logMeal(item);
              setSaved(r as any);
            }}>Log</Button>
          )}
        </div>
      </div>
      <div className="text-xs text-muted-foreground">
        {item.serving ? <>Serving: <span className="font-medium">{item.serving}</span>. </> : null}
        {typeof item.kcal === "number" ? <>≈ {Math.round(item.kcal)} kcal. </> : null}
        {typeof item.protein_g === "number" || typeof item.carbs_g === "number" || typeof item.fat_g === "number" ? (
          <>
            Macros — Protein: {item.protein_g ?? "—"} g, Carbohydrates: {item.carbs_g ?? "—"} g, Fat: {item.fat_g ?? "—"} g.
          </>
        ) : null}
      </div>
      {item.pair_with?.length ? (
        <div className="text-xs">Pair with: {item.pair_with.join(", ")}</div>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-1">
        {item.tags.map((t, j) => <Badge key={j} variant="outline">{t}</Badge>)}
      </div>
    </div>
  );
}

export default function MenuScannerPage() {
  const sb = supabaseBrowser();
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [out, setOut] = useState<ScanOut | null>(null);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSessionOk(Boolean(data.session)));
  }, []);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setOut(null);
    if (f) setPreview(URL.createObjectURL(f));
    else setPreview(null);
  }

  async function scan() {
    if (!file) {
      toast.error("Please choose a menu image (jpg/png).");
      return;
    }
    try {
      setLoading(true);
      const b64 = await fileToBase64(file);
      const res = await fetch("/api/menu-scanner/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: b64 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Scan failed");
      setOut(data as ScanOut);
      toast.success("Menu scanned");
    } catch (e: any) {
      toast.error(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (sessionOk === false) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Menu Scanner</h1>
        <p className="text-sm">Please log in first.</p>
        <a className="underline" href="/login">Go to Login</a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Menu Scanner</h1>
      <p className="text-sm text-muted-foreground">
        Upload a menu photo. We’ll scan it and suggest good options. Tap Log to save to your diary.
      </p>

      <Card className="w-full">
        <CardHeader>
          <CardTitle>Upload</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <input type="file" accept="image/*" onChange={onPick} className="block" />
          {preview && <img src={preview} alt="Menu preview" className="max-h-72 rounded-md border" />}
          <div className="flex gap-2">
            <Button onClick={scan} disabled={loading || !file}>{loading ? "Scanning…" : "Scan Menu"}</Button>
            <Button variant="secondary" onClick={() => { setFile(null); setPreview(null); setOut(null); }}>Reset</Button>
          </div>
        </CardContent>
      </Card>

      {out && (
        <div className="space-y-6">
          <div className="text-xs text-muted-foreground">
            Model: {out.model}
          </div>

          <Card>
            <CardHeader><CardTitle>Top Picks</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {out.results.picks.length === 0 && <div className="text-sm text-muted-foreground">No strong picks found.</div>}
              {out.results.picks.map((p, i) => (<Suggestion key={`p-${i}`} item={p} />))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Alternates</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {out.results.alternates.length === 0 && <div className="text-sm text-muted-foreground">No alternates found.</div>}
              {out.results.alternates.map((p, i) => (<Suggestion key={`a-${i}`} item={p} />))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>To Avoid</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {out.results.avoid.length === 0 && <div className="text-sm text-muted-foreground">Nothing flagged.</div>}
              {out.results.avoid.map((p, i) => (
                <div key={`v-${i}`} className="rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{p.name}</div>
                    <Badge variant="destructive">flagged</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{p.reason}</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.tags.map((t, j) => <Badge key={j} variant="outline">{t}</Badge>)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
