import { ChevronRight, FileText, Plus } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Page, PageHeader, primaryButton } from "@/components/ui";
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

const SOURCE: Record<string, string> = { upload: "Uploaded", job_description: "From a job description", library: "Ready-made" };

export default async function SheetsPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);
  const { data: sheets } = await supabase
    .from("templates")
    .select("id, name, source, structure")
    .eq("confirmed", true)
    .order("name", { ascending: true });

  return (
    <Page width="medium">
      <PageHeader title="Evaluation sheets" description="The forms Debrief fills in. Upload your company's own, or edit a ready-made one." actions={<AddSheet />} />
      <ul className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {(sheets ?? []).map((s) => {
          const parsed = TemplateStructure.safeParse(s.structure);
          const fields = parsed.success ? parsed.data.sections.reduce((n, sec) => n + sec.fields.length, 0) : 0;
          return (
            <li key={s.id}>
              <Link href={`/app/templates/${s.id}?next=/app/sheets`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 md:px-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <FileText className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{s.name}</span>
                  <span className="block truncate text-sm text-slate-500">
                    {fields} fields · {SOURCE[s.source] ?? "Saved"}
                  </span>
                </span>
                <span className="text-sm font-medium text-indigo-600">Edit</span>
                <LinkIcon className="size-4 text-indigo-500" icon={<ChevronRight className="size-4 text-slate-300" aria-hidden />} />
              </Link>
            </li>
          );
        })}
      </ul>
      <ActionBar desktop={false}>
        <AddSheet />
      </ActionBar>
    </Page>
  );
}
