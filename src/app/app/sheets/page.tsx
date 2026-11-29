import { FileText, Plus } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Page, PageHeader, Tag, primaryButton } from "@/components/ui";
import { ensureLibrary } from "@/lib/library-seed";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";

export const dynamic = "force-dynamic";

function AddSheet() {
  return (
    <Link href="/app/sheets/new" className={primaryButton}>
      <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> Add evaluation sheet
    </Link>
  );
}

const SOURCE: Record<string, { label: string; tone: "slate" | "indigo" | "green" }> = {
  upload: { label: "Your company's", tone: "green" },
  job_description: { label: "From a job description", tone: "indigo" },
  library: { label: "Ready-made", tone: "slate" },
};

export default async function SheetsPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);
  const { data } = await supabase
    .from("templates")
    .select("id, name, source, structure, roles(title)")
    .eq("confirmed", true)
    .order("name", { ascending: true });

  const sheets = (data ?? []).map((s) => {
    const parsed = TemplateStructure.safeParse(s.structure);
    const sections = parsed.success ? parsed.data.sections : [];
    return {
      id: s.id as string,
      name: s.name as string,
      source: SOURCE[s.source as string] ?? { label: "Saved", tone: "slate" as const },
      sections,
      fields: sections.reduce((n, sec) => n + sec.fields.length, 0),
      roles: ((s.roles as unknown as { title: string }[]) ?? []).map((r) => r.title),
    };
  });

  return (
    <Page width="wide">
      <PageHeader
        title="Evaluation sheets"
        description="The scorecards Debrief fills in. Ready-made sheets share the same core sections; only the role-specific skills change."
        actions={<AddSheet />}
      />

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sheets.map((s) => (
          <li key={s.id}>
            <Link
              href={`/app/templates/${s.id}?next=/app/sheets`}
              className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-accent/40 hover:shadow-[0_2px_8px_rgba(15,27,45,0.06)]"
            >
              <span className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <FileText className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:text-accent">{s.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Tag tone={s.source.tone} className="!px-2 !py-0.5 !text-[11px]">
                      {s.source.label}
                    </Tag>
                    {s.fields} criteria · {s.sections.length} sections
                  </span>
                </span>
              </span>
              <span className="mt-3 flex flex-wrap gap-1.5">
                {s.sections.map((sec) => (
                  <span key={sec.title} className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
                    {sec.title} <span className="tabular-nums text-slate-400">{sec.fields.length}</span>
                  </span>
                ))}
              </span>
              <span className="min-h-3.5 flex-1" />
              <span className="flex items-center gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                <span className="min-w-0 flex-1 truncate">{s.roles.length ? `Used by ${s.roles.join(", ")}` : "Not linked to a role"}</span>
                <span className="font-medium text-accent">Open</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <ActionBar desktop={false}>
        <AddSheet />
      </ActionBar>
    </Page>
  );
}
