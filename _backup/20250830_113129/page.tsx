// src/app/coach/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; text: string };

function stripForSpeech(s: string) {
  return s.replace(/[*_`>#-]/g, "").replace(/\s{2,}/g, " ").trim();
}

export default function CoachPage() {
  const sb = supabaseBrowser();
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hey! I’m Coach C — your practical, Indian-first fitness buddy. Ask me anything in English:\n" +
        "• What should I eat for dinner if I had 2 rotis?\n" +
        "• Help me reach 120g protein today\n" +
        "• I’m at a restaurant — best picks?\n" +
        "• Quick home workout for fat loss?\n" +
        "• Make my thali higher-protein with small swaps.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // Voice controls
  const [autoSpeak, setAutoSpeak] = useState(true); // default ON
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSessionOk(Boolean(data.session)));
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, sending]);

  async function playTTS(text: string) {
    try {
      const res = await fetch("/api/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlaying(true);
      audio.onended = () => setPlaying(false);
      await audio.play();
    } catch (e) {
      console.error(e);
      toast.error("TTS failed");
      setPlaying(false);
    }
  }

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaying(false);
  }

  async function startMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream, { mimeType: "audio/webm" });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        setRecording(false);
        const blob = new Blob(chunks, { type: "audio/webm" });
        const res = await fetch("/api/voice/stt", { method: "POST", body: blob });
        const data = await res.json();
        if (res.ok && data?.text) setInput((p) => (p ? `${p} ${data.text}` : data.text));
        else toast.error(data?.error || "STT failed");
      };
      mediaRecorderRef.current = rec;
      setRecording(true);
      rec.start();
      toast.info("Listening…");
    } catch (e) {
      console.error(e);
      toast.error("Microphone access failed");
    }
  }

  function stopMic() {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
  }

  async function send() {
    const text = input.trim();
    if (!text) return;
    try {
      setSending(true);
      setMsgs((m) => [...m, { role: "user", text }]);
      setInput("");
      const res = await fetch("/api/coach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to get reply");
      const reply = String(data.reply || "").replace(/[^\S\r\n]+$/g, "");
      setMsgs((m) => [...m, { role: "assistant", text: reply }]);
      if (autoSpeak) playTTS(stripForSpeech(reply));
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Something went wrong");
      setMsgs((m) => [...m, { role: "assistant", text: "Sorry, I couldn’t process that." }]);
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  if (sessionOk === false) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Please log in</h2>
        <a className="underline" href="/login">Go to Login</a>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center">
      <Card className="w-full max-w-2xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/coach-c.png" alt="Coach C" className="h-7 w-7 rounded-full border" />
            <CardTitle>Coach C</CardTitle>
            <Badge variant="secondary">English only</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant={autoSpeak ? "default" : "secondary"} size="sm" onClick={() => setAutoSpeak((v) => !v)}>
              {autoSpeak ? "Auto Speak: On" : "Auto Speak: Off"}
            </Button>
            {!recording ? (
              <Button size="sm" onClick={startMic}>🎤 Mic</Button>
            ) : (
              <Button size="sm" variant="destructive" onClick={stopMic}>⏹️ Stop Mic</Button>
            )}
            {playing && (
              <Button size="sm" variant="outline" onClick={stopAudio}>⏹️ Stop Audio</Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            ref={listRef}
            className="h-[420px] overflow-y-auto rounded-md border p-3 bg-background"
          >
            {msgs.map((m, i) => (
              <div key={i} className="mb-3">
                <div className="text-xs text-muted-foreground mb-1">
                  {m.role === "user" ? "You" : "Coach C"}
                </div>
                <div
                  className={
                    "whitespace-pre-wrap rounded-md px-3 py-2 " +
                    (m.role === "user" ? "bg-primary/10" : "bg-muted")
                  }
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && <div className="text-sm text-muted-foreground">Thinking…</div>}
          </div>

          <Separator />

          <div className="flex gap-2">
            <Input
              placeholder='Ask me anything — e.g., "What should I eat now?"'
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={sending}
            />
            <Button onClick={send} disabled={sending}>Send</Button>
          </div>

          <p className="text-xs text-muted-foreground">
            General wellness guidance only; not medical advice. If you have severe symptoms, please consult a qualified clinician.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
