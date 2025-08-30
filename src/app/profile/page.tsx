// src/app/profile/page.tsx
"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const CONDITIONS = [
  "hypertension","diabetes","prediabetes","hyperlipidemia","hypothyroid","pcos","gout","kidney_disease","pregnancy"
] as const;
type Condition = typeof CONDITIONS[number];

export default function ProfilePage() {
  const sb = supabaseBrowser();
  const [uid, setUid] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [gender, setGender] = useState<"male"|"female"|"other"|"na">("na");
  const [height, setHeight] = useState<number | "">("");
  const [weight, setWeight] = useState<number | "">("");
  const [activity, setActivity] = useState<"sedentary"|"light"|"moderate"|"active"|"athlete">("sedentary");
  const [conds, setConds] = useState<Condition[]>([]);
  const [notes, setNotes] = useState("");

  useEffect(()=> {
    (async ()=>{
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return;
      setUid(user.id);
      const { data } = await sb.from("profiles")
        .select("display_name, gender, height_cm, weight_kg, activity_level, conditions, bps_notes")
        .eq("user_id", user.id).maybeSingle();
      if (data) {
        setDisplayName(data.display_name || "");
        if (data.gender) setGender(data.gender);
        if (data.height_cm) setHeight(data.height_cm);
        if (data.weight_kg) setWeight(data.weight_kg);
        if (data.activity_level) setActivity(data.activity_level);
        if (data.conditions) setConds(data.conditions as Condition[]);
        if (data.bps_notes) setNotes(data.bps_notes);
      }
    })();
  }, []);

  function toggleCond(c: Condition) {
    setConds((prev)=> prev.includes(c) ? prev.filter(x=>x!==c) : [...prev, c]);
  }

  async function save() {
    try {
      if (!uid) return;
      const { error } = await sb.from("profiles").update({
        display_name: displayName || null,
        gender,
        height_cm: height===""? null : Number(height),
        weight_kg: weight===""? null : Number(weight),
        activity_level: activity,
        conditions: conds,
        bps_notes: notes || null
      }).eq("user_id", uid);
      if (error) throw error;
      toast.success("Profile saved");
    } catch (e:any) {
      toast.error(e.message || "Save failed");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader><CardTitle>Profile (BPS)</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label>Display name</Label>
              <Input value={displayName} onChange={(e)=>setDisplayName(e.target.value)} />
            </div>
            <div>
              <Label>Gender</Label>
              <Select value={gender} onValueChange={(v:any)=>setGender(v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other / Prefer not to say</SelectItem>
                  <SelectItem value="na">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Height (cm)</Label>
              <Input type="number" value={height} onChange={(e)=>setHeight(e.target.value===""?"":Number(e.target.value))} />
            </div>
            <div>
              <Label>Weight (kg)</Label>
              <Input type="number" value={weight} onChange={(e)=>setWeight(e.target.value===""?"":Number(e.target.value))} />
            </div>
            <div className="md:col-span-2">
              <Label>Activity level</Label>
              <Select value={activity} onValueChange={(v:any)=>setActivity(v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sedentary">Sedentary — mostly sitting, little exercise</SelectItem>
                  <SelectItem value="light">Light — 1–3 light workouts/week, light walking</SelectItem>
                  <SelectItem value="moderate">Moderate — 3–5 moderate workouts/week</SelectItem>
                  <SelectItem value="active">Active — daily activity or 6–7 days/week exercise</SelectItem>
                  <SelectItem value="athlete">Athlete — intense training or physical job</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label>Conditions</Label>
              <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
                {CONDITIONS.map((c)=>(
                  <label key={c} className="text-sm flex items-center gap-2">
                    <input type="checkbox" checked={conds.includes(c)} onChange={()=>toggleCond(c)} />
                    {c.replace(/_/g," ")}
                  </label>
                ))}
              </div>
            </div>
            <div className="md:col-span-2">
              <Label>Notes (BPS)</Label>
              <p className="text-xs text-muted-foreground mb-1">Add lifestyle, sleep, stress, preferences, intolerances, doctor advice, or special goals. Short and clear is best.</p>
              <Textarea rows={5} value={notes} onChange={(e)=>setNotes(e.target.value)} />
            </div>
          </div>

          <Button onClick={save}>Save Profile</Button>
        </CardContent>
      </Card>
    </div>
  );
}
