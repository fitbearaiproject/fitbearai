"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export default function OnboardingPage() {
  const sb = supabaseBrowser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [height_cm, setHeight] = useState<string>("");
  const [weight_kg, setWeight] = useState<string>("");
  const [activity_level, setActivity] = useState<string>("sedentary");
  const [veg, setVeg] = useState<boolean>(true);
  const [jain, setJain] = useState<boolean>(false);
  const [halal, setHalal] = useState<boolean>(false);
  const [locale, setLocale] = useState<string>("en-IN");

  useEffect(() => {
    // redirect to login if no session
    sb.auth.getSession().then(({ data }) => {
      if (!data.session) router.push("/login");
    });
  }, []);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const {
      data: { user },
    } = await sb.auth.getUser();

    if (!user) {
      setLoading(false);
      router.push("/login");
      return;
    }

    const prefs = { veg, jain, halal };
    const { error } = await sb
      .from("profiles")
      .update({
        height_cm: height_cm ? Number(height_cm) : null,
        weight_kg: weight_kg ? Number(weight_kg) : null,
        activity_level,
        prefs,
        locale,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Saved");
    router.push("/dashboard");
  }

  return (
    <div className="flex items-center justify-center">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>Onboarding â€” basics</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="height">Height (cm)</Label>
              <Input id="height" value={height_cm} onChange={(e)=>setHeight(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input id="weight" value={weight_kg} onChange={(e)=>setWeight(e.target.value)} />
            </div>

            <div>
              <Label>Activity level</Label>
              <Select value={activity_level} onValueChange={setActivity}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sedentary">Sedentary</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="moderate">Moderate</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Locale</Label>
              <Select value={locale} onValueChange={setLocale}>
                <SelectTrigger><SelectValue placeholder="en-IN" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-IN">English (India)</SelectItem>
                  <SelectItem value="hi-IN">Hindi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={veg} onChange={(e)=>setVeg(e.target.checked)} /> Veg
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={jain} onChange={(e)=>setJain(e.target.checked)} /> Jain
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={halal} onChange={(e)=>setHalal(e.target.checked)} /> Halal
                </label>
              </div>
            </div>

            <div className="col-span-1 md:col-span-2">
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Savingâ€¦" : "Save & Continue"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}



