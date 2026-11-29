"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export const MAX_SECONDS = 180;
const MIN_SECONDS = 10;
const BARS = 24;
const RING = 2 * Math.PI * 92;

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Big record button with a timer and a live level meter. Hands back the audio when stopped. */
export function VoiceNote({
  onRecorded,
  onUnavailable,
  onError,
  beforeStart,
}: {
  onRecorded: (audio: Blob, seconds: number) => void;
  onUnavailable: (message: string) => void;
  onError: (message: string | null) => void;
  /** Return an error message to block recording (e.g. a missing candidate name). */
  beforeStart?: () => string | null;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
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

  async function start() {
    onError(null);
    const blocked = beforeStart?.();
    if (blocked) return onError(blocked);
    const mimeType = pickMimeType();
    if (mimeType === null || !navigator.mediaDevices?.getUserMedia) {
      return onUnavailable("This browser can't record audio. Type your notes instead.");
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return onUnavailable("Microphone access was blocked. Allow it in your browser settings, or type your notes.");
    }

    chunks.current = [];
    const rec = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32000 } : undefined);
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      stopMeter();
      if (timer.current) clearInterval(timer.current);
      setRecording(false);
      const elapsed = (Date.now() - started.current) / 1000;
      if (elapsed < MIN_SECONDS) {
        onError("That was under 10 seconds. Record again and talk through each criterion.");
        return;
      }
      onRecorded(new Blob(chunks.current, { type: rec.mimeType || "audio/webm" }), Math.round(elapsed));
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
    setRecording(true);
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  const progress = Math.min(1, seconds / MAX_SECONDS);

  return (
    <div className="flex flex-col items-center py-2">
      <div className="relative flex size-40 items-center justify-center">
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
        {recording && <span className="absolute size-28 animate-ping rounded-full bg-rose-200/40" aria-hidden />}
        <button
          type="button"
          onClick={recording ? stop : start}
          aria-label={recording ? "Stop recording" : "Start recording"}
          className={`relative flex size-28 items-center justify-center rounded-full text-white shadow-xl transition hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-8 ${
            recording ? "bg-rose-600 shadow-rose-600/30 focus-visible:ring-rose-200" : "brand-gradient shadow-indigo-600/30 focus-visible:ring-indigo-200"
          }`}
        >
          {recording ? <Square className="size-8 fill-current" aria-hidden /> : <Mic className="size-10" aria-hidden />}
        </button>
      </div>

      <div className="mt-4 flex h-8 items-center gap-[3px]" aria-hidden>
        {levels.map((l, i) => (
          <span
            key={i}
            className={`w-1 rounded-full transition-[height] duration-100 ${recording ? "bg-rose-400" : "bg-slate-200"}`}
            style={{ height: `${Math.round(l * 32)}px` }}
          />
        ))}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-ink">
        {clock(seconds)}
        <span className="text-base font-normal text-slate-400"> / {clock(MAX_SECONDS)}</span>
      </p>
      <p className="mt-1 max-w-sm text-center text-sm text-slate-500">
        {recording ? "Tap to stop. You'll check the text before the sheet is filled." : "Tap to record. Talk through each criterion with examples."}
      </p>
    </div>
  );
}
