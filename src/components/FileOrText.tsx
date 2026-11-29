"use client";

import { Check, FileText, FileUp, Keyboard, X } from "lucide-react";
import { useEffect, useState } from "react";
import { inputClass } from "@/components/ui";
import {
  ACCEPTED_FILE_TYPES,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
  fileProblem,
  fileTypeLabel,
  formatBytes,
} from "@/lib/limits";

const ACCEPT = ACCEPTED_FILE_TYPES.join(",");

/** The picked file: type, size against the limit, a thumbnail for images, and whether it can be used. */
function SelectedFile({ file, onRemove }: { file: File; onRemove: () => void }) {
  const problem = fileProblem(file);
  const [thumb, setThumb] = useState<string | null>(null);

  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setThumb(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pct = Math.min(100, Math.round((file.size / MAX_UPLOAD_BYTES) * 100));
  return (
    <div
      className={`mt-2 rounded-xl border px-4 py-3 ${problem ? "border-rose-200 bg-rose-50/60" : "border-indigo-200 bg-indigo-50/50"}`}
    >
      <div className="flex items-center gap-3">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
          <img src={thumb} alt="" className="size-12 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 ring-1 ring-slate-200">
            <FileText className="size-5" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink" title={file.name}>
            {file.name}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
              {fileTypeLabel(file)}
            </span>
            <span>
              {formatBytes(file.size)} of {MAX_UPLOAD_LABEL}
            </span>
            {!problem && (
              <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700">
                <Check className="size-3" aria-hidden /> Ready
              </span>
            )}
          </p>
        </div>
        <button type="button" onClick={onRemove} className="rounded-lg p-1.5 text-slate-500 hover:bg-white" aria-label={`Remove ${file.name}`}>
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white" aria-hidden>
        <div className={`h-full rounded-full ${problem ? "bg-rose-500" : "bg-indigo-500"}`} style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Drop a file, pick one, or switch to pasting text. */
export function FileOrText({
  label,
  hint,
  file,
  setFile,
  text,
  setText,
  optional = false,
}: {
  label: string;
  hint: string;
  file: File | null;
  setFile: (f: File | null) => void;
  text: string;
  setText: (t: string) => void;
  optional?: boolean;
}) {
  const [paste, setPaste] = useState(false);
  const [over, setOver] = useState(false);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">
          {label} {optional && <span className="font-normal text-slate-400">(optional)</span>}
        </span>
        <button
          type="button"
          onClick={() => setPaste(!paste)}
          className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline"
        >
          {paste ? <FileUp className="size-3.5" aria-hidden /> : <Keyboard className="size-3.5" aria-hidden />}
          {paste ? "Upload a file" : "Paste text"}
        </button>
      </div>
      {paste ? (
        <textarea
          className={`${inputClass} mt-2 min-h-36 text-[15px]`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the text here"
          aria-label={label}
        />
      ) : null}
      {paste ? (
        <p className="mt-1 text-right text-xs text-slate-400">{text.length.toLocaleString()} characters</p>
      ) : file ? (
        <SelectedFile file={file} onRemove={() => setFile(null)} />
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) setFile(f);
          }}
          className={`mt-2 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
            over ? "border-indigo-400 bg-indigo-50" : "border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/40"
          }`}
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm">
            <FileUp className="size-5" aria-hidden />
          </span>
          <span className="mt-3 text-sm font-medium text-ink">
            <span className="text-indigo-600">Choose a file</span>
            <span className="hidden md:inline"> or drag it here</span>
          </span>
          <span className="mt-1 text-xs text-slate-500">{hint}</span>
          <span className="mt-2 flex flex-wrap justify-center gap-1" aria-hidden>
            {["PDF", "PNG", "JPG", "TXT"].map((t) => (
              <span key={t} className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-200">
                {t}
              </span>
            ))}
            <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-200">
              Max {MAX_UPLOAD_LABEL}
            </span>
          </span>
          <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      )}
    </div>
  );
}
