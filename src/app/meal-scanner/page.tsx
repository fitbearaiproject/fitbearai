// src/app/meal-scanner/page.tsx
"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Item = { name: string; serving?: string; kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number; tags?: string[] };

export default function MealScannerPage() {
  const sb = supabaseBrowser();
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [chosen, setChosen] = useState<Record<number, boolean>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSessionOk(Boolean(data.session)));
  }, []);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setImageUrl(null);
    setItems([]);
    setChosen({});
    if (f) setPreview(URL.createObjectURL(f));
    else setPreview(null);
  }

  async function upload() {
    if (!file) return toast.error("Pick a meal photo first.");
    try {
      setUploading(true);
      const form = new FormData();
      form.append("file", file);
      const upRes = await fetch("/api/meals/upload", { method: "POST", body: form });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData?.error || "Upload failed");
      setImageUrl(upData.url);
      toast.success("Uploaded");
    } catch (e: any) {
      toast.error(e.message || "Upload error");
    } finally {
      setUploading(false);
    }
  }

  async function analyze() {
    if (!imageUrl) return toast.error("Upload a photo first.");
    try {
      setAnalyzing(true);
      const res = await fetch("/api/meal-scanner/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: imageUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Analyze failed");
      setItems(Array.isArray(data.items) ? data.items : []);
      setChosen({});
      toast.success("Analyzed");
    } catch (e: any) {
      toast.error(e.message || "Analyze error");
    } finally {
      setAnalyzing(false);
    }
  }

  async function saveSelected() {
    const pickIdx = Object.keys(chosen).filter(k => chosen[Number(k)]);
    if (pickIdx.length === 0) return toast.error("Select at least one dish.");
    try {
      setSaving(true);
      let dup = 0, ok = 0;
      for (const key of pickIdx) {
        const item = items[Number(key)];
        const res = await fetch("/api/meals/log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dish_name: item.name,
            source: "photo",
            quantity: 1,
            unit: item.serving || "serving",
            kcal: item.kcal ?? null,
            protein_g: item.protein_g ?? null,
            carbs_g: item.carbs_g ?? null,
            fat_g: item.fat_g ?? null,
            image_url: imageUrl
          }),
        });
        if (res.status === 409) dup++;
        else if (res.ok) ok++;
      }
      if (ok) toast.success(`Saved ${ok} item(s)`);
      if (dup) toast.warning(`${dup} already logged today`);
    } catch (e: any) {
      toast.error(e.message || "Save error");
    } finally {
      setSaving(false);
    }
  }

  if (sessionOk === false) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Meal Scanner</h1>
        <p className="text-sm">Please log in first.</p>
        <a className="underline" href="/login">Go to Login</a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Meal Scanner</h1>
      <p className="text-sm text-muted-foreground">Upload a meal photo, analyze, then choose what to log.</p>

      <Card>
        <CardHeader><CardTitle>Upload</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <input type="file" accept="image/*" onChange={onPick} />
          {preview && <img src={preview} alt="Meal preview" className="max-h-72 rounded-md border" />}
          <div className="flex gap-2">
            <Button onClick={upload} disabled={uploading || !file}>{uploading ? "Uploading…" : "Upload"}</Button>
            <Button onClick={analyze} disabled={analyzing || !imageUrl}>{analyzing ? "Analyzing…" : "Analyze"}</Button>
          </div>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Detected Items</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {items.map((it, i) => (
              <label key={i} className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={!!chosen[i]}
                  onChange={(e)=>setChosen(s => ({...s, [i]: e.target.checked}))}
                />
                <div className="min-w-0">
                  <div className="font-medium">{it.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {it.serving ? <>Serving: <span className="font-medium">{it.serving}</span>. </> : null}
                    {typeof it.kcal === "number" ? <>≈ {Math.round(it.kcal)} kcal. </> : null}
                    {(it.protein_g ?? it.carbs_g ?? it.fat_g) !== undefined ? (
                      <>Macros — Protein: {it.protein_g ?? "—"} g, Carbohydrates: {it.carbs_g ?? "—"} g, Fat: {it.fat_g ?? "—"} g.</>
                    ) : null}
                  </div>
                  {it.tags?.length ? <div className="mt-1 text-xs">Tags: {it.tags.join(", ")}</div> : null}
                </div>
              </label>
            ))}
            <Button onClick={saveSelected} disabled={saving}>{saving ? "Saving…" : "Log Selected"}</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
