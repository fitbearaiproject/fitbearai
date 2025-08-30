// src/app/coach/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; text: string };

function sanitizeForUI(text: string) {
  // Show only plain English text in UI
  let t = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/[*_#>\[\]()~]/g, " ")
    .replace(/[\u0900-\u0D7F]/g, "")  // remove common Indic script chars
    .replace(/\s{2,}/g, " ")
    .trim();
  return t;
}

async function ttsSpeak(text: string, abortRef: React.MutableRefObject<AbortController | null>) {
  try {
    const clean = sanitizeForUI(text);
    if (!clean) return;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    abortRef.current = new AbortController();

    const res = await fetch("/api/voice/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean }),
      signal: abortRef.current.signal
    });
    if (!res.ok) throw new Error("TTS failed");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.play().catch(() => {});
  } catch (e: any) {
    console.error("playTTS", e);
    // silent fail (to avoid UX spam)
  }
}

export default function CoachPage() {
  const sb = supabaseBrowser();
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hey, I’m Coach C 👋 Your practical fitness buddy.\n\n" +
        "Ask me things like:\n" +
        "• What should I eat for dinner if I’ve had 2 rotis?\n" +
        "• Help me reach 120 g protein today.\n" +
        "• I’m at a restaurant—best picks for me?\n" +
        "• Short home workout for fat loss?\n" +
        "• Make my thali higher-protein without big changes.\n\n" +
        "I will always reply in English. Tap the mic if you want to speak."
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true); // default ON
  const listRef = useRef<HTMLDivElement>(null);
  const ttsAbort = useRef<AbortController | null>(null);
  const [recording, setRecording] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSessionOk(Boolean(data.session)));
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, sending]);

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
      const reply = sanitizeForUI(data.reply || "");
      setMsgs((m) => [...m, { role: "assistant", text: reply }]);

      // Speak immediately, no lag
      if (autoSpeak && reply) {
        ttsSpeak(reply, ttsAbort);
      }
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

  async function toggleRecord() {
    try {
      if (recording) {
        // stop
        mediaRef.current?.stop();
        setRecording(false);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const res = await fetch("/api/voice/stt", {
          method: "POST",
          headers: { "Content-Type": "audio/webm" },
          body: blob
        });
        const data = await res.json();
        if (res.ok && data?.text) {
          setInput((old) => (old ? old + " " + data.text : data.text));
        } else {
          toast.error(data?.error || "Could not transcribe");
        }
      };
      rec.start();
      setRecording(true);
    } catch (e: any) {
      toast.error(e.message || "Mic error");
    }
  }

  function stopTTS() {
    if (ttsAbort.current) {
      ttsAbort.current.abort();
      ttsAbort.current = null;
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
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Image src="/images/coachc.png" alt="Coach C" width={28} height={28} className="rounded-full border" />
              <CardTitle>Coach C</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button variant={autoSpeak ? "default" : "secondary"} size="sm" onClick={() => setAutoSpeak(v => !v)}>
                {autoSpeak ? "Auto-speak: On" : "Auto-speak: Off"}
              </Button>
              <Button variant={recording ? "destructive" : "secondary"} size="sm" onClick={toggleRecord}>
                {recording ? "Stop Mic" : "Mic"}
              </Button>
              <Button variant="secondary" size="sm" onClick={stopTTS}>Stop</Button>
            </div>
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
                  {sanitizeForUI(m.text)}
                </div>
              </div>
            ))}
            {sending && <div className="text-sm text-muted-foreground">Thinking…</div>}
          </div>

          <Separator />

          <div className="flex gap-2">
            <Input
              placeholder="Ask me anything — in English only"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={sending}
              autoComplete="off"
              data-lpignore="true"
              data-lastpass-ignore="true"
              data-1p-ignore="true"
            />
            <Button onClick={send} disabled={sending}>Send</Button>
          </div>

          <p className="text-xs text-muted-foreground">
            General wellness guidance only; not medical advice. If you have severe symptoms,
            please consult a qualified clinician.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
