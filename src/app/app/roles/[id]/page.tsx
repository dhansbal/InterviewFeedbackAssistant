import { ChevronRight, ListChecks, Pencil, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkIcon } from "@/components/pending";
import { Avatar, BackLink, Card, Page, PageHeader, Stepper, Tag } from "@/components/ui";
import { formatDate, recommendationTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";
import { Recorder } from "./Recorder";

export const dynamic = "force-dynamic";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getUser();
  const { data: role } = await supabase
    .from("roles")
    .select("id, title, template_id, templates(name, confirmed, structure)")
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
  const firstTime = !evaluations?.length;

  return (
    <Page>
      <BackLink href="/app">Your roles</BackLink>
      {firstTime && <Stepper step={3} />}
      <PageHeader
        eyebrow={tpl?.name}
        title={role.title}
        description={firstTime ? "You're set up. Record your first debrief right after the interview." : "Record a debrief for your next candidate."}
        actions={
          role.template_id && (
            <Link
              href={`/app/templates/${role.template_id}?role=${role.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <LinkIcon icon={<Pencil className="size-4" aria-hidden />} /> Edit sheet
            </Link>
          )
        }
      />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        <Recorder roleId={role.id} />

        <aside className="space-y-6">
          {criteria.length > 0 && (
            <Card>
              <h2 className="flex items-center gap-2 font-semibold text-ink">
                <ListChecks className="size-5 text-indigo-600" aria-hidden /> Cover these in your note
              </h2>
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

          <Card className="!p-0">
            <h2 className="flex items-center gap-2 px-5 pt-5 font-semibold text-ink md:px-6">
              <Users className="size-5 text-indigo-600" aria-hidden /> Candidates scored
              {!firstTime && <span className="ml-auto text-sm font-normal text-slate-500">{evaluations!.length}</span>}
            </h2>
            {firstTime ? (
              <p className="px-5 pb-5 pt-2 text-sm text-slate-500 md:px-6">Your evaluations for this role will appear here.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                {evaluations!.map((e) => (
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
        </aside>
      </div>
    </Page>
  );
}
