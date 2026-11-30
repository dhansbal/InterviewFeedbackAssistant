import { FilePenLine, FileText, Plus } from "lucide-react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { Page, PageHeader, Tag, headerButton, liftCard } from "@/components/ui";
import { SKILLS_SECTION, TECHNICAL_TEMPLATE } from "@/lib/library";
import { ensureLibrary } from "@/lib/library-seed";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";

export const dynamic = "force-dynamic";

const tag = (source: string) => (source === "library" ? { label: "Pre-defined", tone: "slate" as const } : { label: "Custom", tone: "indigo" as const });

const card = `group flex h-full flex-col rounded-xl border border-slate-200 bg-white px-4 py-3 md:p-4 ${liftCard}`;

export default async function SheetsPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);
  const { data } = await supabase
    .from("templates")
    .select("id, name, source, structure")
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
      },
    ];
  });
  const templates = rows.filter((r) => r.source !== "skills").sort((a, b) => Number(b.source === "library") - Number(a.source === "library"));

  return (
    <Page width="wide">
      <PageHeader
        title="Evaluation sheets"
        description="The forms Debrief fills in. Each role's skills are rated in the template's Skills and rating section."
        actions={
          <Link href="/app/sheets/new" className={headerButton}>
            <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> <span>
              Upload<span className="hidden md:inline"> template</span>
            </span>
          </Link>
        }
        actionsOnPhone
        hideDescriptionOnPhone
      />

      <section className="mt-4 md:mt-6">
        <ul className="stagger grid gap-3 md:grid-cols-2">
          {templates.map((t, i) => {
            const source = tag(t.source);
            return (
              <li key={t.id} style={{ "--i": i } as CSSProperties}>
                <Link href={`/app/templates/${t.id}?next=/app/sheets`} className={card}>
                  <span className="flex items-start gap-3">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition group-hover:scale-105 md:size-9 ${t.source === "library" ? "bg-accent-soft text-accent" : "bg-violet-50 text-violet-600"}`}>
                      {t.source === "library" ? <FileText className="size-4" aria-hidden /> : <FilePenLine className="size-4" aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:text-accent">{t.name}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <Tag tone={source.tone} className="!px-2 !py-0.5 !text-[11px]">
                          {source.label}
                        </Tag>
                        {t.name === TECHNICAL_TEMPLATE.name ? "Used for Technical Round 1 and Round 2" : `${t.fields} fields · ${t.structure.sections.length} sections`}
                      </span>
                    </span>
                  </span>
                  <span className="mt-3 hidden flex-wrap gap-1.5 md:flex">
                    {t.structure.sections.map((sec) => (
                      <span
                        key={sec.title}
                        className={`rounded-md px-2 py-0.5 text-xs ring-1 ring-inset ${sec.title === SKILLS_SECTION ? "bg-accent-soft text-accent ring-accent/20" : "bg-slate-50 text-slate-600 ring-slate-200"}`}
                      >
                        {sec.title} <span className="tabular-nums opacity-60">{sec.title === SKILLS_SECTION && !sec.fields.length ? "+ skills" : sec.fields.length}</span>
                      </span>
                    ))}
                  </span>
                  <span className="hidden min-h-3.5 flex-1 md:block" />
                  <span className="hidden items-center gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500 md:flex">
                    <span className="min-w-0 flex-1 truncate">{t.name === TECHNICAL_TEMPLATE.name ? "Technical Round 1 and 2" : /management/i.test(t.name) ? "Management Round" : "Any round"}</span>
                    <span className="inline-flex items-center gap-0.5 font-medium text-accent">Open<span aria-hidden className="transition group-hover:translate-x-0.5">→</span></span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </Page>
  );
}
