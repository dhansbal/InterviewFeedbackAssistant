"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BottomBar, ErrorNote, inputClass, primaryButton } from "@/components/ui";
import { ACCEPTED_FILE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/limits";

type Mode = "saved" | "upload" | "skip";
const ACCEPT = ACCEPTED_FILE_TYPES.join(",");

/** A file picker with a paste-text fallback. */
function FileOrText({
  name,
  label,
  hint,
  file,
  setFile,
  text,
  setText,
}: {
  name: string;
  label: string;
  hint: string;
  file: File | null;
  setFile: (f: File | null) => void;
  text: string;
  setText: (t: string) => void;
}) {
  const [paste, setPaste] = useState(false);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-slate-600">{label}</span>
        <button type="button" onClick={() => setPaste(!paste)} className="text-sm text-accent underline">
          {paste ? "Upload a file instead" : "Paste text instead"}
        </button>
      </div>
      {paste ? (
        <textarea
          className={`${inputClass} mt-1 min-h-32`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the text here"
          aria-label={label}
        />
      ) : (
        <label className="mt-1 flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-slate-300 bg-white px-3 py-5 text-center hover:border-accent">
          <span className="font-medium text-slate-800">{file ? file.name : "Choose a file"}</span>
          <span className="mt-0.5 text-xs text-slate-500">{hint}</span>
          <input
            type="file"
            name={name}
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
      )}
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

  const tooBig = [jdFile, tplFile].find((f) => f && f.size > MAX_UPLOAD_BYTES);

  async function submit() {
    setError(null);
    if (!title.trim()) return setError("Add a role title.");
    if (tooBig) return setError(`${tooBig.name} is over 4 MB. Use a smaller file or paste the text.`);
    if (mode === "upload" && !tplFile && !tplText.trim()) {
      return setError("Upload your evaluation sheet, or paste its text.");
    }
    if (mode === "skip" && !jdFile && !jdText.trim()) {
      return setError("Add a job description so we can suggest criteria.");
    }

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
      router.push(
        data.confirmTemplateId
          ? `/app/templates/${data.confirmTemplateId}?role=${data.roleId}`
          : `/app/roles/${data.roleId}`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  const option = (value: Mode, label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-3 py-2">
      <input
        type="radio"
        name="template_mode"
        className="mt-1 size-4 accent-blue-600"
        checked={mode === value}
        onChange={() => setMode(value)}
      />
      <span>
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-slate-500">{hint}</span>
      </span>
    </label>
  );

  return (
    <div className="mt-6 space-y-6">
      <label className="block">
        <span className="text-sm text-slate-600">Role title</span>
        <input
          className={`${inputClass} mt-1`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Backend Engineer"
          maxLength={120}
        />
      </label>

      <FileOrText
        name="jd_file"
        label="Job description (optional)"
        hint="PDF, image or text file"
        file={jdFile}
        setFile={setJdFile}
        text={jdText}
        setText={setJdText}
      />

      <fieldset>
        <legend className="text-sm text-slate-600">Evaluation sheet</legend>
        <div className="mt-1 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white px-3">
          {templates.length > 0 && option("saved", "Use a saved sheet", "Pick one you've set up before")}
          {mode === "saved" && templates.length > 0 && (
            <select
              className={`${inputClass} mb-3`}
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              aria-label="Saved sheet"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          {option("upload", "Upload my company's sheet", "PDF, screenshot or pasted text")}
          {option("skip", "I don't have one", "We'll suggest criteria from the job description")}
        </div>
      </fieldset>

      {mode === "upload" && (
        <FileOrText
          name="tpl_file"
          label="Your evaluation sheet"
          hint="PDF, PNG or JPG, up to 4 MB"
          file={tplFile}
          setFile={setTplFile}
          text={tplText}
          setText={setTplText}
        />
      )}

      <ErrorNote message={error} />

      <BottomBar>
        <button className={primaryButton} onClick={submit} disabled={busy}>
          {busy ? (mode === "saved" ? "Saving…" : "Reading your files… (about 20 seconds)") : "Continue"}
        </button>
      </BottomBar>
    </div>
  );
}
