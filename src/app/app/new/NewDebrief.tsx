"use client";

import {
  ArrowLeft,
  Briefcase,
  Check,
  ChevronDown,
  ClipboardList,
  FileText,
  Keyboard,
  ListChecks,
  LoaderCircle,
  MapPin,
  Mic,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FileOrText } from "@/components/FileOrText";
import { startNavProgress } from "@/components/pending";
import { ErrorNote, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import { jdMeta } from "@/lib/jd";
import { SKILLS_SECTION, TECHNICAL_ROUNDS, TECHNICAL_TEMPLATE, composeSheet, matchSkillSet } from "@/lib/library";
import { fileProblem } from "@/lib/limits";
import type { TemplateStructure } from "@/lib/types";
import { VoiceNote, clock } from "./VoiceNote";

export type RoleOption = { id: string; title: string; jd_text: string; template_id: string | null };
export type SheetOption = { id: string; name: string; structure: TemplateStructure; kind: "template" | "skills" };

type Step = 1 | 2 | 3 | 4;
const MIN_WORDS = 12;

const STEPS: { label: string; hint: string }[] = [
  { label: "Role", hint: "Job and job description" },
  { label: "Evaluation sheet", hint: "Template and skills" },
  { label: "Interview notes", hint: "Record or type, then check" },
  { label: "Evaluation", hint: "Filled and ready to review" },
];

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fieldCount = (s: TemplateStructure) => s.sections.reduce((n, sec) => n + sec.fields.length, 0);

async function send(url: string, init: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}

/* ---------- Building blocks ---------- */

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white ${className}`}>{children}</div>;
}

function PanelHeader({ title, actions, sub }: { title: ReactNode; actions?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 md:px-5">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

const linkButton = "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-accent hover:bg-accent-soft";

/** Vertical progress rail with what's been chosen so far. */
function StepRail({ step, values, onGo }: { step: Step; values: (string | null)[]; onGo: (s: Step) => void }) {
  return (
    <nav aria-label="Progress" className="hidden lg:block">
      <ol className="relative space-y-1">
        {STEPS.map((s, i) => {
          const n = (i + 1) as Step;
          const done = n < step;
          const current = n === step;
          const clickable = done && step < 4;
          const body = (
            <>
              <span
                className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  done ? "bg-accent text-white" : current ? "border-2 border-accent bg-white text-accent" : "border border-slate-300 bg-white text-slate-500"
                }`}
              >
                {done ? <Check className="size-4" aria-hidden /> : n}
              </span>
              <span className="min-w-0 pt-0.5 text-left">
                <span className={`block text-sm font-semibold ${current || done ? "text-ink" : "text-slate-500"}`}>{s.label}</span>
                <span className="block truncate text-xs text-slate-500">{done && values[i] ? values[i] : s.hint}</span>
              </span>
            </>
          );
          return (
            <li key={s.label} className="relative" aria-current={current ? "step" : undefined}>
              {n < STEPS.length && <span className="absolute left-[13px] top-9 h-[calc(100%-1.75rem)] w-px bg-slate-200" aria-hidden />}
              {clickable ? (
                <button type="button" onClick={() => onGo(n)} className="flex w-full gap-3 rounded-lg p-2 hover:bg-white">
                  {body}
                </button>
              ) : (
                <div className={`flex gap-3 rounded-lg p-2 ${current ? "bg-white shadow-[0_1px_2px_rgba(15,27,45,0.06)] ring-1 ring-slate-200" : ""}`}>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Phone: one line of progress instead of the rail. */
function StepBar({ step }: { step: Step }) {
  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>
          Step {step} of {STEPS.length}
        </span>
        <span className="text-ink">{STEPS[step - 1].label}</span>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1">
        {STEPS.map((s, i) => (
          <span key={s.label} className={`h-1 rounded-full ${i < step ? "bg-accent" : "bg-slate-200"}`} />
        ))}
      </div>
    </div>
  );
}

/** Job description with its headings and bullets laid out. */
function JdView({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: number) => {
    if (list.length) {
      blocks.push(
        <ul key={`l${key}`} className="mt-1.5 list-disc space-y-1 pl-5 marker:text-slate-400">
          {list.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (/^[-•*]\s+/.test(line)) return list.push(line.replace(/^[-•*]\s+/, ""));
    flush(i);
    if (!line) return;
    const isHeading = line.length < 40 && !/[.,;:]$/.test(line) && i > 0 && lines[i + 1]?.trim().match(/^[-•*]|^[A-Z]/) && !line.includes("·");
    // Skip the title line and the "Dept · Level · Location" line; they show above.
    if (i === 0 && lines.length > 2 && line.length < 80) return;
    if ((line.match(/ · /g) ?? []).length >= 2) return;
    blocks.push(
      isHeading ? (
        <h4 key={i} className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500 first:mt-0">
          {line}
        </h4>
      ) : (
        <p key={i} className="mt-1.5">
          {line}
        </p>
      ),
    );
  });
  flush(lines.length);
  return <div className="text-sm leading-relaxed text-slate-700">{blocks}</div>;
}

const TYPE_LABEL: Record<string, string> = { rating: "Rating", text: "Text", yes_no: "Yes / no", recommendation: "Decision" };

/** The scorecard laid out as a document: sections, criteria, type and guidance. */
function ScorecardPreview({ sheet }: { sheet: TemplateStructure }) {
  const { min, max, labels } = sheet.scale;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-4 py-3 text-xs text-slate-500 md:px-5">
        <span className="font-medium text-slate-700">Rating scale</span>
        {Array.from({ length: max - min + 1 }, (_, i) => (
          <span key={i} className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
            {min + i}
            {labels[i] ? ` · ${labels[i]}` : ""}
          </span>
        ))}
      </div>
      {sheet.sections.map((s) => (
        <div key={s.title} className="border-b border-slate-100 last:border-0">
          <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 md:px-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">{s.title}</span>
            {s.title === SKILLS_SECTION && <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent">From the skill set</span>}
          </div>
          <ul className="divide-y divide-slate-100">
            {s.fields.map((f) => (
              <li key={f.id} className="flex items-start gap-3 px-4 py-2.5 md:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{f.label}</span>
                  {f.guidance && <span className="block text-xs text-slate-500">{f.guidance}</span>}
                </span>
                <span className="shrink-0 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">{TYPE_LABEL[f.type]}</span>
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
    <div className="inline-grid w-full grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:w-auto" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${
            value === o.value ? "bg-white text-ink shadow-sm ring-1 ring-slate-200" : "text-slate-600 hover:text-ink"
          }`}
        >
          {o.icon} {o.label}
        </button>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
      <input className={`${inputClass} !py-2 pl-9 text-sm`} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}

/* ---------- The flow ---------- */

export function NewDebrief({
  initialRoles,
  initialSheets,
  startRole,
  startSheet,
  startSkills = null,
  startAtSheet = false,
  addRole = false,
}: {
  initialRoles: RoleOption[];
  initialSheets: SheetOption[];
  startRole: string | null;
  startSheet: string | null;
  startSkills?: string | null;
  startAtSheet?: boolean;
  addRole?: boolean;
}) {
  const router = useRouter();
  const [roles, setRoles] = useState(initialRoles);
  const [sheets, setSheets] = useState(initialSheets);

  const preRole = initialRoles.find((r) => r.id === startRole) ?? null;
  const preSheet = initialSheets.find((s) => s.id === startSheet && s.kind === "template") ?? null;
  const [step, setStep] = useState<Step>(preRole ? (preSheet && !startAtSheet ? 3 : 2) : 1);

  // Step 1: role and job description
  const [roleId, setRoleId] = useState<string | null>(preRole?.id ?? initialRoles[0]?.id ?? null);
  const [creatingRole, setCreatingRole] = useState(addRole || initialRoles.length === 0);
  const [roleQuery, setRoleQuery] = useState("");
  const [title, setTitle] = useState("");
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");
  const [replaceJd, setReplaceJd] = useState(false);
  const [jdOpen, setJdOpen] = useState(false);

  // Step 2: evaluation sheet
  const defaultTemplate = (r: RoleOption | null, list: SheetOption[]) => {
    const templates = list.filter((s) => s.kind === "template");
    return (templates.find((s) => s.id === r?.template_id) ?? templates.find((s) => s.name === TECHNICAL_TEMPLATE.name) ?? templates[0])?.id ?? null;
  };
  const defaultSkills = (r: RoleOption | null, list: SheetOption[]) => (r ? matchSkillSet(r.title, list.filter((s) => s.kind === "skills"))?.id ?? null : null);
  const [sheetId, setSheetId] = useState<string | null>(preSheet?.id ?? defaultTemplate(preRole, initialSheets));
  const [skillsId, setSkillsId] = useState<string | null>(
    initialSheets.some((s) => s.id === startSkills && s.kind === "skills") ? startSkills : defaultSkills(preRole, initialSheets),
  );
  const [round, setRound] = useState(TECHNICAL_ROUNDS[0]);
  const [adding, setAdding] = useState<null | "template" | "skills">(initialSheets.some((s) => s.kind === "template") ? null : "template");
  const [skillQuery, setSkillQuery] = useState("");
  const [skillMode, setSkillMode] = useState<"type" | "suggest">("type");
  const [skillName, setSkillName] = useState("");
  const [skillLines, setSkillLines] = useState("");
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
  const templates = sheets.filter((s) => s.kind === "template");
  const skillSets = sheets.filter((s) => s.kind === "skills");
  const template = templates.find((s) => s.id === sheetId) ?? null;
  const skills = skillSets.find((s) => s.id === skillsId) ?? null;
  const isTechnical = template?.name === TECHNICAL_TEMPLATE.name;
  const composed = useMemo(
    () => (template ? composeSheet(template.structure, skills?.structure ?? null, isTechnical ? round : null) : null),
    [template, skills, isTechnical, round],
  );
  const needsJd = !creatingRole && role !== null && (!role.jd_text.trim() || replaceJd);

  useEffect(() => {
    setError(null);
    window.scrollTo({ top: 0 });
  }, [step]);

  const visibleRoles = useMemo(() => {
    const q = roleQuery.trim().toLowerCase();
    return roles.filter((r) => !q || r.title.toLowerCase().includes(q) || jdMeta(r.title, r.jd_text)?.department.toLowerCase().includes(q));
  }, [roles, roleQuery]);

  const matchedSkills = role ? matchSkillSet(role.title, skillSets)?.id : undefined;
  const visibleSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    const list = skillSets.filter((s) => !q || s.name.toLowerCase().includes(q) || s.structure.sections.some((sec) => sec.fields.some((f) => f.label.toLowerCase().includes(q))));
    // The skill set that matches the role first.
    return list.sort((a, b) => Number(b.id === matchedSkills) - Number(a.id === matchedSkills));
  }, [skillSets, skillQuery, matchedSkills]);

  const guide = useMemo(() => composed?.sections.filter((s) => s.fields.some((f) => f.type === "rating")) ?? [], [composed]);

  function jdForm(): FormData | string {
    if (jdFile && fileProblem(jdFile)) return `${jdFile.name}: ${fileProblem(jdFile)}`;
    if (!jdFile && !jdText.trim()) return "Upload the job description, or paste its text.";
    const form = new FormData();
    if (jdFile) form.set("jd_file", jdFile);
    else form.set("jd_text", jdText);
    return form;
  }

  function goToSheet(r: RoleOption) {
    setSheetId(defaultTemplate(r, sheets));
    setSkillsId(defaultSkills(r, sheets));
    setAdding(templates.length === 0 ? "template" : null);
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
      form.set("template_mode", "none");
      setBusy(true);
      try {
        const data = await send("/api/roles", { method: "POST", body: form });
        const created: RoleOption = { id: data.roleId, title: title.trim(), jd_text: data.jdText ?? "", template_id: null };
        setRoles((rs) => [...rs, created]);
        setRoleId(created.id);
        setCreatingRole(false);
        setTitle("");
        goToSheet(created);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!role) return setError("Select a role.");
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
    if (adding === "template") {
      form.set("mode", "upload");
      if (tplFile && fileProblem(tplFile)) return setError(`${tplFile.name}: ${fileProblem(tplFile)}`);
      if (!tplFile && !tplText.trim()) return setError("Upload your evaluation template, or paste its text.");
      if (tplFile) form.set("tpl_file", tplFile);
      else form.set("tpl_text", tplText);
    } else if (skillMode === "type") {
      form.set("mode", "skills");
      form.set("name", skillName.trim() || `${role?.title ?? "New"} skills`);
      form.set("skills", skillLines);
      if (!skillLines.trim()) return setError("Add at least one skill, one per line.");
    } else {
      form.set("mode", "suggest");
      if (roleId) form.set("role_id", roleId);
    }
    setBusy(true);
    try {
      const { template: created } = await send("/api/templates", { method: "POST", body: form });
      const kind = adding === "template" ? "template" : "skills";
      setSheets((ss) => [...ss, { ...(created as SheetOption), kind }]);
      if (kind === "template") setSheetId(created.id);
      else setSkillsId(created.id);
      setAdding(null);
      setTplFile(null);
      setTplText("");
      setSkillLines("");
      setSkillName("");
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
    if (words(notes) < MIN_WORDS) return setError("Your notes are too short to fill the evaluation sheet. Add a line for each criterion you assessed.");
    if (!role || !template) return setError("Select a role and an evaluation template first.");

    setStep(4);
    setFillStep(0);
    const timer = setInterval(() => setFillStep((s) => Math.min(s + 1, 1)), 12000);
    const form = new FormData();
    form.set("role_id", role.id);
    form.set("template_id", template.id);
    if (skills) form.set("skills_id", skills.id);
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

  const backToSheet = `/app/new?role=${roleId ?? ""}&template=${sheetId ?? ""}&skills=${skillsId ?? ""}&at=sheet`;
  const meta = role ? jdMeta(role.title, role.jd_text) : undefined;

  /* ---------- Step bodies ---------- */

  const roleStep = creatingRole ? (
    <Panel>
      <PanelHeader
        title="Add a role"
        sub="Job title and job description"
        actions={
          roles.length > 0 && (
            <button type="button" className={linkButton} onClick={() => setCreatingRole(false)}>
              <X className="size-4" aria-hidden /> Cancel
            </button>
          )
        }
      />
      <div className="space-y-5 p-4 md:p-5">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Job title</span>
          <input className={`${inputClass} mt-1.5`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior Backend Engineer" maxLength={120} />
        </label>
        <FileOrText label="Job description" hint="Job posting as a PDF, screenshot or text" file={jdFile} setFile={setJdFile} text={jdText} setText={setJdText} />
      </div>
    </Panel>
  ) : (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Panel className="overflow-hidden">
        <PanelHeader
          title="Open roles"
          sub={`${roles.length} roles`}
          actions={
            <button type="button" className={linkButton} onClick={() => setCreatingRole(true)}>
              <Plus className="size-4" aria-hidden /> Add role
            </button>
          }
        />
        <div className="border-b border-slate-100 p-3">
          <SearchBox value={roleQuery} onChange={setRoleQuery} placeholder="Search roles or departments" />
        </div>
        <ul className="max-h-[26rem] divide-y divide-slate-100 overflow-y-auto" role="radiogroup" aria-label="Role">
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
                  className={`flex w-full items-center gap-3 border-l-2 px-4 py-3 text-left transition ${on ? "border-accent bg-accent-soft/60" : "border-transparent hover:bg-slate-50"}`}
                >
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${on ? "bg-accent text-white" : "bg-slate-100 text-slate-500"}`}>
                    <Briefcase className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{r.title}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {m ? `${m.department} · ${m.location}` : r.jd_text.trim() ? "Job description added" : "No job description yet"}
                    </span>
                  </span>
                  {!r.jd_text.trim() && <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200">JD missing</span>}
                </button>
              </li>
            );
          })}
          {visibleRoles.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No roles match &ldquo;{roleQuery}&rdquo;.</li>}
        </ul>
      </Panel>

      {role && (
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Job description"
            sub={role.title}
            actions={
              role.jd_text.trim() && (
                <button type="button" className={linkButton} onClick={() => setReplaceJd(!replaceJd)}>
                  {replaceJd ? "Keep current" : (<><Upload className="size-4" aria-hidden /> Replace</>)}
                </button>
              )
            }
          />
          {meta && !needsJd && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-slate-100 px-4 py-2.5 text-xs text-slate-600 md:px-5">
              <span className="inline-flex items-center gap-1"><Briefcase className="size-3.5 text-slate-400" aria-hidden /> {meta.department}</span>
              <span className="inline-flex items-center gap-1"><UserRound className="size-3.5 text-slate-400" aria-hidden /> {meta.level}</span>
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-slate-400" aria-hidden /> {meta.location}</span>
            </div>
          )}
          <div className="p-4 md:p-5">
            {needsJd ? (
              <>
                {!role.jd_text.trim() && <p className="mb-3 text-sm text-amber-700">This role has no job description yet. Add it so the evaluation has context.</p>}
                <FileOrText label="Job description" hint="Job posting as a PDF, screenshot or text" file={jdFile} setFile={setJdFile} text={jdText} setText={setJdText} />
              </>
            ) : (
              <div className="relative">
                <div className={jdOpen ? "" : "max-h-72 overflow-hidden"}>
                  <JdView text={role.jd_text} />
                </div>
                {!jdOpen && role.jd_text.length > 500 && (
                  <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-white via-white/90 pt-12">
                    <button type="button" onClick={() => setJdOpen(true)} className={`${secondaryButton} !py-1.5`}>
                      Show full description <ChevronDown className="size-4" aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </Panel>
      )}
    </div>
  );

  const radioRow = (on: boolean) =>
    `flex w-full items-center gap-3 border-l-2 px-4 py-3 text-left transition ${on ? "border-accent bg-accent-soft/60" : "border-transparent hover:bg-slate-50"}`;

  const addPanel =
    adding === "template" ? (
      <Panel>
        <PanelHeader
          title="Upload your own template"
          sub="We read your company's form and keep its wording"
          actions={
            templates.length > 0 && (
              <button type="button" className={linkButton} onClick={() => setAdding(null)}>
                <X className="size-4" aria-hidden /> Cancel
              </button>
            )
          }
        />
        <div className="space-y-4 p-4 md:p-5">
          <FileOrText label="Evaluation template" hint="PDF, screenshot or text" file={tplFile} setFile={setTplFile} text={tplText} setText={setTplText} />
          <button type="button" className={`${secondaryButton} w-full sm:w-auto`} onClick={addSheet} disabled={busy}>
            {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
            {busy ? "Reading your template… about 20 s" : "Add template"}
          </button>
        </div>
      </Panel>
    ) : (
      <Panel>
        <PanelHeader
          title="Add skills"
          sub={`The skills to rate for ${role?.title ?? "this role"}`}
          actions={
            <button type="button" className={linkButton} onClick={() => setAdding(null)}>
              <X className="size-4" aria-hidden /> Cancel
            </button>
          }
        />
        <div className="space-y-4 p-4 md:p-5">
          <Segmented
            value={skillMode}
            onChange={setSkillMode}
            options={[
              { value: "type", label: "Type them", icon: <Keyboard className="size-4" aria-hidden /> },
              { value: "suggest", label: "From the JD", icon: <Sparkles className="size-4" aria-hidden /> },
            ]}
          />
          {skillMode === "type" ? (
            <>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Name</span>
                <input className={`${inputClass} mt-1.5`} value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder={`${role?.title ?? "Role"} skills`} maxLength={80} />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Skills, one per line</span>
                <span className="mt-0.5 block text-xs text-slate-500">Add what good looks like after a dash, if you like.</span>
                <textarea
                  className={`${inputClass} mt-1.5 min-h-36 text-sm leading-relaxed`}
                  value={skillLines}
                  onChange={(e) => setSkillLines(e.target.value)}
                  placeholder={"Angular - components, RxJS, state management\nPython - clean, tested code\nSQL"}
                />
              </label>
            </>
          ) : (
            <p className="text-sm text-slate-600">We&apos;ll pick 4 to 6 skills from the {role?.title ?? "role"} job description. You can edit them afterwards.</p>
          )}
          <button type="button" className={`${secondaryButton} w-full sm:w-auto`} onClick={addSheet} disabled={busy}>
            {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            {busy ? (skillMode === "type" ? "Saving…" : "Picking skills from the JD… about 15 s") : "Save skills"}
          </button>
        </div>
      </Panel>
    );

  const sheetStep = (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel className="overflow-hidden">
          <PanelHeader
            title="1. Template"
            sub="The form your company uses for this round"
            actions={
              adding !== "template" && (
                <button type="button" className={linkButton} onClick={() => setAdding("template")}>
                  <Upload className="size-4" aria-hidden /> Upload
                </button>
              )
            }
          />
          <ul className="divide-y divide-slate-100" role="radiogroup" aria-label="Evaluation template">
            {templates.map((t) => {
              const on = t.id === sheetId;
              const technical = t.name === TECHNICAL_TEMPLATE.name;
              return (
                <li key={t.id}>
                  <button type="button" role="radio" aria-checked={on} onClick={() => setSheetId(t.id)} className={radioRow(on)}>
                    <FileText className={`size-4 shrink-0 ${on ? "text-accent" : "text-slate-400"}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{t.name}</span>
                      <span className="block text-xs text-slate-500">{technical ? "Technical round 1 and round 2" : `${fieldCount(t.structure)} fields · ${t.structure.sections.length} sections`}</span>
                    </span>
                  </button>
                  {on && technical && (
                    <div className="flex items-center gap-2 border-l-2 border-accent bg-accent-soft/60 px-4 pb-3 pl-11">
                      <span className="text-xs font-medium text-slate-600">Round</span>
                      {TECHNICAL_ROUNDS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          aria-pressed={round === r}
                          onClick={() => setRound(r)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition ${round === r ? "bg-accent text-white ring-accent" : "bg-white text-slate-600 ring-slate-200 hover:text-ink"}`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader
            title="2. Skills"
            sub="Rated in the template's Skills and rating section"
            actions={
              adding !== "skills" && (
                <button type="button" className={linkButton} onClick={() => setAdding("skills")}>
                  <Plus className="size-4" aria-hidden /> Add skills
                </button>
              )
            }
          />
          <div className="border-b border-slate-100 p-3">
            <SearchBox value={skillQuery} onChange={setSkillQuery} placeholder="Search skills or roles" />
          </div>
          <ul className="max-h-[22rem] divide-y divide-slate-100 overflow-y-auto" role="radiogroup" aria-label="Skills">
            {visibleSkills.map((k) => {
              const on = k.id === skillsId;
              const list = k.structure.sections.flatMap((sec) => sec.fields.map((f) => f.label));
              return (
                <li key={k.id}>
                  <button type="button" role="radio" aria-checked={on} onClick={() => setSkillsId(k.id)} className={radioRow(on)}>
                    <ListChecks className={`size-4 shrink-0 ${on ? "text-accent" : "text-slate-400"}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{k.name}</span>
                      <span className="block truncate text-xs text-slate-500">{list.join(", ")}</span>
                    </span>
                    {k.id === matchedSkills && <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent">Matches role</span>}
                  </button>
                </li>
              );
            })}
            <li>
              <button type="button" role="radio" aria-checked={skillsId === null} onClick={() => setSkillsId(null)} className={radioRow(skillsId === null)}>
                <X className={`size-4 shrink-0 ${skillsId === null ? "text-accent" : "text-slate-400"}`} aria-hidden />
                <span className="text-sm font-medium text-slate-600">No separate skills</span>
              </button>
            </li>
          </ul>
        </Panel>
      </div>

      {adding ? (
        addPanel
      ) : (
        composed &&
        template && (
          <Panel className="self-start overflow-hidden">
            <PanelHeader
              title={composed.name}
              sub={`${fieldCount(composed)} fields${skills ? ` · skills from ${skills.name}` : ""}`}
              actions={
                <>
                  <Link href={`/app/templates/${template.id}?next=${encodeURIComponent(backToSheet)}`} className={linkButton}>
                    <Pencil className="size-3.5" aria-hidden /> Template
                  </Link>
                  {skills && (
                    <Link href={`/app/templates/${skills.id}?next=${encodeURIComponent(backToSheet)}`} className={linkButton}>
                      <Pencil className="size-3.5" aria-hidden /> Skills
                    </Link>
                  )}
                </>
              }
            />
            <ScorecardPreview sheet={composed} />
          </Panel>
        )
      )}
    </div>
  );

  const notesBox = (label: string, hint?: string) => (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-xs tabular-nums text-slate-400">{words(notes)} words</span>
      </span>
      {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      <textarea
        className={`${inputClass} mt-1.5 min-h-60 text-[15px] leading-relaxed`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="How did it go? Cover each criterion with examples of what the candidate said or did."
      />
    </label>
  );

  const notesStep = (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-4">
        <Panel>
          <PanelHeader title="Candidate" />
          <div className="grid gap-4 p-4 sm:grid-cols-2 md:p-5">
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Candidate name</span>
              <input className={`${inputClass} mt-1.5`} value={candidate} onChange={(e) => setCandidate(e.target.value)} placeholder="e.g. Priya Raman" maxLength={80} autoComplete="off" />
            </label>
            <div className="text-sm">
              <span className="font-medium text-slate-700">Interview for</span>
              <p className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-700">{role?.title ?? "—"}</p>
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Interview notes"
            sub={notesMode === "voice" ? "Up to 3 minutes. Audio is turned into text and not stored." : "Type or paste your notes."}
            actions={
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
            }
          />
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
                <div className="mb-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">
                  <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> Transcribed from a {audio ? clock(audio.seconds) : ""} voice note. Check it and fix anything we misheard; the evaluation is filled from exactly this text.
                </div>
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
        </Panel>
      </div>

      {guide.length > 0 && (
        <Panel className="self-start overflow-hidden xl:sticky xl:top-24">
          <PanelHeader title="Interview guide" sub="Cover these in your notes" actions={<ClipboardList className="size-4 text-slate-400" aria-hidden />} />
          {guide.map((s) => (
            <div key={s.title} className="border-b border-slate-100 px-4 py-3 last:border-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{s.title}</p>
              <ul className="mt-1.5 space-y-1.5">
                {s.fields
                  .filter((f) => f.type === "rating")
                  .map((f) => (
                    <li key={f.id} className="text-sm">
                      <span className="font-medium text-ink">{f.label}</span>
                      {f.guidance && <span className="block text-xs text-slate-500">{f.guidance}</span>}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </Panel>
      )}
    </div>
  );

  const fillingStep = (
    <Panel className="flex flex-col items-center px-6 py-14 text-center">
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
    </Panel>
  );

  /* ---------- Header and actions ---------- */

  const heading: Record<Step, [string, string]> = {
    1: ["Select the role", "The job description loads with it and gives the evaluation context."],
    2: ["Build the evaluation sheet", "Pick the template for this round, then the skills to rate. The skills fill the template's Skills and rating section."],
    3: ["Capture your interview notes", "Record a voice note or type. You'll check the text before anything is filled."],
    4: ["Preparing the evaluation", "Hang tight while we fill the evaluation sheet."],
  };

  let primary: ReactNode = null;
  if (step === 1) {
    primary = (
      <button className={primaryButton} onClick={continueFromRole} disabled={busy || (!creatingRole && !role)}>
        {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
        {busy ? "Reading the job description…" : creatingRole ? "Save role and continue" : "Continue"}
      </button>
    );
  } else if (step === 2) {
    primary = (
      <button className={primaryButton} onClick={() => (composed && !adding ? setStep(3) : setError("Choose a template, or add yours first."))} disabled={busy || !composed || !!adding}>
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
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-4 hidden text-xs font-semibold uppercase tracking-wider text-slate-500 lg:block">New debrief</p>
        <StepRail step={step} values={[role?.title ?? null, composed?.name ?? null, candidate || null, null]} onGo={setStep} />
        <StepBar step={step} />
      </aside>

      <section className="min-w-0">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Step {step} of {STEPS.length}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink md:text-2xl">{heading[step][0]}</h1>
          <p className="mt-1 text-sm text-slate-600">{heading[step][1]}</p>
        </div>

        {step === 1 ? roleStep : step === 2 ? sheetStep : step === 3 ? notesStep : fillingStep}
        <ErrorNote message={error} />

        {step < 4 && (
          <>
            <div className="mt-6 hidden items-center justify-between border-t border-slate-200 pt-5 md:flex">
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
      </section>
    </div>
  );
}
