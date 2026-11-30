"use client";

import { LoaderCircle, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const MAX_SECONDS = 90;
const MIN_SECONDS = 2;

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

/**
 * A small mic for one field: record a short note, transcribe it, and hand the text
 * back to fill (or add to) that field. Counts toward the daily AI limit like any
 * other transcription.
 */
export function FieldDictate({ label, onText, compact = false }: { label: string; onText: (text: string) => void; compact?: boolean }) {
  const [state, setState] = useState<"idle" | "recording" | "transcribing">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const started = useRef(0);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function start() {
    setError(null);
    const mimeType = pickMimeType();
    if (mimeType === null || !navigator.mediaDevices?.getUserMedia) return setError("This browser can't record audio. Type it instead.");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setError("Microphone access was blocked. Allow it in your browser settings, or type it.");
    }
    chunks.current = [];
    const rec = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32000 } : undefined);
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      const elapsed = (Date.now() - started.current) / 1000;
      if (elapsed < MIN_SECONDS) {
        setState("idle");
        return setError("That was too short. Hold on a little longer.");
      }
      void transcribe(new Blob(chunks.current, { type: rec.mimeType || "audio/webm" }));
    };
    recorder.current = rec;
    started.current = Date.now();
    setSeconds(0);
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - started.current) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS && rec.state === "recording") rec.stop();
    }, 250);
    rec.start(1000);
    setState("recording");
  }

  async function transcribe(blob: Blob) {
    setState("transcribing");
    const form = new FormData();
    const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm";
    form.set("audio", blob, `field.${ext}`);
    try {
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Transcription failed. Try again.");
      onText(String(data.transcript ?? "").trim());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setState("idle");
    }
  }

  const stop = () => recorder.current?.state === "recording" && recorder.current.stop();
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <span className="inline-flex flex-col items-end print:hidden">
      {state === "recording" ? (
        <button
          type="button"
          onClick={stop}
          aria-label={`Stop recording for ${label}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm transition active:scale-95"
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/70" />
            <span className="relative inline-flex size-2 rounded-full bg-white" />
          </span>
          <span className="tabular-nums">{clock}</span>
          <Square className="size-3 fill-current" aria-hidden />
        </button>
      ) : state === "transcribing" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> Transcribing…
        </span>
      ) : (
        <button
          type="button"
          onClick={start}
          aria-label={`Record a voice note for ${label}`}
          title="Record a voice note for this field"
          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-accent ring-1 ring-inset ring-accent/25 transition hover:bg-accent-soft active:scale-95"
        >
          <Mic className="size-3.5" aria-hidden /> {compact ? "" : "Record"}
        </button>
      )}
      {error && <span className="mt-1 max-w-64 text-right text-xs text-rose-700">{error}</span>}
    </span>
  );
}
