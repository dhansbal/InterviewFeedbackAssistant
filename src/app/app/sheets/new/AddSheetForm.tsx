"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileOrText } from "@/components/FileOrText";
import { startNavProgress } from "@/components/pending";
import { ActionBar, Card, ErrorNote, primaryButton } from "@/components/ui";
import { fileProblem } from "@/lib/limits";

export function AddSheetForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (file && fileProblem(file)) return setError(`${file.name}: ${fileProblem(file)}`);
    if (!file && !text.trim()) return setError("Upload your evaluation sheet, or paste its text.");
    const form = new FormData();
    form.set("mode", "upload");
    if (file) form.set("tpl_file", file);
    else form.set("tpl_text", text);
    setBusy(true);
    try {
      const res = await fetch("/api/templates", { method: "POST", body: form });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(data.error);
      startNavProgress();
      router.push(`/app/templates/${data.template.id}?next=/app/sheets`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <Card>
        <FileOrText label="Evaluation sheet" hint="PDF, screenshot or text" file={file} setFile={setFile} text={text} setText={setText} />
      </Card>
      <ErrorNote message={error} />
      <ActionBar>
        <button className={primaryButton} onClick={submit} disabled={busy}>
          {busy && <LoaderCircle className="size-5 animate-spin" aria-hidden />}
          {busy ? "Reading your evaluation sheet… about 20 s" : "Read evaluation sheet"}
        </button>
      </ActionBar>
    </div>
  );
}
