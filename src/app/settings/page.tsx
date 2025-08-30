// src/app/settings/page.tsx
"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Switch } from "@/components/ui/checkbox"; // simple boolean using checkbox styling
// shadcn switch not added; using checkbox-like toggle:
function Toggle({checked,onChange}:{checked:boolean;onChange:(v:boolean)=>void}) {
  return <input type="checkbox" className="h-5 w-5" checked={checked} onChange={(e)=>onChange(e.target.checked)} />;
}

type Targets = {
  protein_min_g?: number;
  fibre_g?: number;
  sodium_mg_max?: number;
  sugar_g_max?: number;
  calorie_budget_kcal?: number;
};

export default function SettingsPage() {
  const sb = supabaseBrowser();
  const [uid, setUid] = useState<string | null>(null);
  const [diet, setDiet] = useState<"non_veg"|"vegetarian"|"ovo_vegetarian"|"pescatarian">("non_veg");
  const [jain, setJain] = useState(false);
  const [targets, setTargets] = useState<Targets>({});

  useEffect(() => {
    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return;
      setUid(user.id);
      const { data } = await sb.from("profiles")
        .select("diet,jain,targets")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        if (data.diet) setDiet(data.diet);
        if (typeof data.jain === "boolean") setJain(data.jain);
        if (data.targets) setTargets(data.targets as Targets);
      }
    })();
  }, []);

  async function save() {
    try {
      if (!uid) return;
      const payload = {
        diet,
        jain,
        targets: {
          protein_min_g: Number(targets.protein_min_g) || null,
          fibre_g: Number(targets.fibre_g) || null,
          sodium_mg_max: Number(targets.sodium_mg_max) || null,
          sugar_g_max: Number(targets.sugar_g_max) || null,
          calorie_budget_kcal: Number(targets.calorie_budget_kcal) || null,
        }
      };
      const { error } = await sb.from("profiles").update(payload).eq("user_id", uid);
      if (error) throw error;
      toast.success("Settings saved");
    } catch (e: any) {
      toast.error(e.message || "Save failed");
    }
  }

  async function deleteAccount() {
    try {
      const confirmText = (document.getElementById("confirmDel") as HTMLInputElement)?.value?.trim();
      if (confirmText !== "DELETE") {
        toast.error('Type DELETE to confirm.');
        return;
      }
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ confirm: "DELETE" })
      });
      const data = await res.json().catch(()=> ({}));
      if (!res.ok) throw new Error(data?.error || "Delete failed");
      toast.success("Account deleted");
      setTimeout(() => { window.location.href = "/"; }, 1200);
    } catch (e: any) {
      toast.error(e.message || "Delete failed");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader><CardTitle>Settings</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="mb-1 block">Diet Type</Label>
              <Select value={diet} onValueChange={(v:any)=>setDiet(v)}>
                <SelectTrigger><SelectValue placeholder="Select diet" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="non_veg">Non-Vegetarian</SelectItem>
                  <SelectItem value="vegetarian">Vegetarian</SelectItem>
                  <SelectItem value="ovo_vegetarian">Ovo-Vegetarian</SelectItem>
                  <SelectItem value="pescatarian">Pescatarian</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1 block">Jain (no root veg)</Label>
              <div className="flex items-center gap-3">
                <Toggle checked={jain} onChange={setJain} />
                <span className="text-xs text-muted-foreground">Filters out onion/garlic/potato dishes.</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-2">Daily Targets</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Protein minimum (g)</Label>
                <Input type="number" value={targets.protein_min_g ?? ""} onChange={e=>setTargets({...targets, protein_min_g: Number(e.target.value)})} />
              </div>
              <div>
                <Label>Fibre (g)</Label>
                <Input type="number" value={targets.fibre_g ?? ""} onChange={e=>setTargets({...targets, fibre_g: Number(e.target.value)})} />
              </div>
              <div>
                <Label>Sodium max (mg)</Label>
                <Input type="number" value={targets.sodium_mg_max ?? ""} onChange={e=>setTargets({...targets, sodium_mg_max: Number(e.target.value)})} />
              </div>
              <div>
                <Label>Sugar max (g)</Label>
                <Input type="number" value={targets.sugar_g_max ?? ""} onChange={e=>setTargets({...targets, sugar_g_max: Number(e.target.value)})} />
              </div>
              <div>
                <Label>Calorie budget (kcal)</Label>
                <Input type="number" value={targets.calorie_budget_kcal ?? ""} onChange={e=>setTargets({...targets, calorie_budget_kcal: Number(e.target.value)})} />
              </div>
            </div>
          </div>

          <Button onClick={save}>Save Settings</Button>
        </CardContent>
      </Card>

      <Card className="border-red-600">
        <CardHeader><CardTitle className="text-red-600">Danger Zone</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm">This permanently deletes your account and all data. Type <b>DELETE</b> to confirm.</p>
          <div className="flex gap-2">
            <Input id="confirmDel" placeholder="Type DELETE" className="max-w-xs" />
            <Button variant="destructive" onClick={deleteAccount}>Delete my account</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
