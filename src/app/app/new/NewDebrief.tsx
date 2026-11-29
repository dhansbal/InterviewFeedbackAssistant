"use client";

import { ArrowLeft, Check, ChevronDown, Keyboard, ListChecks, LoaderCircle, Mic, Pencil, Plus, RotateCcw, Search, Sparkles, Upload, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FileOrText } from "@/components/FileOrText";
import { JdView } from "@/components/JdView";
import { startNavProgress } from "@/components/pending";
import { ErrorNote, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import { jdMeta, jdSummary } from "@/lib/jd";
import { MANAGEMENT_TEMPLATE, SKILLS_SECTION, TECHNICAL_ROUNDS, TECHNICAL_TEMPLATE, composeSheet } from "@/lib/library";
import { fileProblem } from "@/lib/limits";
import type { TemplateStructure } from "@/lib/types";
import { VoiceNote, clock } from "./VoiceNote";

export type RoleOption = { id: string; title: string; jd_text: string; template_id: string | null };
export type SheetOption = { id: string; name: string; structure: TemplateStructure; kind: "template" | "skills" };

type Step = 1 | 2 | 3 | 4;
const MIN_WORDS = 12;
const STEPS = ["Role", "Round", "Notes", "Evaluation"];

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fieldCount = (s: TemplateStructure) => s.sections.reduce((n, sec) => n + sec.fields.length, 0);

async function send(url: string, init: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}

/* ---------- Building blocks ---------- */

const panel = "rounded-xl border border-slate-200 bg-white";
const linkButton = "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-accent hover:bg-accent-soft";
const TYPE_LABEL: Record<string, string> = { rating: "Rating", text: "Text", yes_no: "Yes / no", recommendation: "Decision" };

/** One line of progress across the top. */
function Stepper({ step, onGo }: { step: Step; onGo: (s: Step) => void }) {
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Progress">
      {STEPS.map((label, i) => {
        const n = (i + 1) as Step;
        const done = n < step;
        const current = n === step;
        const dot = (
          <span
            className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              done ? "bg-accent text-white" : current ? "border-2 border-accent text-accent" : "border border-slate-300 text-slate-400"
            }`}
          >
            {done ? <Check className="size-3.5" aria-hidden /> : n}
          </span>
        );
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2" aria-current={current ? "step" : undefined}>
            {done && step < 4 ? (
              <button type="button" onClick={() => onGo(n)} className="flex items-center gap-2 rounded-md hover:text-accent">
                {dot}
                <span className="hidden font-medium text-ink sm:inline">{label}</span>
              </button>
            ) : (
              <span className="flex items-center gap-2">
                {dot}
                <span className={`hidden sm:inline ${current ? "font-semibold text-ink" : "text-slate-400"}`}>{label}</span>
              </span>
            )}
            {n < STEPS.length && <span className={`h-px flex-1 ${done ? "bg-accent" : "bg-slate-200"}`} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon: ReactNode }[] }) {
  return (
    <div className="inline-grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            value === o.value ? "bg-white text-ink shadow-sm ring-1 ring-slate-200" : "text-slate-600 hover:text-ink"
          }`}
        >
          {o.icon} {o.label}
        </button>
      ))}
    </div>
  );
}

/** The sheet laid out as a document. */
function SheetPreview({ sheet }: { sheet: TemplateStructure }) {
  return (
    <div className="border-t border-slate-200">
      {sheet.sections.map((s) => (
        <div key={s.title} className="border-b border-slate-100 last:border-0">
          <p className="bg-slate-50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {s.title}
            {s.title === SKILLS_SECTION && <span className="ml-2 normal-case tracking-normal text-accent">from the role</span>}
          </p>
          <ul className="divide-y divide-slate-100">
            {s.fields.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                <span className="min-w-0 flex-1 text-ink">{f.label}</span>
                <span className="shrink-0 text-xs text-slate-400">{TYPE_LABEL[f.type]}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ---------- The flow ---------- */

export function NewDebrief({
  initialRoles,
  initialSheets,
  startRole,
  startSheet,
  startAtSheet = false,
  replaceJd: startReplaceJd = false,
  addRole = false,
}: {
  initialRoles: RoleOption[];
  initialSheets: SheetOption[];
  startRole: string | null;
  startSheet: string | null;
  startAtSheet?: boolean;
  replaceJd?: boolean;
  addRole?: boolean;
}) {
  const router = useRouter();
  const [roles, setRoles] = useState(initialRoles);
  const [sheets, setSheets] = useState(initialSheets);
  const templates = sheets.filter((s) => s.kind === "template");

  const preRole = initialRoles.find((r) => r.id === startRole) ?? null;
  const preSheet = initialSheets.find((s) => s.id === startSheet && s.kind === "template") ?? null;
  const [step, setStep] = useState<Step>(preRole && !startReplaceJd ? (preSheet && !startAtSheet ? 3 : 2) : 1);

  // Step 1: role
  const [roleId, setRoleId] = useState<string | null>(preRole?.id ?? null);
  const [creatingRole, setCreatingRole] = useState(addRole || initialRoles.length === 0);
  const [roleQuery, setRoleQuery] = useState("");
  const [title, setTitle] = useState("");
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");
  const [replaceJd, setReplaceJd] = useState(startReplaceJd);
  const [jdOpen, setJdOpen] = useState(false);

  // Step 2: round (template)
  const technicalId = templates.find((t) => t.name === TECHNICAL_TEMPLATE.name)?.id ?? templates[0]?.id ?? null;
  const [sheetId, setSheetId] = useState<string | null>(preSheet?.id ?? technicalId);
  const [round, setRound] = useState(TECHNICAL_ROUNDS[0]);
  const [uploading, setUploading] = useState(templates.length === 0);
  const [showSheet, setShowSheet] = useState(false);
  const [tplFile, setTplFile] = useState<File | null>(null);
  const [tplText, setTplText] = useState("");

  // Step 3: notes
  const [candidate, setCandidate] = useState("");
  const [notesMode, setNotesMode] = useState<"voice" | "type">("voice");
  const [notes, setNotes] = useState("");
  const [voice, setVoice] = useState<"record" | "transcribing" | "review">("record");
  const [audio, setAudio] = useState<{ blob: Blob; seconds: number } | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fillStep, setFillStep] = useState(0);

  const role = roles.find((r) => r.id === roleId) ?? null;
  const template = templates.find((s) => s.id === sheetId) ?? null;
  const skillSet = sheets.find((s) => s.id === role?.template_id && s.kind === "skills") ?? null;
  const skills = skillSet?.structure.sections.flatMap((s) => s.fields) ?? [];
  const isTechnical = template?.name === TECHNICAL_TEMPLATE.name;
  const composed = useMemo(
    () => (template ? composeSheet(template.structure, skillSet?.structure ?? null, isTechnical ? round : null) : null),
    [template, skillSet, isTechnical, round],
  );
  const needsJd = !creatingRole && role !== null && (!role.jd_text.trim() || replaceJd);
  const meta = role ? jdMeta(role.title, role.jd_text) : undefined;

  useEffect(() => {
    setError(null);
    window.scrollTo({ top: 0 });
  }, [step]);

  const visibleRoles = useMemo(() => {
    const q = roleQuery.trim().toLowerCase();
    return roles.filter((r) => !q || r.title.toLowerCase().includes(q) || jdMeta(r.title, r.jd_text)?.department.toLowerCase().includes(q));
  }, [roles, roleQuery]);

  const guide = useMemo(() => composed?.sections.filter((s) => s.fields.some((f) => f.type === "rating")) ?? [], [composed]);

  // The rounds, in interview order: Technical round 1, round 2, Management, then any uploaded templates.
  const choices = useMemo(() => {
    const list: { key: string; id: string; label: string; hint: string; round: string | null }[] = [];
    const tech = templates.find((t) => t.name === TECHNICAL_TEMPLATE.name);
    if (tech) for (const r of TECHNICAL_ROUNDS) list.push({ key: `${tech.id}-${r}`, id: tech.id, label: `Technical · ${r}`, hint: "Technology ratings and skills", round: r });
    const mgmt = templates.find((t) => t.name === MANAGEMENT_TEMPLATE.name);
    if (mgmt) list.push({ key: mgmt.id, id: mgmt.id, label: "Management round", hint: "Attitude, culture fit and offer", round: null });
    for (const t of templates) if (t !== tech && t !== mgmt) list.push({ key: t.id, id: t.id, label: t.name, hint: "Custom template", round: null });
    return list;
  }, [templates]);

  function jdForm(): FormData | string {
    if (jdFile && fileProblem(jdFile)) return `${jdFile.name}: ${fileProblem(jdFile)}`;
    if (!jdFile && !jdText.trim()) return "Upload the job description, or paste its text.";
    const form = new FormData();
    if (jdFile) form.set("jd_file", jdFile);
    else form.set("jd_text", jdText);
    return form;
  }

  function next() {
    setJdFile(null);
    setJdText("");
    setReplaceJd(false);
    setStep(2);
  }

  async function continueFromRole() {
    setError(null);
    if (creatingRole) {
      if (!title.trim()) return setError("Add a job title.");
      const form = jdForm();
      if (typeof form === "string") return setError(form);
      form.set("title", title.trim());
      setBusy(true);
      try {
        const data = await send("/api/roles", { method: "POST", body: form });
        const created: RoleOption = { id: data.roleId, title: title.trim(), jd_text: data.jdText ?? "", template_id: data.skills?.id ?? null };
        if (data.skills) setSheets((ss) => [...ss, { ...data.skills, kind: "skills" }]);
        setRoles((rs) => [...rs, created]);
        setRoleId(created.id);
        setCreatingRole(false);
        setTitle("");
        next();
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!role) return setError("Select a role.");
    if (!needsJd) return next();

    const form = jdForm();
    if (typeof form === "string") return setError(form);
    setBusy(true);
    try {
      const data = await send(`/api/roles/${role.id}`, { method: "PATCH", body: form });
      setRoles((rs) => rs.map((r) => (r.id === role.id ? { ...role, jd_text: data.jdText } : r)));
      next();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function uploadTemplate() {
    setError(null);
    if (tplFile && fileProblem(tplFile)) return setError(`${tplFile.name}: ${fileProblem(tplFile)}`);
    if (!tplFile && !tplText.trim()) return setError("Upload your evaluation template, or paste its text.");
    const form = new FormData();
    form.set("mode", "upload");
    if (tplFile) form.set("tpl_file", tplFile);
    else form.set("tpl_text", tplText);
    setBusy(true);
    try {
      const { template: created } = await send("/api/templates", { method: "POST", body: form });
      setSheets((ss) => [...ss, { ...(created as SheetOption), kind: "template" }]);
      setSheetId(created.id);
      setUploading(false);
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
    if (words(notes) < MIN_WORDS) return setError("Your notes are too short to fill the evaluation sheet. Add a line for each skill you assessed.");
    if (!role || !template) return setError("Select a role and a round first.");

    setStep(4);
    setFillStep(0);
    const timer = setInterval(() => setFillStep((s) => Math.min(s + 1, 1)), 12000);
    const form = new FormData();
    form.set("role_id", role.id);
    form.set("template_id", template.id);
    if (skillSet) form.set("skills_id", skillSet.id);
    if (isTechnical) form.set("round", round);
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

  /* ---------- Step 1: role ---------- */

  const roleStep = creatingRole ? (
    <div className={`${panel} space-y-5 p-4 md:p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">Add a role</h2>
        {roles.length > 0 && (
          <button type="button" className={linkButton} onClick={() => setCreatingRole(false)}>
            <X className="size-4" aria-hidden /> Cancel
          </button>
        )}
      </div>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Job title</span>
        <input className={`${inputClass} mt-1.5`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior Backend Engineer" maxLength={120} />
      </label>
      <FileOrText label="Job description" hint="We'll pick the skills to rate from it. You can edit them later." file={jdFile} setFile={setJdFile} text={jdText} setText={setJdText} />
    </div>
  ) : (
    <div className="space-y-4">
      <div className={`${panel} overflow-hidden`}>
        <div className="flex items-center gap-2 border-b border-slate-200 p-3">
          <label className="relative block flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input className={`${inputClass} !py-2 pl-9 text-sm`} value={roleQuery} onChange={(e) => setRoleQuery(e.target.value)} placeholder="Search roles" aria-label="Search roles" />
          </label>
          <button type="button" className={linkButton} onClick={() => setCreatingRole(true)}>
            <Plus className="size-4" aria-hidden /> Add role
          </button>
        </div>
        <ul className="max-h-[22rem] divide-y divide-slate-100 overflow-y-auto" role="radiogroup" aria-label="Role">
          {visibleRoles.map((r) => {
            const m = jdMeta(r.title, r.jd_text);
            const on = r.id === roleId;
            return (
              <li key={r.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setRoleId(r.id);
                    setReplaceJd(false);
                    setJdOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${on ? "bg-accent-soft/70" : "hover:bg-slate-50"}`}
                >
                  <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${on ? "border-accent bg-accent" : "border-slate-300"}`} aria-hidden>
                    {on && <span className="size-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{r.title}</span>
                  <span className="hidden shrink-0 text-xs text-slate-500 sm:inline">{m ? m.location : ""}</span>
                  {!r.jd_text.trim() && <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">No JD</span>}
                </button>
              </li>
            );
          })}
          {visibleRoles.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No roles match &ldquo;{roleQuery}&rdquo;.</li>}
        </ul>
      </div>

      {role && (
        <div className={panel}>
          <div className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ink">{role.title}</h2>
              {meta && <p className="text-xs text-slate-500">{[meta.department, meta.level, meta.location].filter(Boolean).join(" · ")}</p>}
            </div>
            {role.jd_text.trim() && (
              <button type="button" className={linkButton} onClick={() => setReplaceJd(!replaceJd)}>
                {replaceJd ? "Keep current JD" : (<><Upload className="size-4" aria-hidden /> Replace JD</>)}
              </button>
            )}
          </div>
          <div className="border-t border-slate-100 px-4 py-3">
            {needsJd ? (
              <>
                {!role.jd_text.trim() && <p className="mb-3 text-sm text-amber-700">This role has no job description yet. Add it so the evaluation has context.</p>}
                <FileOrText label="Job description" hint="Job posting as a PDF, screenshot or text" file={jdFile} setFile={setJdFile} text={jdText} setText={setJdText} />
              </>
            ) : jdOpen ? (
              <>
                <JdView text={role.jd_text} />
                <button type="button" onClick={() => setJdOpen(false)} className={`${linkButton} mt-2 -ml-2`}>
                  Hide job description
                </button>
              </>
            ) : (
              <p className="text-sm text-slate-600">
                {jdSummary(role.jd_text)}{" "}
                <button type="button" onClick={() => setJdOpen(true)} className="font-medium text-accent hover:underline">
                  View job description
                </button>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  /* ---------- Step 2: round ---------- */

  const roundStep = uploading ? (
    <div className={`${panel} space-y-4 p-4 md:p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">Upload your own template</h2>
        {templates.length > 0 && (
          <button type="button" className={linkButton} onClick={() => setUploading(false)}>
            <X className="size-4" aria-hidden /> Cancel
          </button>
        )}
      </div>
      <FileOrText label="Evaluation template" hint="PDF, screenshot or text. We keep its wording." file={tplFile} setFile={setTplFile} text={tplText} setText={setTplText} />
      <button type="button" className={secondaryButton} onClick={uploadTemplate} disabled={busy}>
        {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
        {busy ? "Reading your template… about 20 s" : "Add template"}
      </button>
    </div>
  ) : (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Round">
        {choices.map((c) => {
          const on = c.id === sheetId && (c.round === null || c.round === round);
          return (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                setSheetId(c.id);
                if (c.round) setRound(c.round);
              }}
              className={`rounded-xl border p-4 text-left transition ${on ? "border-accent bg-accent-soft/60 ring-1 ring-accent" : "border-slate-200 bg-white hover:border-slate-300"}`}
            >
              <span className="block text-sm font-semibold text-ink">{c.label}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{c.hint}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className={`${linkButton} -ml-2`} onClick={() => setUploading(true)}>
        <Upload className="size-4" aria-hidden /> Use your own template
      </button>

      <div className={panel}>
        <div className="flex items-center justify-between gap-3 p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ListChecks className="size-4 text-slate-400" aria-hidden /> Skills for {role?.title ?? "this role"}
          </h2>
          {role && (
            <Link href={skillSet ? `/app/templates/${skillSet.id}?next=${encodeURIComponent(`/app/new?role=${role.id}&template=${sheetId ?? ""}&at=sheet`)}` : `/app/sheets/new?kind=skills&role=${role.id}`} className={linkButton}>
              {skillSet ? (<><Pencil className="size-3.5" aria-hidden /> Edit</>) : (<><Plus className="size-4" aria-hidden /> Add</>)}
            </Link>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-4 py-3">
          {skills.length ? (
            skills.map((f) => (
              <span key={f.id} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                {f.label}
              </span>
            ))
          ) : (
            <span className="text-sm text-slate-500">This role has no skills yet. The sheet will be filled without a skills section.</span>
          )}
        </div>
      </div>

      {composed && (
        <div className={`${panel} overflow-hidden`}>
          <button type="button" onClick={() => setShowSheet(!showSheet)} className="flex w-full items-center justify-between gap-3 p-4 text-left">
            <span>
              <span className="block text-sm font-semibold text-ink">Preview the evaluation sheet</span>
              <span className="block text-xs text-slate-500">
                {composed.name} · {fieldCount(composed)} fields · rated 1–5
              </span>
            </span>
            <ChevronDown className={`size-4 text-slate-400 transition ${showSheet ? "rotate-180" : ""}`} aria-hidden />
          </button>
          {showSheet && <SheetPreview sheet={composed} />}
        </div>
      )}
    </div>
  );

  /* ---------- Step 3: notes ---------- */

  const notesBox = (label: string) => (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-xs tabular-nums text-slate-400">{words(notes)} words</span>
      </span>
      <textarea
        className={`${inputClass} mt-1.5 min-h-56 text-[15px] leading-relaxed`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="How did it go? Cover each skill with examples of what the candidate said or did."
      />
    </label>
  );

  const notesStep = (
    <div className="space-y-4">
      <div className={`${panel} p-4 md:p-5`}>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Candidate name</span>
          <input className={`${inputClass} mt-1.5`} value={candidate} onChange={(e) => setCandidate(e.target.value)} placeholder="e.g. Priya Raman" maxLength={80} autoComplete="off" />
        </label>
      </div>

      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <h2 className="text-sm font-semibold text-ink">Interview notes</h2>
          <Segmented
            value={notesMode}
            onChange={(v) => {
              setNotesMode(v);
              setError(null);
            }}
            options={[
              { value: "voice", label: "Record", icon: <Mic className="size-4" aria-hidden /> },
              { value: "type", label: "Type", icon: <Keyboard className="size-4" aria-hidden /> },
            ]}
          />
        </div>
        <div className="p-4 md:p-5">
          {notesMode === "type" ? (
            notesBox("Your notes")
          ) : voice === "transcribing" ? (
            <div className="flex flex-col items-center py-12 text-center">
              <LoaderCircle className="size-8 animate-spin text-accent" aria-hidden />
              <p className="mt-3 font-medium text-ink">Turning your voice note into text</p>
              <p className="text-sm text-slate-500">A few seconds. You&apos;ll check it next.</p>
            </div>
          ) : voice === "review" ? (
            <div>
              <p className="mb-3 text-sm text-slate-600">
                Transcribed from a {audio ? clock(audio.seconds) : ""} voice note. Fix anything we misheard; the sheet is filled from exactly this text.
              </p>
              {notesBox("Transcript")}
              <button
                type="button"
                onClick={() => {
                  setVoice("record");
                  setNotes("");
                }}
                className={`${linkButton} mt-2 -ml-2`}
              >
                <RotateCcw className="size-4" aria-hidden /> Record again
              </button>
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
                <button type="button" onClick={() => transcribe(audio.blob, audio.seconds)} className={`${secondaryButton} mx-auto mt-3 flex`}>
                  <RotateCcw className="size-4" aria-hidden /> Retry with the same recording
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {guide.length > 0 && (
        <div className={panel}>
          <button type="button" onClick={() => setShowGuide(!showGuide)} className="flex w-full items-center justify-between gap-3 p-4 text-left">
            <span className="text-sm font-semibold text-ink">What to cover</span>
            <ChevronDown className={`size-4 text-slate-400 transition ${showGuide ? "rotate-180" : ""}`} aria-hidden />
          </button>
          {showGuide && (
            <div className="grid gap-4 border-t border-slate-100 p-4 sm:grid-cols-2">
              {guide.map((s) => (
                <div key={s.title}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{s.title}</p>
                  <ul className="mt-1 space-y-0.5 text-sm text-slate-700">
                    {s.fields
                      .filter((f) => f.type === "rating")
                      .map((f) => (
                        <li key={f.id}>{f.label}</li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const fillingStep = (
    <div className={`${panel} flex flex-col items-center px-6 py-14 text-center`}>
      <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
        <LoaderCircle className="size-6 animate-spin" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-ink">Filling the evaluation for {candidate}</h2>
      <p className="mt-1 text-sm text-slate-500">Usually 15 to 40 seconds. Keep this page open.</p>
      <ol className="mt-6 w-full max-w-sm space-y-3 text-left" aria-live="polite">
        {["Filling the evaluation sheet from your notes", "Checking every quote against your notes"].map((l, i) => (
          <li key={l} className={`flex items-center gap-3 text-sm ${i <= fillStep ? "text-ink" : "text-slate-400"}`}>
            <span className={`flex size-6 items-center justify-center rounded-full ${i < fillStep ? "bg-emerald-500 text-white" : i === fillStep ? "bg-accent-soft text-accent" : "bg-slate-100"}`}>
              {i < fillStep ? <Check className="size-3.5" aria-hidden /> : i === fillStep ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : null}
            </span>
            {l}
          </li>
        ))}
      </ol>
    </div>
  );

  /* ---------- Header and actions ---------- */

  const heading: Record<Step, string> = {
    1: "Which role was the interview for?",
    2: "Which round was it?",
    3: "Your interview notes",
    4: "Preparing the evaluation",
  };
  const context = [step > 1 ? role?.title : null, step > 2 && composed ? (isTechnical ? `Technical · ${round}` : composed.name) : null].filter(Boolean).join(" · ");

  let primary: ReactNode = null;
  if (step === 1) {
    primary = (
      <button className={primaryButton} onClick={continueFromRole} disabled={busy || (!creatingRole && !role)}>
        {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
        {busy ? (creatingRole ? "Reading the JD and picking skills…" : "Reading the job description…") : creatingRole ? "Save role and continue" : "Continue"}
      </button>
    );
  } else if (step === 2) {
    primary = (
      <button className={primaryButton} onClick={() => (composed && !uploading ? setStep(3) : setError("Choose a round, or add your template first."))} disabled={busy || !composed || uploading}>
        Continue
      </button>
    );
  } else if (step === 3) {
    const ready = notesMode === "type" || voice === "review";
    primary = (
      <button className={primaryButton} onClick={fill} disabled={!ready}>
        <Sparkles className="size-4" aria-hidden /> Fill evaluation
      </button>
    );
  }

  const back = step > 1 && step < 4 && (
    <button type="button" className={secondaryButton} onClick={() => setStep((step - 1) as Step)}>
      <ArrowLeft className="size-4" aria-hidden /> Back
    </button>
  );

  return (
    <div>
      <Stepper step={step} onGo={setStep} />
      <div className="mb-5 mt-6">
        <h1 className="text-xl font-semibold tracking-tight text-ink md:text-2xl">{heading[step]}</h1>
        {context && <p className="mt-1 text-sm text-slate-500">{context}</p>}
      </div>

      {step === 1 ? roleStep : step === 2 ? roundStep : step === 3 ? notesStep : fillingStep}
      <ErrorNote message={error} />

      {step < 4 && (
        <>
          <div className="mt-6 hidden items-center justify-between md:flex">
            <div>{back}</div>
            {primary}
          </div>
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 backdrop-blur md:hidden">
            <div className="mx-auto flex max-w-xl gap-2">
              {back}
              <div className="flex-1 [&>button]:w-full">{primary}</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
