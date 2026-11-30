"use client";

import {
  ArrowUp,
  History,
  LoaderCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Card, ErrorNote, IconChip } from "@/components/ui";
import type { EvaluationResult } from "@/lib/types";

const SUGGESTIONS = [
  "Make it more concise",
  "More formal tone",
  "Expand on technical skills",
  "Make concerns clearer",
];

type Props = {
  id: string;
  result: EvaluationResult;
  onResult: (next: EvaluationResult) => void;
  view: "refined" | "original";
  onView: (view: "refined" | "original") => void;
};

/** The interviewer asks the AI to rewrite the written feedback; the AI's original text stays one tap away. */
export function RefineFeedback({ id, result, onResult, view, onView }: Props) {
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRevert, setConfirmRevert] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const turns = result.refinements ?? [];
  const refined = Boolean(result.original);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [turns.length, busy]);

  async function send(text: string) {
    const ask = text.trim();
    if (ask.length < 2 || busy) return;
    setError(null);
    setBusy(ask);
    setInstruction("");
    try {
      const res = await fetch(`/api/evaluations/${id}/refine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction: ask }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setInstruction(ask);
        setError(
          data.error ?? "The AI couldn't refine the feedback. Try again.",
        );
      } else {
        onResult(data.result);
        onView("refined");
      }
    } catch {
      setInstruction(ask);
      setError("Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  function revert() {
    const original = result.original;
    if (!original) return;
    onResult({
      ...result,
      summary: original.summary,
      fields: result.fields.map((f) =>
        f.field_id in original.texts
          ? { ...f, text: original.texts[f.field_id] }
          : f,
      ),
      original: undefined,
      refinements: undefined,
    });
    onView("refined");
    setConfirmRevert(false);
  }

  return (
    <Card className="!p-0 print:hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 md:px-5">
        <IconChip className="size-8">
          <Sparkles className="size-4" aria-hidden />
        </IconChip>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">Refine feedback</p>
          <p className="truncate text-xs text-slate-500">
            Ask the AI to rewrite the written feedback. Ratings stay as they
            are.
          </p>
        </div>
        {refined && (
          <div
            className="grid shrink-0 grid-cols-2 gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs font-semibold"
            role="tablist"
            aria-label="Which text to show"
          >
            {(["refined", "original"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => onView(v)}
                className={`rounded-md px-2.5 py-1.5 capitalize transition ${view === v ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink"}`}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>

      {(turns.length > 0 || busy) && (
        <ol
          ref={listRef}
          className="max-h-72 space-y-3 overflow-y-auto px-4 py-3 md:px-5"
          aria-live="polite"
        >
          {turns.map((t, i) => (
            <li key={i} className="animate-rise space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent px-3 py-2 text-sm text-white">
                {t.instruction}
              </p>
              <p className="flex w-fit max-w-[90%] gap-2 rounded-2xl rounded-bl-md bg-slate-100 px-3 py-2 text-sm text-slate-700">
                <Sparkles
                  className="mt-0.5 size-3.5 shrink-0 text-accent"
                  aria-hidden
                />{" "}
                {t.reply}
              </p>
            </li>
          ))}
          {busy && (
            <li className="animate-rise space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent px-3 py-2 text-sm text-white">
                {busy}
              </p>
              <p className="flex w-fit items-center gap-2 rounded-2xl rounded-bl-md bg-slate-100 px-3 py-2 text-sm text-slate-500">
                <LoaderCircle
                  className="size-3.5 animate-spin text-accent"
                  aria-hidden
                />{" "}
                Rewriting the feedback…
              </p>
            </li>
          )}
        </ol>
      )}

      <div
        className={`space-y-2.5 px-4 py-3 md:px-5 ${turns.length || busy ? "border-t border-slate-100" : ""}`}
      >
        {!turns.length && !busy && (
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-accent/40 hover:bg-accent-soft hover:text-accent active:scale-95"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(instruction);
          }}
        >
          <textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value.slice(0, 500))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(instruction);
              }
            }}
            rows={1}
            placeholder="e.g. Shorten the summary to two lines"
            aria-label="How should the AI change the feedback?"
            className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 [field-sizing:content]"
            disabled={Boolean(busy)}
          />
          <button
            type="submit"
            disabled={Boolean(busy) || instruction.trim().length < 2}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Refine"
          >
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <ArrowUp className="size-4" aria-hidden />
            )}
          </button>
        </form>
        <ErrorNote message={error} />
        {refined &&
          (confirmRevert ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-600">
                Go back to the AI&apos;s original text? Your refinements will be
                cleared.
              </span>
              <button
                type="button"
                onClick={revert}
                className="rounded-md bg-rose-50 px-2 py-1 font-semibold text-rose-700 hover:bg-rose-100"
              >
                Revert
              </button>
              <button
                type="button"
                onClick={() => setConfirmRevert(false)}
                className="rounded-md px-2 py-1 font-semibold text-slate-500 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <History className="size-3.5" aria-hidden /> The original AI
                text is kept.
              </span>
              <button
                type="button"
                onClick={() => setConfirmRevert(true)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-ink"
              >
                <RotateCcw className="size-3.5" aria-hidden /> Revert to
                original
              </button>
            </div>
          ))}
      </div>
    </Card>
  );
}
