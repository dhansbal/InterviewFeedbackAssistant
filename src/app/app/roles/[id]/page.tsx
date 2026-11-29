import { ChevronRight, FileText, ListChecks, Mic, Pencil, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Avatar, BackLink, Card, Page, PageHeader, Tag, primaryButton } from "@/components/ui";
import { formatDate, recommendationTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getUser();
  const { data: role } = await supabase
    .from("roles")
    .select("id, title, jd_text, template_id, templates(name, structure)")
    .eq("id", id)
    .maybeSingle();
  if (!role) notFound();
  const tpl = Array.isArray(role.templates) ? role.templates[0] : role.templates;
  const structure = TemplateStructure.safeParse(tpl?.structure);
  const allFields = structure.success ? structure.data.sections.flatMap((s) => s.fields) : [];
  const rated = allFields.filter((f) => f.type === "rating");
  const criteria = rated.length ? rated : allFields;

  const { data: evaluations } = await supabase
    .from("evaluations")
    .select("id, candidate_label, created_at, result->>recommendation")
    .eq("role_id", id)
    .order("created_at", { ascending: false });

  const startHref = `/app/new?role=${role.id}${role.template_id ? `&template=${role.template_id}` : ""}`;
  const start = (
    <Link href={startHref} className={primaryButton}>
      <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> New debrief
    </Link>
  );

  return (
    <Page>
      <BackLink href="/app/roles">Roles</BackLink>
      <PageHeader eyebrow={tpl?.name ?? "No evaluation sheet yet"} title={role.title} actions={start} />

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
        <div className="space-y-5">
          <Card className="!p-0">
            <h2 className="flex items-center gap-2 px-5 pt-5 font-semibold text-ink md:px-6">
              <Users className="size-5 text-indigo-600" aria-hidden /> Candidates
              <span className="ml-auto text-sm font-normal text-slate-500">{evaluations?.length ?? 0}</span>
            </h2>
            {!evaluations?.length ? (
              <p className="px-5 pb-5 pt-2 text-sm text-slate-500 md:px-6">No debriefs yet. Start one right after your next interview.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                {evaluations.map((e) => (
                  <li key={e.id}>
                    <Link href={`/app/evaluations/${e.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50 md:px-6">
                      <Avatar label={e.candidate_label} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{e.candidate_label}</span>
                        <span className="text-xs text-slate-500">{formatDate(e.created_at)}</span>
                      </span>
                      {e.recommendation && <Tag tone={recommendationTone(e.recommendation)}>{e.recommendation}</Tag>}
                      <LinkIcon className="size-4 text-indigo-500" icon={<ChevronRight className="size-4 text-slate-300" aria-hidden />} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="flex items-center gap-2 font-semibold text-ink">
              <FileText className="size-5 text-indigo-600" aria-hidden /> Job description
            </h2>
            {role.jd_text.trim() ? (
              <details className="group mt-3">
                <summary className="cursor-pointer list-none text-sm leading-relaxed text-slate-600">
                  <span className="line-clamp-3 whitespace-pre-wrap group-open:hidden">{role.jd_text}</span>
                  <span className="mt-1 inline-block font-medium text-indigo-600 group-open:hidden">Show all</span>
                </summary>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{role.jd_text}</p>
              </details>
            ) : (
              <p className="mt-2 text-sm text-slate-500">None yet. You&apos;ll be asked for it when you start a debrief.</p>
            )}
          </Card>
        </div>

        <aside>
          {criteria.length > 0 && (
            <Card>
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-semibold text-ink">
                  <ListChecks className="size-5 text-indigo-600" aria-hidden /> Criteria
                </h2>
                {role.template_id && (
                  <Link href={`/app/templates/${role.template_id}?role=${role.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">
                    <Pencil className="size-3.5" aria-hidden /> Edit evaluation sheet
                  </Link>
                )}
              </div>
              <ul className="mt-4 space-y-3">
                {criteria.map((c) => (
                  <li key={c.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-indigo-400" aria-hidden />
                    <span>
                      <span className="font-medium text-ink">{c.label}</span>
                      {c.guidance && <span className="block text-slate-500">{c.guidance}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>

      <ActionBar desktop={false}>{start}</ActionBar>
    </Page>
  );
}
