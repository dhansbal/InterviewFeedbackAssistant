"use client";

import { LoaderCircle, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileOrText } from "@/components/FileOrText";
import { ActionBar, Card, ErrorNote, inputClass, primaryButton } from "@/components/ui";
import { fileProblem } from "@/lib/limits";

/**
 * Creates a role from its title and JD, or replaces an existing role's JD,
 * then opens the role. Doesn't start a debrief.
 */
export function AddRoleForm({ roleId = null }: { roleId?: string | null }) {
  const replacing = Boolean(roleId);
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    if (!replacing && !title.trim()) return setError("Add a job title.");
    if (file && fileProblem(file)) return setError(`${file.name}: ${fileProblem(file)}`);
    if (!file && !text.trim()) return setError("Upload the job description, or paste its text.");
    const form = new FormData();
    if (!replacing) form.set("title", title.trim());
    if (file) form.set("jd_file", file);
    else form.set("jd_text", text);
    setBusy(true);
    try {
      const res = await fetch(replacing ? `/api/roles/${roleId}` : "/api/roles", { method: replacing ? "PATCH" : "POST", body: form });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
      router.push(`/app/roles/${roleId ?? data.roleId}`);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const button = (
    <button className={primaryButton} onClick={save} disabled={busy} aria-busy={busy}>
      {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
      {busy ? (replacing ? "Reading the JD…" : "Reading the JD and picking skills…") : replacing ? "Save job description" : "Save role"}
    </button>
  );

  return (
    <>
      <Card className="mt-4 space-y-5 md:mt-6">
        {!replacing && (
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Job title</span>
            <input className={`${inputClass} mt-1.5`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior Backend Engineer" maxLength={120} />
          </label>
        )}
        <FileOrText
          label="Job description"
          hint={replacing ? "This replaces the current job description. Skills stay as they are." : "We'll pick the skills to rate from it. You can edit them later."}           file={file}
          setFile={setFile}
          text={text}
          setText={setText}
        />
      </Card>
      <ErrorNote message={error} />
      <ActionBar>{button}</ActionBar>
    </>
  );
}
