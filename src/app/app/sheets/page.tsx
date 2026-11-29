import { FileText, ListChecks, Plus } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Page, PageHeader, Tag, primaryButton, secondaryButton } from "@/components/ui";
import { SKILLS_SECTION, TECHNICAL_TEMPLATE } from "@/lib/library";
import { ensureLibrary } from "@/lib/library-seed";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";

export const dynamic = "force-dynamic";

const SOURCE: Record<string, { label: string; tone: "slate" | "indigo" | "green" }> = {
  upload: { label: "Your company's", tone: "green" },
  job_description: { label: "From a job description", tone: "indigo" },
  library: { label: "Ready-made", tone: "slate" },
};

const card = "group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-accent/40 hover:shadow-[0_2px_8px_rgba(15,27,45,0.06)]";

export default async function SheetsPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);
  const { data } = await supabase
    .from("templates")
    .select("id, name, source, structure, roles(title)")
    .eq("confirmed", true)
    .order("name", { ascending: true });

  const rows = (data ?? []).flatMap((s) => {
    const parsed = TemplateStructure.safeParse(s.structure);
    if (!parsed.success) return [];
    return [
      {
        id: s.id as string,
        name: s.name as string,
        source: s.source as string,
        structure: parsed.data,
        fields: parsed.data.sections.reduce((n, sec) => n + sec.fields.length, 0),
        roles: ((s.roles as unknown as { title: string }[]) ?? []).map((r) => r.title),
      },
    ];
  });
  const templates = rows.filter((r) => r.source !== "skills").sort((a, b) => Number(b.source === "library") - Number(a.source === "library"));
  const skillSets = rows.filter((r) => r.source === "skills");

  return (
    <Page width="wide">
      <PageHeader
        title="Evaluation sheets"
        description="An evaluation sheet is a template plus a skill set. Pick both when you start a debrief; the skills are rated in the template's Skills and rating section."
        actions={
          <Link href="/app/sheets/new" className={primaryButton}>
            <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> Upload template
          </Link>
        }
      />

      <section className="mt-6">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Templates <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] tabular-nums text-slate-600">{templates.length}</span>
        </h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {templates.map((t) => {
            const source = SOURCE[t.source] ?? { label: "Saved", tone: "slate" as const };
            return (
              <li key={t.id}>
                <Link href={`/app/templates/${t.id}?next=/app/sheets`} className={card}>
                  <span className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <FileText className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:text-accent">{t.name}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <Tag tone={source.tone} className="!px-2 !py-0.5 !text-[11px]">
                          {source.label}
                        </Tag>
                        {t.name === TECHNICAL_TEMPLATE.name ? "Used for technical round 1 and round 2" : `${t.fields} fields · ${t.structure.sections.length} sections`}
                      </span>
                    </span>
                  </span>
                  <span className="mt-3 flex flex-wrap gap-1.5">
                    {t.structure.sections.map((sec) => (
                      <span
                        key={sec.title}
                        className={`rounded-md px-2 py-0.5 text-xs ring-1 ring-inset ${sec.title === SKILLS_SECTION ? "bg-accent-soft text-accent ring-accent/20" : "bg-slate-50 text-slate-600 ring-slate-200"}`}
                      >
                        {sec.title} <span className="tabular-nums opacity-60">{sec.title === SKILLS_SECTION && !sec.fields.length ? "+ skills" : sec.fields.length}</span>
                      </span>
                    ))}
                  </span>
                  <span className="min-h-3.5 flex-1" />
                  <span className="flex items-center gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                    <span className="min-w-0 flex-1 truncate">{t.roles.length ? `Default for ${t.roles.length} ${t.roles.length === 1 ? "role" : "roles"}` : "Not a role's default"}</span>
                    <span className="font-medium text-accent">Open</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Skill sets <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] tabular-nums text-slate-600">{skillSets.length}</span>
          </h2>
          <Link href="/app/sheets/new?kind=skills" className={`${secondaryButton} !py-1.5 text-sm`}>
            <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> Add skills
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {skillSets.map((k) => {
            const skills = k.structure.sections.flatMap((sec) => sec.fields);
            return (
              <li key={k.id}>
                <Link href={`/app/templates/${k.id}?next=/app/sheets`} className={card}>
                  <span className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <ListChecks className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:text-accent">{k.name}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{skills.length} skills, rated 1–5</span>
                    </span>
                  </span>
                  <ul className="mt-3 space-y-1 text-sm text-slate-600">
                    {skills.slice(0, 4).map((f) => (
                      <li key={f.id} className="flex gap-2">
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-slate-400" aria-hidden />
                        <span className="min-w-0 truncate">{f.label}</span>
                      </li>
                    ))}
                    {skills.length > 4 && <li className="pl-3 text-xs text-slate-400">+{skills.length - 4} more</li>}
                  </ul>
                  <span className="min-h-3.5 flex-1" />
                  <span className="flex items-center justify-end border-t border-slate-100 pt-2.5 text-xs font-medium text-accent">Open</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <ActionBar desktop={false}>
        <Link href="/app/sheets/new" className={primaryButton}>
          <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> Upload template
        </Link>
      </ActionBar>
    </Page>
  );
}
