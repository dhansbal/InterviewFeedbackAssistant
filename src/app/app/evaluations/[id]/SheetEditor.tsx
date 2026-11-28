"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SheetView, sheetAsText } from "@/components/SheetView";
import { BottomBar, ErrorNote, Tag, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import type { EvaluationResult, TemplateStructure } from "@/lib/types";

type Props = {
  id: string;
  heading: string;
  date: string;
  template: TemplateStructure;
  initial: EvaluationResult;
  transcript: string;
  initialShareToken: string | null;
  roleId: string | null;
};

export function SheetEditor({ id, heading, date, template, initial, transcript, initialShareToken, roleId }: Props) {
  const [result, setResult] = useState(initial);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [shareToken, setShareToken] = useState(initialShareToken);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const first = useRef(true);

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

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2500);
  };

  async function copyText() {
    try {
      await navigator.clipboard.writeText(sheetAsText(heading, template, result));
      setMenuOpen(false);
      flash("Copied as text");
    } catch {
      setError("Your browser blocked copying. Use Export PDF instead.");
    }
  }

  async function setShare(enabled: boolean) {
    setError(null);
    const res = await fetch(`/api/evaluations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ share: enabled }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? "Could not change sharing.");
    setShareToken(data.shareToken);
    if (data.shareToken) {
      await navigator.clipboard.writeText(`${window.location.origin}/s/${data.shareToken}`).catch(() => {});
      flash("Share link copied");
    }
  }

  const shareUrl = shareToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/s/${shareToken}` : null;
  const gaps = result.fields.filter((f) => !f.assessed && !f.edited).length;
  const checks = result.fields.filter((f) => f.needs_check).length;

  return (
    <div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{heading}</h1>
          <p className="text-sm text-slate-500">
            {template.name} · {new Date(date).toLocaleDateString()}
            <span className="print:hidden">
              {" · "}
              {saveState === "saving" ? "Saving…" : saveState === "error" ? "Not saved, check your connection" : "Saved"}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-600">Recommendation:</span>
        <input
          className="rounded-full border border-green-300 bg-green-50 px-3 py-1 text-sm font-medium text-green-800 print:border-0"
          value={result.recommendation}
          onChange={(e) => setResult({ ...result, recommendation: e.target.value })}
          aria-label="Overall recommendation"
        />
      </div>

      {(gaps > 0 || checks > 0) && (
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          {gaps > 0 && <Tag tone="amber">{gaps} not assessed</Tag>}
          {checks > 0 && <Tag tone="red">{checks} need your check</Tag>}
        </div>
      )}

      <div className="mt-4">
        <SheetView template={template} result={result} onChange={setResult} />
      </div>

      <details className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 print:hidden">
        <summary className="cursor-pointer text-sm font-medium text-slate-700">Your notes (transcript)</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{transcript}</p>
      </details>

      {roleId && (
        <Link href={`/app/roles/${roleId}`} className="mt-6 block text-center text-sm font-medium text-accent underline print:hidden">
          Next candidate for this role
        </Link>
      )}

      <ErrorNote message={error} />

      <BottomBar>
        {menuOpen && (
          <div className="mb-3 space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
            <button className={`${secondaryButton} w-full`} onClick={copyText}>
              Copy as text
            </button>
            {shareUrl ? (
              <>
                <input className={`${inputClass} text-sm`} readOnly value={shareUrl} onFocus={(e) => e.target.select()} aria-label="Share link" />
                <div className="flex gap-2">
                  <button
                    className={`${secondaryButton} flex-1`}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                        flash("Share link copied");
                      } catch {
                        setError("Your browser blocked copying. Select the link above and copy it.");
                      }
                    }}
                  >
                    Copy link
                  </button>
                  <button className={`${secondaryButton} flex-1 text-red-600`} onClick={() => setShare(false)}>
                    Stop sharing
                  </button>
                </div>
              </>
            ) : (
              <button className={`${secondaryButton} w-full`} onClick={() => setShare(true)}>
                Create read-only share link
              </button>
            )}
          </div>
        )}
        {notice && <p className="mb-2 text-center text-sm text-green-700">{notice}</p>}
        <div className="flex gap-2">
          <button className={`${secondaryButton} px-4`} onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
            Share
          </button>
          <button className={primaryButton} onClick={() => window.print()}>
            Export PDF
          </button>
        </div>
      </BottomBar>
    </div>
  );
}
