"use client";

import { ArrowUp, History, LoaderCircle, RotateCcw, Sparkles, X } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";
import type { EvaluationResult } from "@/lib/types";

const SUGGESTIONS = ["More concise", "More formal", "Add more detail", "Clearer concerns"];

type Props = {
  evaluationId: string;
  /** A field_id, or "summary". */
  target: string;
  label: string;
  result: EvaluationResult;
  onResult: Dispatch<SetStateAction<EvaluationResult>>;
};

/** Inline "Refine" for one written answer: the AI rewrites it, and its original text stays one tap away. */
export function RefineField({ evaluationId, target, label, result, onResult }: Props) {
  const [open, setOpen] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSummary = target === "summary";
  const original = isSummary ? result.original?.summary : result.original?.texts[target];
  const refined = isSummary ? result.original?.summary !== undefined : Boolean(result.original && target in result.original.texts);
  const last = (result.refinements ?? []).filter((r) => r.target === target).at(-1);

  async function send(text: string) {
    const ask = text.trim();
    if (ask.length < 2 || busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/evaluations/${evaluationId}/refine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, instruction: ask, text: isSummary ? result.summary : result.fields.find((f) => f.field_id === target)?.text ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.error ?? "The AI couldn't refine this. Try again.");
      setInstruction("");
      // Merge into the latest local state so unsaved edits elsewhere are kept.
      onResult((r) => ({
        ...r,
        summary: isSummary ? data.text : r.summary,
        fields: isSummary ? r.fields : r.fields.map((f) => (f.field_id === target ? { ...f, text: data.text, edited: true } : f)),
        original: data.original,
        refinements: data.refinements,
      }));
    } catch {
      setError("Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function revert() {
    const o = result.original;
    if (!o) return;
    const texts = { ...o.texts };
    let next: EvaluationResult;
    if (isSummary) {
      next = { ...result, summary: o.summary ?? result.summary, original: { texts } };
    } else {
      delete texts[target];
      next = {
        ...result,
        fields: result.fields.map((f) => (f.field_id === target ? { ...f, text: o.texts[target] } : f)),
        original: { summary: o.summary, texts },
      };
    }
    const remaining = (result.refinements ?? []).filter((r) => r.target !== target);
    next.refinements = remaining.length ? remaining : undefined;
    if (next.original && next.original.summary === undefined && !Object.keys(next.original.texts).length) next.original = undefined;
    onResult(next);
    setShowOriginal(false);
    setOpen(false);
  }

  const chip = "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold transition active:scale-95";

  return (
    <div className="mt-2 print:hidden">
      <div className="-ml-2 flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className={`${chip} ${open ? "bg-accent-soft text-accent" : "text-accent hover:bg-accent-soft"}`}
        >
          <Sparkles className="size-3.5" aria-hidden /> Refine
        </button>
        {refined && (
          <>
            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-200">Refined</span>
            <button type="button" onClick={() => setShowOriginal(!showOriginal)} aria-expanded={showOriginal} className={`${chip} text-slate-500 hover:bg-slate-100 hover:text-ink`}>
              <History className="size-3.5" aria-hidden /> {showOriginal ? "Hide original" : "Original"}
            </button>
            <button type="button" onClick={revert} className={`${chip} text-slate-500 hover:bg-rose-50 hover:text-rose-700`}>
              <RotateCcw className="size-3.5" aria-hidden /> Revert
            </button>
          </>
        )}
      </div>

      {refined && showOriginal && (
        <div className="animate-rise mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Original AI text</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-500">{original || "(empty)"}</p>
        </div>
      )}

      {open && (
        <div className="animate-rise mt-2 space-y-2 rounded-xl border border-accent/20 bg-accent-soft/40 p-2.5">
          {last && !busy && (
            <p className="flex gap-1.5 text-xs text-slate-600">
              <Sparkles className="mt-0.5 size-3 shrink-0 text-accent" aria-hidden />
              <span>
                <span className="font-medium text-ink">&ldquo;{last.instruction}&rdquo;</span> {last.reply}
              </span>
            </p>
          )}
          <div className="-mx-0.5 flex gap-1.5 overflow-x-auto px-0.5 [scrollbar-width:none]">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={busy}
                onClick={() => send(s)}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-accent/40 hover:text-accent active:scale-95 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              send(instruction);
            }}
          >
            <input
              value={instruction}
              onChange={(e) => setInstruction(e.target.value.slice(0, 500))}
              placeholder={busy ? "Rewriting…" : "Or say how to change it"}
              aria-label={`How should the AI change ${label}?`}
              disabled={busy}
              className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            <button
              type="submit"
              disabled={busy || instruction.trim().length < 2}
              aria-label="Refine"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition hover:bg-blue-700 active:scale-95 disabled:opacity-40"
            >
              {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <ArrowUp className="size-4" aria-hidden />}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          </form>
          {error && <p className="text-xs text-rose-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
