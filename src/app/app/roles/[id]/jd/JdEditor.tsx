"use client";

import { Check, FileUp, LoaderCircle, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileOrText } from "@/components/FileOrText";
import { ActionBar, Card, ErrorNote, inputClass, primaryButton } from "@/components/ui";
import { fileProblem } from "@/lib/limits";

/** Edit a role's job description as text, or replace it with a new file. Skills stay as they are. */
export function JdEditor({ roleId, initialText }: { roleId: string; initialText: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"edit" | "replace">(initialText.trim() ? "edit" : "replace");
  const [text, setText] = useState(initialText);
  const [file, setFile] = useState<File | null>(null);
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    const form = new FormData();
    if (mode === "edit") {
      if (!text.trim()) return setError("The job description is empty. Add some text, or replace it with a file.");
      form.set("jd_text", text);
    } else {
      if (file && fileProblem(file)) return setError(`${file.name}: ${fileProblem(file)}`);
      if (!file && !pasted.trim()) return setError("Upload the job description, or paste its text.");
      if (file) form.set("jd_file", file);
      else form.set("jd_text", pasted);
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/roles/${roleId}`, { method: "PATCH", body: form });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
      router.push(`/app/roles/${roleId}`);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const tab = (value: "edit" | "replace", label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      onClick={() => setMode(value)}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
        mode === value ? "bg-white text-ink shadow-sm" : "text-slate-600 hover:text-ink"
      }`}
    >
      {icon} {label}
    </button>
  );

  return (
    <>
      <Card className="mt-4 space-y-4 md:mt-6">
        {initialText.trim() && (
          <div className="inline-grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="How to change it">
            {tab("edit", "Edit text", <Pencil className="size-4" aria-hidden />)}
            {tab("replace", "Replace", <FileUp className="size-4" aria-hidden />)}
          </div>
        )}
        {mode === "edit" ? (
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Job description</span>
            <textarea className={`${inputClass} mt-1.5 min-h-[24rem] text-[15px] leading-relaxed`} value={text} onChange={(e) => setText(e.target.value)} aria-label="Job description" />
            <span className="mt-1 block text-xs text-slate-400">Start a line with &ldquo;- &rdquo; for a bullet. Skills stay as they are.</span>
          </label>
        ) : (
          <FileOrText
            label="Job description"
            hint="This replaces the current job description. Skills stay as they are."
            file={file}
            setFile={setFile}
            text={pasted}
            setText={setPasted}
          />
        )}
      </Card>
      <ErrorNote message={error} />
      <ActionBar>
        <button className={primaryButton} onClick={save} disabled={busy} aria-busy={busy}>
          {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
          {busy ? "Saving…" : "Save job description"}
        </button>
      </ActionBar>
    </>
  );
}
