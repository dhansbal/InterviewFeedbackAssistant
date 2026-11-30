"use client";

import { Check, CircleAlert, CircleCheck, Copy, Download, Eye, Link2, LoaderCircle, Mic, Pencil, Share2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EvaluationHeader } from "@/components/EvaluationHeader";
import { LinkIcon } from "@/components/pending";
import { SheetView, sheetAsText } from "@/components/SheetView";
import { Card, ErrorNote, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import { formatDate } from "@/lib/scores";
import type { EvaluationResult, TemplateStructure } from "@/lib/types";
import { FieldDictate } from "./FieldDictate";
import { RefineField } from "./RefineField";

type Props = {
  id: string;
  candidate: string;
  roleTitle: string;
  date: string;
  template: TemplateStructure;
  initial: EvaluationResult;
  transcript: string;
  initialShareToken: string | null;
  roleId: string | null;
};

export function SheetEditor({ id, candidate, roleTitle, date, template, initial, transcript, initialShareToken, roleId }: Props) {
  const [result, setResult] = useState(initial);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [shareToken, setShareToken] = useState(initialShareToken);
  const [shareBusy, setShareBusy] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mode, setMode] = useState<"preview" | "edit">("preview");
  const editing = mode === "edit";
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const first = useRef(true);

  useEffect(() => setOrigin(window.location.origin), []);

  // Autosave edits a moment after the user stops changing things.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/evaluations/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ result }),
        });
        setSaveState(res.ok ? "saved" : "error");
      } catch {
        setSaveState("error");
      }
    }, 800);
    return () => clearTimeout(t);
  }, [id, result]);

  // Explicit save: write now instead of waiting for the autosave pause, then show the result.
  async function saveNow() {
    setSaveState("saving");
    try {
      const res = await fetch(`/api/evaluations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ result }),
      });
      if (!res.ok) throw new Error();
      setSaveState("saved");
      setMode("preview");
      flash("Changes saved");
    } catch {
      setSaveState("error");
      setError("Couldn't save. Check your connection and tap Save again.");
    }
  }

  const saveButton = (cls: string) => (
    <button className={cls} onClick={saveNow} disabled={saveState === "saving"}>
      {saveState === "saving" ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
      {saveState === "saving" ? "Saving…" : "Save changes"}
    </button>
  );

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2500);
  };

  const heading = `${candidate} · ${roleTitle}`;
  // A voice note recorded against one field fills it, or is added to what's there.
  const dictate = (fieldId: string, label: string, compact?: boolean) => (
    <FieldDictate
      key={fieldId}
      label={label}
      compact={compact}
      onText={(text) =>
        text &&
        setResult((r) => ({
          ...r,
          fields: r.fields.map((f) =>
            f.field_id === fieldId ? { ...f, text: f.text ? `${f.text} ${text}` : text, assessed: true, edited: true, needs_check: false } : f,
          ),
        }))
      }
    />
  );
  const refine = (target: string, label: string) => (
    <RefineField key={target} evaluationId={id} target={target} label={label} result={result} onResult={setResult} />
  );
  const shareUrl = shareToken && origin ? `${origin}/s/${shareToken}` : null;

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      flash(done);
    } catch {
      setError("Your browser blocked copying. Select the text and copy it yourself.");
    }
  }

  async function setShare(enabled: boolean) {
    setError(null);
    setShareBusy(true);
    const res = await fetch(`/api/evaluations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ share: enabled }),
    });
    const data = await res.json().catch(() => ({}));
    setShareBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not change sharing.");
    setShareToken(data.shareToken);
    if (data.shareToken) await copy(`${window.location.origin}/s/${data.shareToken}`, "Share link copied");
  }

  const saveLabel = saveState === "saving" ? "Saving…" : saveState === "error" ? "Not saved, check your connection" : "All changes saved";

  const shareBlock = (
    <div>
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Link2 className="size-4 text-blue-600" aria-hidden /> Share with the recruiter
      </p>
      {shareUrl ? (
        <>
          <input className={`${inputClass} mt-3 py-2 text-sm`} readOnly value={shareUrl} onFocus={(e) => e.target.select()} aria-label="Share link" />
          <div className="mt-2 flex gap-2">
            <button className={`${secondaryButton} flex-1`} onClick={() => copy(shareUrl, "Share link copied")}>
              <Copy className="size-4" aria-hidden /> Copy link
            </button>
            <button className={`${secondaryButton} text-rose-600`} onClick={() => setShare(false)} disabled={shareBusy}>
              Stop sharing
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-500">A read-only link. No account needed to open it.</p>
          <button className={`${secondaryButton} mt-3 w-full`} onClick={() => setShare(true)} disabled={shareBusy}>
            {shareBusy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Share2 className="size-4" aria-hidden />} Create share link
          </button>
        </>
      )}
    </div>
  );

  const recommendationEditor = (
    <label className="block">
      <span className="text-sm font-semibold text-ink">Overall recommendation</span>
      <select
        className={`${inputClass} mt-2 py-2.5`}
        value={result.recommendation}
        onChange={(e) => setResult({ ...result, recommendation: e.target.value })}
      >
        {!["Recommended", "Rejected"].includes(result.recommendation) && <option value={result.recommendation}>{result.recommendation || "Choose…"}</option>}
        <option>Recommended</option>
        <option>Rejected</option>
      </select>
    </label>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
      <div className="min-w-0 space-y-3 md:space-y-5">
        <EvaluationHeader
          candidate={candidate}
          roleTitle={roleTitle}
          subtitle={
            <>
              {template.name} · {formatDate(date)}
              <span className={`ml-1 inline-flex items-center gap-1 align-middle print:hidden ${saveState === "error" ? "text-rose-600" : ""}`}>
                · <SaveIcon state={saveState} /> {saveLabel}
              </span>
            </>
          }
          result={result}
        />

        <div className="flex items-center justify-between gap-3 print:hidden">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="View">
            {([
              ["preview", "Preview", <Eye key="p" className="size-4" aria-hidden />],
              ["edit", "Edit", <Pencil key="e" className="size-4" aria-hidden />],
            ] as const).map(([value, label, icon]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => setMode(value)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  mode === value ? "bg-white text-ink shadow-sm" : "text-slate-600 hover:text-ink"
                }`}
              >
                {icon} {label}
              </button>
            ))}
          </div>
          <p className="hidden text-right text-xs text-slate-500 sm:block">
            {editing ? "Change any rating, answer or the summary. It saves as you go." : "This is how the evaluation sheet looks when shared or exported."}
          </p>
        </div>

        {editing && <Card className="print:hidden">{recommendationEditor}</Card>}

        {editing ? (
          <SheetView template={template} result={result} onChange={setResult} renderRefine={refine} renderDictate={dictate} />
        ) : (
          <SheetView template={template} result={result} onRequestEdit={() => setMode("edit")} renderRefine={refine} renderDictate={dictate} />
        )}

        <details className="group rounded-xl border border-slate-200/80 bg-white shadow-sm print:hidden lg:hidden">
          <summary className="flex cursor-pointer items-center gap-2 p-4 font-semibold text-ink md:p-5">
            <Mic className="size-4 text-blue-600" aria-hidden /> Your notes
          </summary>
          <p className="whitespace-pre-wrap px-4 pb-4 text-sm md:px-5 md:pb-5 leading-relaxed text-slate-600">{transcript}</p>
        </details>

        {roleId && (
          <Link
            href={`/app/new?role=${roleId}`}
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-blue-200 bg-blue-50/40 p-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 print:hidden lg:hidden"
          >
            <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> Record the next candidate
          </Link>
        )}
        <ErrorNote message={error} />
      </div>

      <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block lg:self-start print:hidden">
        <Card className="space-y-5">
          {editing && saveButton(`${primaryButton} !w-full`)}
          <button className={editing ? `${secondaryButton} w-full` : `${primaryButton} !w-full`} onClick={() => window.print()}>
            <Download className="size-4" aria-hidden /> Export PDF
          </button>
          <button className={`${secondaryButton} w-full`} onClick={() => copy(sheetAsText(heading, template, result), "Copied as text")}>
            <Copy className="size-4" aria-hidden /> Copy as text
          </button>
          <div className="border-t border-slate-100 pt-5">{shareBlock}</div>
        </Card>
        <Card>
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Mic className="size-4 text-blue-600" aria-hidden /> Your notes
          </p>
          <p className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{transcript}</p>
        </Card>
        {roleId && (
          <Link
            href={`/app/new?role=${roleId}`}
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-blue-200 bg-blue-50/40 p-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
          >
            <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> Record the next candidate
          </Link>
        )}
        {notice && (
          <p className="animate-rise flex items-center justify-center gap-1.5 text-sm font-medium text-emerald-700">
            <CircleCheck className="animate-pop size-4" aria-hidden /> {notice}
          </p>
        )}
      </aside>

      {/* Phone: sticky actions, with share and copy in a bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/80 bg-white/90 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 backdrop-blur lg:hidden print:hidden">
        {notice && (
          <p className="animate-rise mb-2 flex items-center justify-center gap-1.5 text-sm font-medium text-emerald-700">
            <CircleCheck className="animate-pop size-4" aria-hidden /> {notice}
          </p>
        )}
        <div className="mx-auto flex max-w-xl gap-2">
          <button className={`${secondaryButton} px-4`} onClick={() => setSheetOpen(true)} aria-expanded={sheetOpen}>
            <Share2 className="size-4" aria-hidden /> Share
          </button>
          {editing ? (
            saveButton(`${primaryButton} flex-1`)
          ) : (
            <button className={`${primaryButton} flex-1`} onClick={() => window.print()}>
              <Download className="size-4" aria-hidden /> Export PDF
            </button>
          )}
        </div>
      </div>

      {sheetOpen && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Share and copy">
          <button className="absolute inset-0 bg-slate-900/40" onClick={() => setSheetOpen(false)} aria-label="Close" />
          <div className="animate-rise absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-2xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="mb-4 flex items-center justify-between">
              <p className="font-semibold text-ink">Share and copy</p>
              <button onClick={() => setSheetOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {shareBlock}
            <button className={`${secondaryButton} mt-4 w-full`} onClick={() => copy(sheetAsText(heading, template, result), "Copied as text")}>
              <Copy className="size-4" aria-hidden /> Copy as text
            </button>
            <ErrorNote message={error} />
          </div>
        </div>
      )}
    </div>
  );
}

function SaveIcon({ state }: { state: "saved" | "saving" | "error" }) {
  if (state === "saving") return <LoaderCircle className="size-3.5 animate-spin" aria-hidden />;
  if (state === "error") return <CircleAlert className="size-3.5" aria-hidden />;
  return <CircleCheck key="ok" className="animate-pop size-3.5 text-emerald-600" aria-hidden />;
}
