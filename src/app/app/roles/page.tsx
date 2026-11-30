import { Briefcase, ListChecks, Plus, Users } from "lucide-react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { Page, PageHeader, headerButton, liftCard } from "@/components/ui";
import { jdSummary } from "@/lib/jd";
import { ensureLibrary } from "@/lib/library-seed";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";

export const dynamic = "force-dynamic";

function AddRole() {
  return (
    <Link href="/app/roles/new" className={headerButton}>
      <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> Add role
    </Link>
  );
}

export default async function RolesPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);
  const { data } = await supabase
    .from("roles")
    .select("id, title, jd_text, templates(structure, source), evaluations(count)")
    .order("title", { ascending: true });

  const roles = (data ?? []).map((r) => {
    const tpl = Array.isArray(r.templates) ? r.templates[0] : r.templates;
    return {
      id: r.id as string,
      title: r.title as string,
      jd: r.jd_text as string,
      skills: tpl?.source === "skills" ? (TemplateStructure.safeParse(tpl.structure).data?.sections.flatMap((x) => x.fields.map((f) => f.label)) ?? []) : [],
      count: (r.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0,
    };
  });

  return (
    <Page width="wide">
      <PageHeader
        title="Roles"
        description={`${roles.length} open roles. Each holds its job description and the skills to rate.`}
        actions={<AddRole />}
        actionsOnPhone
        hideDescriptionOnPhone
      />

      <ul className="stagger mt-4 grid gap-3 sm:grid-cols-2 md:mt-6 xl:grid-cols-3">
        {roles.map((r, i) => (
          <li key={r.id} style={{ "--i": i } as CSSProperties} className={`group relative flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white ${liftCard}`}>
            <Link href={`/app/roles/${r.id}`} className="flex flex-1 flex-col px-4 py-3 sm:p-4">
              <span className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent transition group-hover:scale-105 sm:size-9">
                  <Briefcase className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 self-center">
                  <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:text-accent">{r.title}</span>
                </span>
              </span>
              <span className="mt-3 hidden text-sm leading-relaxed text-slate-600 sm:line-clamp-2">
                {r.jd.trim() ? jdSummary(r.jd) : <span className="text-amber-700">No job description yet. Add one so evaluations have context.</span>}
              </span>
            </Link>
            <div className="flex min-w-0 items-center gap-3 border-t border-slate-100 px-4 py-2 text-xs text-slate-500 sm:py-2.5">
              <span className="inline-flex min-w-0 flex-1 items-center gap-1.5" title={r.skills.join(", ")}>
                <ListChecks className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">
                  {r.skills.length ? (
                    <>
                      {r.skills.length} skills: {r.skills.join(", ")}
                    </>
                  ) : (
                    "No skills yet"
                  )}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1" title="Candidates evaluated">
                <Users className="size-3.5" aria-hidden /> {r.count}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Page>
  );
}
