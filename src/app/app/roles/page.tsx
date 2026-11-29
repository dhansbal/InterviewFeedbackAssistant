import { Briefcase, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Page, PageHeader, primaryButton } from "@/components/ui";
import { ensureLibrary } from "@/lib/library-seed";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function AddRole() {
  return (
    <Link href="/app/new?add=role" className={primaryButton}>
      <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> Add role
    </Link>
  );
}

export default async function RolesPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);
  const { data: roles } = await supabase
    .from("roles")
    .select("id, title, jd_text, templates(name), evaluations(count)")
    .order("title", { ascending: true });

  return (
    <Page width="medium">
      <PageHeader title="Roles" description="Each role keeps its job description, evaluation sheet and candidates." actions={<AddRole />} />
      <ul className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {(roles ?? []).map((r) => {
          const tpl = Array.isArray(r.templates) ? r.templates[0] : r.templates;
          const count = (r.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0;
          return (
            <li key={r.id}>
              <Link href={`/app/roles/${r.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 md:px-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Briefcase className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{r.title}</span>
                  <span className="block truncate text-sm text-slate-500">
                    {tpl?.name ?? "No evaluation sheet yet"} · {count} {count === 1 ? "candidate" : "candidates"}
                    {!r.jd_text.trim() && " · No job description"}
                  </span>
                </span>
                <LinkIcon className="size-4 text-indigo-500" icon={<ChevronRight className="size-4 text-slate-300" aria-hidden />} />
              </Link>
            </li>
          );
        })}
      </ul>
      <ActionBar desktop={false}>
        <AddRole />
      </ActionBar>
    </Page>
  );
}
