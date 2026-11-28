"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BottomBar, ErrorNote, inputClass, primaryButton } from "@/components/ui";

const MAX_SECONDS = 180;
const MIN_SECONDS = 10;
const STEPS = ["Transcribing your note", "Filling the sheet", "Checking evidence"];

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

  async function submit(payload: { audio?: Blob; notes?: string }) {
    setError(null);
    setPhase("processing");
    setStep(payload.audio ? 0 : 1); // typed notes skip transcription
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
    rec.start(1000);
    setPhase("recording");
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  if (phase === "processing") {
    return (
      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-live="polite">
        <p className="font-semibold">Filling the sheet for {label}</p>
        <p className="mt-1 text-sm text-slate-500">Usually 20 to 40 seconds.</p>
        <ol className="mt-4 space-y-2">
          {STEPS.map((s, i) => (
            <li key={s} className={`flex items-center gap-2 text-sm ${i <= step ? "text-slate-900" : "text-slate-400"}`}>
              <span
                className={`inline-block size-2.5 rounded-full ${
                  i < step ? "bg-green-500" : i === step ? "animate-pulse bg-accent" : "bg-slate-300"
                }`}
              />
              {s}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <label className="block">
        <span className="text-sm text-slate-600">Candidate initials</span>
        <input
          className={`${inputClass} mt-1`}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. R.K."
          maxLength={40}
          disabled={phase === "recording"}
        />
      </label>

      {typing ? (
        <div className="mt-6">
          <textarea
            className={`${inputClass} min-h-48`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How did it go? Cover each criterion you assessed, with examples of what the candidate said or did."
            aria-label="Interview notes"
          />
          <button type="button" onClick={() => setTyping(false)} className="mt-2 text-sm text-slate-500 underline">
            Record a voice note instead
          </button>
          <ErrorNote message={error} />
          <BottomBar>
            <button
              className={primaryButton}
              onClick={() => (label.trim() ? submit({ notes }) : setError("Add the candidate's initials first."))}
            >
              Fill the sheet
            </button>
          </BottomBar>
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center">
          <button
            type="button"
            onClick={phase === "recording" ? stop : start}
            aria-label={phase === "recording" ? "Stop recording" : "Start recording"}
            className={`flex size-32 items-center justify-center rounded-full border-4 transition ${
              phase === "recording"
                ? "border-red-500 bg-red-50"
                : "border-accent bg-accent-soft hover:bg-blue-100"
            }`}
          >
            {phase === "recording" ? (
              <span className="size-9 rounded-md bg-red-500" />
            ) : (
              <span className="size-12 rounded-full bg-accent" />
            )}
          </button>
          <p className="mt-4 text-sm text-slate-500">{phase === "recording" ? "Tap to stop" : "Tap to record"}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {clock(seconds)} / {clock(MAX_SECONDS)}
          </p>
          <p className="mt-2 text-center text-sm text-slate-500">
            Talk through each criterion, with examples of what the candidate said or did.
          </p>
          <ErrorNote message={error} />
          {pending && phase === "idle" && (
            <button type="button" onClick={() => submit({ audio: pending })} className="mt-3 text-sm font-medium text-accent underline">
              Retry with the same recording
            </button>
          )}
          {phase === "idle" && (
            <button type="button" onClick={() => setTyping(true)} className="mt-8 text-sm text-slate-500 underline">
              Type notes instead
            </button>
          )}
        </div>
      )}
    </div>
  );
}
