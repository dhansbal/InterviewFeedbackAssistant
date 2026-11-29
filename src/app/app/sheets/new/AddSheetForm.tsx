"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileOrText } from "@/components/FileOrText";
import { startNavProgress } from "@/components/pending";
import { ActionBar, Card, ErrorNote, inputClass, primaryButton } from "@/components/ui";
import { fileProblem } from "@/lib/limits";

export function AddSheetForm({ kind, role }: { kind: "template" | "skills"; role?: { id: string; title: string; hasJd: boolean } | null }) {
  const router = useRouter();
  const [name, setName] = useState(role ? `${role.title} skills` : "");
  const [lines, setLines] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (kind === "skills") {
      if (!name.trim()) return setError("Give the skill set a name, such as the role.");
      if (!lines.trim()) return setError("Add at least one skill, one per line.");
      const form = new FormData();
      form.set("mode", "skills");
      form.set("name", name.trim());
      form.set("skills", lines);
      if (role) form.set("role_id", role.id);
      return post(form);
    }
    if (file && fileProblem(file)) return setError(`${file.name}: ${fileProblem(file)}`);
    if (!file && !text.trim()) return setError("Upload your evaluation template, or paste its text.");
    const form = new FormData();
    form.set("mode", "upload");
    if (file) form.set("tpl_file", file);
    else form.set("tpl_text", text);
    return post(form);
  }

  function suggest() {
    if (!role) return;
    const form = new FormData();
    form.set("mode", "suggest");
    form.set("role_id", role.id);
    return post(form);
  }

  async function post(form: FormData) {
    setBusy(true);
    try {
      const res = await fetch("/api/templates", { method: "POST", body: form });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(data.error);
      startNavProgress();
      router.push(role ? `/app/roles/${role.id}` : `/app/templates/${data.template.id}?next=/app/sheets`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <Card>
        {kind === "skills" ? (
          <div className="space-y-4">
            {role?.hasJd && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent-soft/60 px-4 py-3 text-sm text-slate-700">
                <span>Or let Debrief pick 4 to 6 skills from the {role.title} job description.</span>
                <button type="button" onClick={suggest} disabled={busy} className="font-semibold text-accent hover:underline disabled:opacity-50">
                  {busy ? "Picking skills… about 15 s" : "Suggest from the JD"}
                </button>
              </div>
            )}
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Name</span>
              <input className={`${inputClass} mt-1.5`} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. .NET Architect skills" maxLength={80} />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Skills, one per line</span>
              <span className="mt-0.5 block text-xs text-slate-500">Add what good looks like after a dash, if you like.</span>
              <textarea
                className={`${inputClass} mt-1.5 min-h-48 text-sm leading-relaxed`}
                value={lines}
                onChange={(e) => setLines(e.target.value)}
                placeholder={"C# and .NET - modern language features, async\nSolution architecture - trade-offs, scalability\nAzure"}
              />
            </label>
          </div>
        ) : (
          <FileOrText label="Evaluation template" hint="PDF, screenshot or text" file={file} setFile={setFile} text={text} setText={setText} />
        )}
      </Card>
      <ErrorNote message={error} />
      <ActionBar>
        <button className={primaryButton} onClick={submit} disabled={busy}>
          {busy && <LoaderCircle className="size-5 animate-spin" aria-hidden />}
          {kind === "skills" ? (busy ? "Saving…" : "Save skills") : busy ? "Reading your template… about 20 s" : "Read template"}
        </button>
      </ActionBar>
    </div>
  );
}
