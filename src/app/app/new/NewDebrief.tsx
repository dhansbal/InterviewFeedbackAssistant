"use client";

import {
  Briefcase,
  Check,
  ChevronDown,
  FileText,
  Keyboard,
  LoaderCircle,
  Mic,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FileOrText } from "@/components/FileOrText";
import { startNavProgress } from "@/components/pending";
import { ActionBar, Card, ErrorNote, Tag, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import { fileProblem } from "@/lib/limits";
import type { TemplateStructure } from "@/lib/types";
import { VoiceNote, clock } from "./VoiceNote";

export type RoleOption = { id: string; title: string; jd_text: string; template_id: string | null };
export type SheetOption = { id: string; name: string; structure: TemplateStructure };

type Step = 1 | 2 | 3 | 4;
const STEPS = ["Role", "Evaluation sheet", "Notes", "Evaluation"];
const MIN_WORDS = 12;
const NEW = "new";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

async function send(url: string, init: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}

function Stepper({ step, onBack }: { step: Step; onBack: (s: Step) => void }) {
  return (
    <ol className="flex items-center gap-1.5 text-sm sm:gap-2" aria-label="Progress">
      {STEPS.map((label, i) => {
        const n = (i + 1) as Step;
        const done = n < step;
        const current = n === step;
        const dot = (
          <span
            className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              done ? "bg-indigo-600 text-white" : current ? "bg-indigo-100 text-indigo-700 ring-2 ring-indigo-600" : "bg-slate-100 text-slate-500"
            }`}
          >
            {done ? <Check className="size-3.5" aria-hidden /> : n}
          </span>
        );
        return (
          <li key={label} className="flex items-center gap-1.5 sm:gap-2" aria-current={current ? "step" : undefined}>
            {done && step < 4 ? (
              <button type="button" onClick={() => onBack(n)} className="flex items-center gap-1.5 rounded-lg hover:text-indigo-700">
                {dot}
                <span className="hidden text-slate-600 sm:inline">{label}</span>
              </button>
            ) : (
              <>
                {dot}
                <span className={`${current ? "font-semibold text-ink" : "hidden text-slate-500 sm:inline"}`}>{label}</span>
              </>
            )}
            {n < STEPS.length && <span className="h-px w-4 bg-slate-300 sm:w-8" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

/** A selectable row in a list of roles or sheets. */
function Choice({
  checked,
  onSelect,
  icon,
  title,
  meta,
  name,
}: {
  checked: boolean;
  onSelect: () => void;
  icon: ReactNode;
  title: string;
  meta?: ReactNode;
  name: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition ${
        checked ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100" : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onSelect} />
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${checked ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"}`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-ink">{title}</span>
        {meta && <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">{meta}</span>}
      </span>
      <span
        className={`size-5 shrink-0 rounded-full border-2 ${checked ? "border-indigo-600 bg-indigo-600 ring-2 ring-inset ring-white" : "border-slate-300"}`}
        aria-hidden
      />
    </label>
  );
}

/** The sheet's sections and fields at a glance. */
function SheetPreview({ sheet }: { sheet: TemplateStructure }) {
  const { min, max, labels } = sheet.scale;
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        Rating scale {min} to {max}
        {labels.length ? `: ${labels.join(", ")}` : ""}
      </p>
      {sheet.sections.map((s) => (
        <div key={s.title}>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{s.title}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {s.fields.map((f) => (
              <li key={f.id} className="rounded-lg bg-white px-2.5 py-1 text-sm text-slate-700 ring-1 ring-inset ring-slate-200">
                {f.label}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon: ReactNode }[] }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
            value === o.value ? "bg-white text-ink shadow-sm" : "text-slate-600 hover:text-ink"
          }`}
        >
          {o.icon} {o.label}
        </button>
      ))}
    </div>
  );
}

export function NewDebrief({
  initialRoles,
  initialSheets,
  startRole,
  startSheet,
  addRole = false,
}: {
  initialRoles: RoleOption[];
  initialSheets: SheetOption[];
  startRole: string | null;
  startSheet: string | null;
  addRole?: boolean;
}) {
  const router = useRouter();
  const [roles, setRoles] = useState(initialRoles);
  const [sheets, setSheets] = useState(initialSheets);

  const preRole = initialRoles.find((r) => r.id === startRole) ?? null;
  const preSheet = initialSheets.find((s) => s.id === startSheet) ?? null;
  const [step, setStep] = useState<Step>(preRole ? (preSheet ? 3 : 2) : 1);

  // Step 1: role and job description
  const [roleId, setRoleId] = useState<string>(addRole ? NEW : preRole?.id ?? initialRoles[0]?.id ?? NEW);
  const [title, setTitle] = useState("");
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");
  const [replaceJd, setReplaceJd] = useState(false);
  const [jdOpen, setJdOpen] = useState(false);

  // Step 2: evaluation sheet
  const [sheetId, setSheetId] = useState<string>(preSheet?.id ?? preRole?.template_id ?? initialSheets[0]?.id ?? NEW);
  const [sheetMode, setSheetMode] = useState<"upload" | "suggest">("upload");
  const [tplFile, setTplFile] = useState<File | null>(null);
  const [tplText, setTplText] = useState("");

  // Step 3: notes
  const [candidate, setCandidate] = useState("");
  const [notesMode, setNotesMode] = useState<"voice" | "type">("voice");
  const [notes, setNotes] = useState("");
  const [voice, setVoice] = useState<"record" | "transcribing" | "review">("record");
  const [audio, setAudio] = useState<{ blob: Blob; seconds: number } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fillStep, setFillStep] = useState(0);

  const role = roles.find((r) => r.id === roleId) ?? null;
  const sheet = sheets.find((s) => s.id === sheetId) ?? null;
  const needsJd = role !== null && (!role.jd_text.trim() || replaceJd);

  useEffect(() => {
    setError(null);
    window.scrollTo({ top: 0 });
  }, [step]);

  const criteria = useMemo(() => {
    const fields = sheet?.structure.sections.flatMap((s) => s.fields) ?? [];
    const rated = fields.filter((f) => f.type === "rating");
    return rated.length ? rated : fields;
  }, [sheet]);

  function jdForm(): FormData | string {
    if (jdFile) {
      const problem = fileProblem(jdFile);
      if (problem) return `${jdFile.name}: ${problem}`;
    }
    if (!jdFile && !jdText.trim()) return "Upload the job description, or paste its text.";
    const form = new FormData();
    if (jdFile) form.set("jd_file", jdFile);
    else form.set("jd_text", jdText);
    return form;
  }

  function goToSheet(r: RoleOption) {
    setSheetId((cur) => (r.template_id && sheets.some((s) => s.id === r.template_id) ? r.template_id : sheets.some((s) => s.id === cur) ? cur : sheets[0]?.id ?? NEW));
    setJdFile(null);
    setJdText("");
    setReplaceJd(false);
    setStep(2);
  }

  async function continueFromRole() {
    setError(null);
    if (roleId === NEW) {
      if (!title.trim()) return setError("Add a role title.");
      const form = jdForm();
      if (typeof form === "string") return setError(form);
      form.set("title", title.trim());
      form.set("template_mode", "none");
      setBusy(true);
      try {
        const data = await send("/api/roles", { method: "POST", body: form });
        const created: RoleOption = { id: data.roleId, title: title.trim(), jd_text: data.jdText ?? "", template_id: null };
        setRoles((rs) => [...rs, created]);
        setRoleId(created.id);
        setTitle("");
        goToSheet(created);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!role) return setError("Pick a role.");
    if (!needsJd) return goToSheet(role);

    const form = jdForm();
    if (typeof form === "string") return setError(form);
    setBusy(true);
    try {
      const data = await send(`/api/roles/${role.id}`, { method: "PATCH", body: form });
      const updated = { ...role, jd_text: data.jdText };
      setRoles((rs) => rs.map((r) => (r.id === role.id ? updated : r)));
      goToSheet(updated);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addSheet() {
    setError(null);
    const form = new FormData();
    form.set("mode", sheetMode);
    if (sheetMode === "upload") {
      if (tplFile && fileProblem(tplFile)) return setError(`${tplFile.name}: ${fileProblem(tplFile)}`);
      if (!tplFile && !tplText.trim()) return setError("Upload your evaluation sheet, or paste its text.");
      if (tplFile) form.set("tpl_file", tplFile);
      else form.set("tpl_text", tplText);
    } else {
      form.set("role_id", roleId);
    }
    setBusy(true);
    try {
      const { template } = await send("/api/templates", { method: "POST", body: form });
      setSheets((ss) => [...ss, template as SheetOption]);
      setSheetId(template.id);
      setTplFile(null);
      setTplText("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function transcribe(blob: Blob, seconds: number) {
    setAudio({ blob, seconds });
    setVoice("transcribing");
    const form = new FormData();
    const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm";
    form.set("audio", blob, `note.${ext}`);
    try {
      const data = await send("/api/transcribe", { method: "POST", body: form });
      setNotes(data.transcript);
      setVoice("review");
    } catch (e) {
      setError((e as Error).message);
      setVoice("record");
    }
  }

  async function fill() {
    setError(null);
    if (!candidate.trim()) return setError("Add the candidate's name.");
    if (words(notes) < MIN_WORDS) return setError("Your notes are too short to fill the sheet. Add a line for each criterion you assessed.");
    if (!role || !sheet) return setError("Pick a role and an evaluation sheet first.");

    setStep(4);
    setFillStep(0);
    const timer = setInterval(() => setFillStep((s) => Math.min(s + 1, 1)), 12000);
    const form = new FormData();
    form.set("role_id", role.id);
    form.set("template_id", sheet.id);
    form.set("candidate_label", candidate.trim());
    form.set("notes_text", notes);
    try {
      const data = await send("/api/evaluations", { method: "POST", body: form });
      startNavProgress();
      router.push(`/app/evaluations/${data.id}`);
    } catch (e) {
      setStep(3);
      setError((e as Error).message);
    } finally {
      clearInterval(timer);
    }
  }

  const backToSheet = `/app/new?role=${roleId}&template=${sheetId}`;

  /* ---------- Step 4: filling ---------- */
  if (step === 4) {
    const labels = ["Filling the evaluation sheet from your notes", "Checking every quote against your notes"];
    return (
      <div className="space-y-6">
        <Stepper step={4} onBack={() => {}} />
        <Card className="flex flex-col items-center py-12 text-center">
          <span className="brand-gradient flex size-14 items-center justify-center rounded-full text-white">
            <LoaderCircle className="size-7 animate-spin" aria-hidden />
          </span>
          <h1 className="mt-5 text-xl font-semibold text-ink">Filling the evaluation for {candidate}</h1>
          <p className="mt-1 text-sm text-slate-500">Usually 15 to 40 seconds. Keep this page open.</p>
          <ol className="mt-6 w-full max-w-xs space-y-3 text-left" aria-live="polite">
            {labels.map((l, i) => (
              <li key={l} className={`flex items-center gap-3 text-sm ${i <= fillStep ? "text-ink" : "text-slate-400"}`}>
                <span className={`flex size-6 items-center justify-center rounded-full ${i < fillStep ? "bg-emerald-500 text-white" : i === fillStep ? "bg-indigo-100 text-indigo-600" : "bg-slate-100"}`}>
                  {i < fillStep ? <Check className="size-3.5" aria-hidden /> : i === fillStep ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : null}
                </span>
                {l}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    );
  }

  /* ---------- Shared header ---------- */
  const heading = {
    1: ["Which role is this for?", "Pick a role and its job description loads with it."],
    2: ["Which evaluation sheet?", "Use a saved evaluation sheet, or add your company's own."],
    3: ["Your interview notes", "Record a voice note or type. You'll check the text before anything is filled."],
  }[step];

  const context = step > 1 && (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {role && (
        <button type="button" onClick={() => setStep(1)} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-slate-700 ring-1 ring-inset ring-slate-200 hover:ring-indigo-300">
          <Briefcase className="size-3.5 shrink-0 text-indigo-600" aria-hidden /> <span className="truncate">{role.title}</span>
        </button>
      )}
      {step > 2 && sheet && (
        <button type="button" onClick={() => setStep(2)} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-slate-700 ring-1 ring-inset ring-slate-200 hover:ring-indigo-300">
          <FileText className="size-3.5 shrink-0 text-indigo-600" aria-hidden /> <span className="truncate">{sheet.name}</span>
        </button>
      )}
    </div>
  );

  /* ---------- Step 1: role ---------- */
  const roleStep = (
    <>
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Role">
          {roles.map((r) => (
            <Choice
              key={r.id}
              name="role"
              checked={roleId === r.id}
              onSelect={() => {
                setRoleId(r.id);
                setReplaceJd(false);
                setJdOpen(false);
              }}
              icon={<Briefcase className="size-4" aria-hidden />}
              title={r.title}
              meta={r.jd_text.trim() ? <span className="text-emerald-700">Job description ready</span> : <span className="text-amber-700">No job description yet</span>}
            />
          ))}
          <Choice
            name="role"
            checked={roleId === NEW}
            onSelect={() => setRoleId(NEW)}
            icon={<Plus className="size-4" aria-hidden />}
            title="Add a new role"
            meta="Title and job description"
          />
      </div>

      {roleId === NEW ? (
        <Card className="space-y-5">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Role title</span>
            <input className={`${inputClass} mt-1.5`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Backend Engineer" maxLength={120} />
          </label>
          <FileOrText label="Job description" hint="Job ad as a PDF, screenshot or text" file={jdFile} setFile={setJdFile} text={jdText} setText={setJdText} />
        </Card>
      ) : (
        role && (
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-ink">Job description</h2>
              {role.jd_text.trim() && (
                <button type="button" onClick={() => setReplaceJd(!replaceJd)} className="text-sm font-medium text-indigo-600 hover:underline">
                  {replaceJd ? "Keep the current one" : "Replace"}
                </button>
              )}
            </div>
            {needsJd ? (
              <div className="mt-3">
                {!role.jd_text.trim() && <p className="mb-3 text-sm text-amber-700">This role has no job description yet. Upload it or paste the text.</p>}
                <FileOrText label="Job description" hint="Job ad as a PDF, screenshot or text" file={jdFile} setFile={setJdFile} text={jdText} setText={setJdText} />
              </div>
            ) : (
              <div className="relative mt-3">
                <p className={`whitespace-pre-wrap text-sm leading-relaxed text-slate-600 ${jdOpen ? "" : "max-h-32 overflow-hidden"}`}>{role.jd_text}</p>
                {!jdOpen && role.jd_text.length > 300 && (
                  <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-white pt-10">
                    <button type="button" onClick={() => setJdOpen(true)} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-sm font-medium text-indigo-600 ring-1 ring-inset ring-slate-200">
                      Show all <ChevronDown className="size-4" aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>
        )
      )}
    </>
  );

  /* ---------- Step 2: sheet ---------- */
  const sheetStep = (
    <>
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Evaluation sheet">
          {sheets.map((s) => {
            const count = s.structure.sections.reduce((n, sec) => n + sec.fields.length, 0);
            return (
              <Choice
                key={s.id}
                name="sheet"
                checked={sheetId === s.id}
                onSelect={() => setSheetId(s.id)}
                icon={<FileText className="size-4" aria-hidden />}
                title={s.name}
                meta={
                  <>
                    <span>{count} fields</span>
                    {role?.template_id === s.id && <Tag tone="indigo" className="!px-2 !py-0.5">Used for this role</Tag>}
                  </>
                }
              />
            );
          })}
          <Choice name="sheet" checked={sheetId === NEW} onSelect={() => setSheetId(NEW)} icon={<Plus className="size-4" aria-hidden />} title="Add evaluation sheet" meta="Upload yours, or get one from the JD" />
      </div>

      {sheetId === NEW ? (
        <Card className="space-y-4">
          <Segmented
            value={sheetMode}
            onChange={setSheetMode}
            options={[
              { value: "upload", label: "Upload", icon: <Upload className="size-4" aria-hidden /> },
              { value: "suggest", label: "From the JD", icon: <Sparkles className="size-4" aria-hidden /> },
            ]}
          />
          {sheetMode === "upload" ? (
            <FileOrText label="Your company's evaluation sheet" hint="PDF, screenshot or pasted text" file={tplFile} setFile={setTplFile} text={tplText} setText={setTplText} />
          ) : (
            <p className="text-sm text-slate-600">
              We&apos;ll pick 4 to 6 criteria from the {role?.title ?? "role"} job description, plus strengths, concerns and a recommendation. You can edit them after.
            </p>
          )}
          <button type="button" className={`${secondaryButton} w-full sm:w-auto`} onClick={addSheet} disabled={busy}>
            {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            {busy ? (sheetMode === "upload" ? "Reading your evaluation sheet… about 20 s" : "Suggesting criteria… about 20 s") : "Add evaluation sheet"}
          </button>
        </Card>
      ) : (
        sheet && (
          <Card className="bg-slate-50/70">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-ink">{sheet.name}</h2>
              <Link href={`/app/templates/${sheet.id}?next=${encodeURIComponent(backToSheet)}`} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">
                <Pencil className="size-3.5" aria-hidden /> Edit
              </Link>
            </div>
            <SheetPreview sheet={sheet.structure} />
          </Card>
        )
      )}
    </>
  );

  /* ---------- Step 3: notes ---------- */
  const notesBox = (label: string, hint?: string) => (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-xs text-slate-400">{words(notes)} words</span>
      </span>
      {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      <textarea
        className={`${inputClass} mt-1.5 min-h-52 text-[15px] leading-relaxed`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="How did it go? Cover each criterion with examples of what the candidate said or did."
      />
    </label>
  );

  const notesStep = (
    <>
      <Card className="space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Candidate name</span>
          <input className={`${inputClass} mt-1.5`} value={candidate} onChange={(e) => setCandidate(e.target.value)} placeholder="e.g. Priya Raman" maxLength={40} autoComplete="off" />
        </label>

        <Segmented
          value={notesMode}
          onChange={(v) => {
            setNotesMode(v);
            setError(null);
          }}
          options={[
            { value: "voice", label: "Record voice", icon: <Mic className="size-4" aria-hidden /> },
            { value: "type", label: "Type notes", icon: <Keyboard className="size-4" aria-hidden /> },
          ]}
        />

        {notesMode === "type" ? (
          notesBox("Your notes")
        ) : voice === "transcribing" ? (
          <div className="flex flex-col items-center py-10 text-center">
            <LoaderCircle className="size-8 animate-spin text-indigo-600" aria-hidden />
            <p className="mt-3 font-medium text-ink">Turning your voice note into text</p>
            <p className="text-sm text-slate-500">A few seconds. You&apos;ll check it next.</p>
          </div>
        ) : voice === "review" ? (
          <div>
            {notesBox("Check your notes", "Fix anything we misheard. The evaluation sheet is filled from exactly this text.")}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <button type="button" onClick={() => { setVoice("record"); setNotes(""); }} className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:underline">
                <RotateCcw className="size-4" aria-hidden /> Record again
              </button>
              {audio && <span className="text-slate-400">From a {clock(audio.seconds)} voice note. Audio is not stored.</span>}
            </div>
          </div>
        ) : (
          <>
            <VoiceNote
              onRecorded={transcribe}
              onError={setError}
              onUnavailable={(msg) => {
                setNotesMode("type");
                setError(msg);
              }}
              beforeStart={() => (candidate.trim() ? null : "Add the candidate's name first.")}
            />
            {audio && (
              <button type="button" onClick={() => transcribe(audio.blob, audio.seconds)} className="mx-auto flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">
                <RotateCcw className="size-4" aria-hidden /> Retry with the same recording
              </button>
            )}
          </>
        )}
      </Card>

      {criteria.length > 0 && (
        <div className="px-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Cover these in your notes</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {criteria.map((c) => (
              <li key={c.id} title={c.guidance || undefined} className="rounded-lg bg-white px-2.5 py-1 text-sm text-slate-700 ring-1 ring-inset ring-slate-200">
                {c.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );

  /* ---------- Main action per step ---------- */
  let action: ReactNode;
  if (step === 1) {
    action = (
      <button className={primaryButton} onClick={continueFromRole} disabled={busy}>
        {busy && <LoaderCircle className="size-5 animate-spin" aria-hidden />}
        {busy ? "Reading the job description…" : "Continue"}
      </button>
    );
  } else if (step === 2) {
    action = (
      <button className={primaryButton} onClick={() => (sheet ? setStep(3) : setError("Pick an evaluation sheet, or add yours first."))} disabled={busy || !sheet}>
        Continue
      </button>
    );
  } else {
    const ready = notesMode === "type" || voice === "review";
    action = (
      <button className={primaryButton} onClick={fill} disabled={!ready}>
        <Sparkles className="size-5" aria-hidden /> Fill the evaluation
      </button>
    );
  }

  return (
    <div className="space-y-5">
      <Stepper step={step} onBack={setStep} />
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">{heading[0]}</h1>
        <p className="mt-1 text-slate-600">{heading[1]}</p>
      </div>
      {context}
      {step === 1 ? roleStep : step === 2 ? sheetStep : notesStep}
      <ErrorNote message={error} />
      <ActionBar>{action}</ActionBar>
    </div>
  );
}
