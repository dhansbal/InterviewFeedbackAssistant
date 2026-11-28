"use client";

import { Bookmark, Check, FileText, FileUp, Keyboard, LoaderCircle, ShieldCheck, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { startNavProgress } from "@/components/pending";
import { useEffect, useState, type ReactNode } from "react";
import { ActionBar, Card, ErrorNote, inputClass, primaryButton } from "@/components/ui";
import {
  ACCEPTED_FILE_TYPES,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
  fileProblem,
  fileTypeLabel,
  formatBytes,
} from "@/lib/limits";

type Mode = "saved" | "upload" | "skip";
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
function FileOrText({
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

function OptionTile({
  checked,
  onSelect,
  icon,
  title,
  body,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  icon: ReactNode;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border p-4 transition ${
        checked ? "border-indigo-500 bg-indigo-50/50 ring-4 ring-indigo-100" : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input type="radio" name="template_mode" className="sr-only" checked={checked} onChange={onSelect} />
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
            checked ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
          }`}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">{title}</span>
          <span className="block text-sm text-slate-500">{body}</span>
        </span>
        <span
          className={`mt-1 size-5 shrink-0 rounded-full border-2 ${checked ? "border-indigo-600 bg-indigo-600 ring-2 ring-inset ring-white" : "border-slate-300"}`}
          aria-hidden
        />
      </label>
      {checked && children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function NewRoleForm({ templates }: { templates: { id: string; name: string }[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");
  const [mode, setMode] = useState<Mode>(templates.length ? "saved" : "upload");
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [tplFile, setTplFile] = useState<File | null>(null);
  const [tplText, setTplText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    if (!title.trim()) return setError("Add a role title.");
    const bad = [jdFile, mode === "upload" ? tplFile : null].find((f) => f && fileProblem(f));
    if (bad) return setError(`${bad.name}: ${fileProblem(bad)}`);
    if (mode === "upload" && !tplFile && !tplText.trim()) return setError("Upload your evaluation sheet, or paste its text.");
    if (mode === "skip" && !jdFile && !jdText.trim()) return setError("Add a job description so we can suggest criteria.");

    const form = new FormData();
    form.set("title", title.trim());
    if (jdFile) form.set("jd_file", jdFile);
    else form.set("jd_text", jdText);
    form.set("template_mode", mode);
    if (mode === "saved") form.set("template_id", templateId);
    if (mode === "upload") {
      if (tplFile) form.set("tpl_file", tplFile);
      else form.set("tpl_text", tplText);
    }

    setBusy(true);
    try {
      const res = await fetch("/api/roles", { method: "POST", body: form });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(data.error);
      startNavProgress();
      router.push(data.confirmTemplateId ? `/app/templates/${data.confirmTemplateId}?role=${data.roleId}` : `/app/roles/${data.roleId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  const reading = mode !== "saved" || Boolean(jdFile);

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <div className="space-y-6">
        <Card>
          <h2 className="font-semibold text-ink">The role</h2>
          <label className="mt-4 block">
            <span className="text-sm font-medium text-slate-700">Role title</span>
            <input
              className={`${inputClass} mt-2`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Backend Engineer"
              maxLength={120}
            />
          </label>
          <div className="mt-5">
            <FileOrText
              label="Job description"
              hint="Job ad, PDF or a screenshot"
              optional
              file={jdFile}
              setFile={setJdFile}
              text={jdText}
              setText={setJdText}
            />
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-ink">Evaluation sheet</h2>
          <p className="mt-1 text-sm text-slate-500">The form you fill after each interview.</p>
          <div className="mt-4 space-y-3" role="radiogroup" aria-label="Evaluation sheet">
            {templates.length > 0 && (
              <OptionTile
                checked={mode === "saved"}
                onSelect={() => setMode("saved")}
                icon={<Bookmark className="size-5" aria-hidden />}
                title="Use a saved sheet"
                body="One you've already set up"
              >
                <select className={inputClass} value={templateId} onChange={(e) => setTemplateId(e.target.value)} aria-label="Saved sheet">
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </OptionTile>
            )}
            <OptionTile
              checked={mode === "upload"}
              onSelect={() => setMode("upload")}
              icon={<FileUp className="size-5" aria-hidden />}
              title="Upload my company's sheet"
              body="PDF, screenshot or pasted text. You'll check what we read."
            >
              <FileOrText
                label="Your evaluation sheet"
                hint="Scanned form, PDF or a screenshot"
                file={tplFile}
                setFile={setTplFile}
                text={tplText}
                setText={setTplText}
              />
            </OptionTile>
            <OptionTile
              checked={mode === "skip"}
              onSelect={() => setMode("skip")}
              icon={<Sparkles className="size-5" aria-hidden />}
              title="I don't have one"
              body="We'll suggest 4 to 6 criteria from the job description"
            />
          </div>
        </Card>

        <ErrorNote message={error} />
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="bg-gradient-to-br from-white to-indigo-50/60">
          <h2 className="font-semibold text-ink">What happens next</h2>
          <ol className="mt-4 space-y-4 text-sm">
            {[
              ["Check the sheet", "We show the sections and fields we read. Fix anything in a minute."],
              ["Record after each interview", "Talk for up to 3 minutes. Typing works too."],
              ["Review, export, share", "Every rating comes with your words as evidence."],
            ].map(([t, b], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-medium text-ink">{t}</span>
                  <span className="text-slate-500">{b}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
        <p className="flex items-start gap-2 px-1 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
          Files are read once to set up the role and aren&apos;t stored. Only the text and sheet structure are saved.
        </p>
        <div className="hidden lg:block">
          <button className={`${primaryButton} !w-full`} onClick={submit} disabled={busy}>
            {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
            {busy ? (reading ? "Reading your files…" : "Saving…") : "Continue"}
          </button>
          {busy && reading && <p className="mt-2 text-center text-xs text-slate-500">Usually about 20 seconds</p>}
        </div>
      </aside>

      <div className="lg:hidden">
        <ActionBar>
          <button className={primaryButton} onClick={submit} disabled={busy}>
            {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
            {busy ? (reading ? "Reading your files… about 20 s" : "Saving…") : "Continue"}
          </button>
        </ActionBar>
      </div>
    </div>
  );
}
