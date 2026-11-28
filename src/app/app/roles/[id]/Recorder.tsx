"use client";

import { Check, Keyboard, LoaderCircle, Mic, RotateCcw, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { startNavProgress } from "@/components/pending";
import { useEffect, useRef, useState } from "react";
import { ActionBar, Card, ErrorNote, inputClass, primaryButton } from "@/components/ui";
import { formatBytes } from "@/lib/limits";

const MAX_SECONDS = 180;
const MIN_SECONDS = 10;
const STEPS = ["Transcribing your note", "Filling the sheet", "Checking every quote"];
const BARS = 28;
const RING = 2 * Math.PI * 92;

type Phase = "idle" | "recording" | "processing";

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Recorder({ roleId }: { roleId: string }) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [step, setStep] = useState(0);
  const [typing, setTyping] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Blob | null>(null); // kept for retry if processing fails
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.08));

  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const started = useRef(0);
  const audioCtx = useRef<AudioContext | null>(null);
  const raf = useRef<number | null>(null);

  const stopMeter = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    void audioCtx.current?.close().catch(() => {});
    audioCtx.current = null;
    setLevels(Array(BARS).fill(0.08));
  };

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      stopMeter();
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  /** Live input level so people can see the mic is hearing them. */
  function startMeter(stream: MediaStream) {
    try {
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      audioCtx.current = ctx;
      const data = new Uint8Array(analyser.fftSize);
      let last = 0;
      const tick = (t: number) => {
        raf.current = requestAnimationFrame(tick);
        if (t - last < 90) return;
        last = t;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += (v - 128) ** 2;
        const rms = Math.min(1, Math.sqrt(sum / data.length) / 40);
        setLevels((prev) => [...prev.slice(1), Math.max(0.08, rms)]);
      };
      raf.current = requestAnimationFrame(tick);
    } catch {
      // The meter is a nicety; recording still works without it.
    }
  }

  async function submit(payload: { audio?: Blob; notes?: string }) {
    setError(null);
    setPhase("processing");
    setStep(payload.audio ? 0 : 1);
    const stepTimer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 9000);

    const form = new FormData();
    form.set("role_id", roleId);
    form.set("candidate_label", label.trim());
    if (payload.audio) {
      const ext = payload.audio.type.includes("mp4") ? "mp4" : payload.audio.type.includes("ogg") ? "ogg" : "webm";
      form.set("audio", payload.audio, `note.${ext}`);
    } else {
      form.set("notes_text", payload.notes ?? "");
    }

    try {
      const res = await fetch("/api/evaluations", { method: "POST", body: form });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(data.error);
      setPending(null);
      startNavProgress();
      router.push(`/app/evaluations/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setPhase("idle");
    } finally {
      clearInterval(stepTimer);
    }
  }

  async function start() {
    setError(null);
    if (!label.trim()) return setError("Add the candidate's initials first.");
    const mimeType = pickMimeType();
    if (mimeType === null || !navigator.mediaDevices?.getUserMedia) {
      setTyping(true);
      return setError("This browser can't record audio. Type your notes instead.");
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setTyping(true);
      return setError("Microphone access was blocked. Allow it in your browser settings, or type your notes.");
    }

    chunks.current = [];
    const rec = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32000 } : undefined);
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      stopMeter();
      if (timer.current) clearInterval(timer.current);
      const elapsed = (Date.now() - started.current) / 1000;
      if (elapsed < MIN_SECONDS) {
        setPhase("idle");
        setError("That was under 10 seconds. Record again and talk through each criterion.");
        return;
      }
      const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
      setPending(blob);
      void submit({ audio: blob });
    };
    recorder.current = rec;
    started.current = Date.now();
    setSeconds(0);
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - started.current) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS && rec.state === "recording") rec.stop();
    }, 250);
    startMeter(stream);
    rec.start(1000);
    setPhase("recording");
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  if (phase === "processing") {
    return (
      <Card className="flex flex-col items-center py-12 text-center md:py-16" >
        <span className="relative flex size-16 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-indigo-200/60" />
          <span className="brand-gradient relative flex size-16 items-center justify-center rounded-full text-white">
            <LoaderCircle className="size-7 animate-spin" aria-hidden />
          </span>
        </span>
        <h2 className="mt-6 text-xl font-semibold text-ink">Filling the sheet for {label}</h2>
        <p className="mt-1 text-sm text-slate-500">Usually 15 to 40 seconds. Keep this page open.</p>
        <ol className="mt-8 w-full max-w-xs space-y-3 text-left" aria-live="polite">
          {STEPS.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 text-sm ${i <= step ? "text-ink" : "text-slate-400"}`}>
              <span
                className={`flex size-6 items-center justify-center rounded-full ${
                  i < step ? "bg-emerald-500 text-white" : i === step ? "bg-indigo-100 text-indigo-600" : "bg-slate-100"
                }`}
              >
                {i < step ? <Check className="size-3.5" aria-hidden /> : i === step ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : null}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </Card>
    );
  }

  const recording = phase === "recording";
  const progress = Math.min(1, seconds / MAX_SECONDS);

  return (
    <Card className="md:p-8">
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Candidate</span>
        <input
          className={`${inputClass} mt-2`}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Initials, e.g. R.K."
          maxLength={40}
          disabled={recording}
          autoComplete="off"
        />
      </label>

      {typing ? (
        <div className="mt-6">
          <span className="text-sm font-medium text-slate-700">Your notes</span>
          <textarea
            className={`${inputClass} mt-2 min-h-56 text-[15px] leading-relaxed`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How did it go? Cover each criterion you assessed, with examples of what the candidate said or did."
            aria-label="Interview notes"
          />
          <button type="button" onClick={() => setTyping(false)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline">
            <Mic className="size-4" aria-hidden /> Record a voice note instead
          </button>
          <ErrorNote message={error} />
          <ActionBar>
            <button className={primaryButton} onClick={() => (label.trim() ? submit({ notes }) : setError("Add the candidate's initials first."))}>
              Fill the sheet
            </button>
          </ActionBar>
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center">
          <div className="relative flex size-52 items-center justify-center">
            <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="100" cy="100" r="92" fill="none" stroke="#eef2ff" strokeWidth="8" />
              <circle
                cx="100"
                cy="100"
                r="92"
                fill="none"
                stroke={recording ? "#e11d48" : "#4f46e5"}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - progress)}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            {recording && <span className="absolute size-36 animate-ping rounded-full bg-rose-200/40" aria-hidden />}
            <button
              type="button"
              onClick={recording ? stop : start}
              aria-label={recording ? "Stop recording" : "Start recording"}
              className={`relative flex size-36 items-center justify-center rounded-full text-white shadow-xl transition hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-8 ${
                recording ? "bg-rose-600 shadow-rose-600/30 focus-visible:ring-rose-200" : "brand-gradient shadow-indigo-600/30 focus-visible:ring-indigo-200"
              }`}
            >
              {recording ? <Square className="size-10 fill-current" aria-hidden /> : <Mic className="size-12" aria-hidden />}
            </button>
          </div>

          <div className="mt-6 flex h-10 items-center gap-[3px]" aria-hidden>
            {levels.map((l, i) => (
              <span
                key={i}
                className={`w-1 rounded-full transition-[height] duration-100 ${recording ? "bg-rose-400" : "bg-slate-200"}`}
                style={{ height: `${Math.round(l * 40)}px` }}
              />
            ))}
          </div>

          <p className="mt-3 text-3xl font-semibold tabular-nums text-ink">
            {clock(seconds)}
            <span className="text-lg font-normal text-slate-400"> / {clock(MAX_SECONDS)}</span>
          </p>
          <p className="mt-2 max-w-sm text-center text-sm text-slate-500">
            {recording ? "Tap to stop when you're done. We'll fill the sheet straight away." : "Tap to record. Talk through each criterion with examples of what the candidate said or did."}
          </p>

          <ErrorNote message={error} />
          {pending && phase === "idle" && (
            <button
              type="button"
              onClick={() => submit({ audio: pending })}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <RotateCcw className="size-4" aria-hidden /> Retry with the same recording
              <span className="font-normal text-indigo-500">
                ({clock(seconds)} · {formatBytes(pending.size)})
              </span>
            </button>
          )}
          {!recording && (
            <button type="button" onClick={() => setTyping(true)} className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
              <Keyboard className="size-4" aria-hidden /> Type notes instead
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
