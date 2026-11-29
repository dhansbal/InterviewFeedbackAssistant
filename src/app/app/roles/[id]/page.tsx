import { ChevronRight, FileText, ListChecks, Mic, Pencil, Plus, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JdView } from "@/components/JdView";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Avatar, BackLink, Page, PageHeader, Tag, primaryButton } from "@/components/ui";
import { jdMeta } from "@/lib/jd";
import { roundOf } from "@/lib/library";
import { formatDate, recommendationTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";

export const dynamic = "force-dynamic";

const linkClass = "inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getUser();
  const { data: role } = await supabase
    .from("roles")
    .select("id, title, jd_text, template_id, templates(name, structure, source)")
    .eq("id", id)
    .maybeSingle();
  if (!role) notFound();
  const tpl = Array.isArray(role.templates) ? role.templates[0] : role.templates;
  const parsed = TemplateStructure.safeParse(tpl?.structure);
  const skills = tpl?.source === "skills" && parsed.success ? parsed.data.sections.flatMap((s) => s.fields) : [];
  const meta = jdMeta(role.title, role.jd_text);

  const { data: evaluations } = await supabase
    .from("evaluations")
    .select("id, candidate_label, created_at, template_snapshot->>name, result->>recommendation")
    .eq("role_id", id)
    .order("created_at", { ascending: false });

  const start = (
    <Link href={`/app/new?role=${role.id}`} className={primaryButton}>
      <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> New debrief
    </Link>
  );

  return (
    <Page>
      <BackLink href="/app/roles">Roles</BackLink>
      <PageHeader
        eyebrow={meta?.department ?? "Role"}
        title={role.title}
        description={meta ? [meta.level, meta.location].filter(Boolean).join(" · ") : undefined}
        actions={start}
      />

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <FileText className="size-4 text-slate-400" aria-hidden /> Job description
            </h2>
            <Link href={`/app/new?role=${role.id}&jd=replace`} className={linkClass}>
              <Pencil className="size-3.5" aria-hidden /> {role.jd_text.trim() ? "Replace" : "Add"}
            </Link>
          </div>
          <div className="px-5 py-4">
            {role.jd_text.trim() ? <JdView text={role.jd_text} /> : <p className="text-sm text-slate-500">No job description yet.</p>}
          </div>
        </section>

        <div className="space-y-5 lg:self-start">
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <ListChecks className="size-4 text-slate-400" aria-hidden /> Skills
              </h2>
              {skills.length > 0 && role.template_id ? (
                <Link href={`/app/templates/${role.template_id}?next=/app/roles/${role.id}`} className={linkClass}>
                  <Pencil className="size-3.5" aria-hidden /> Edit
                </Link>
              ) : (
                <Link href={`/app/sheets/new?kind=skills&role=${role.id}`} className={linkClass}>
                  <Plus className="size-3.5" aria-hidden /> Add
                </Link>
              )}
            </div>
            {skills.length ? (
              <ul className="divide-y divide-slate-100">
                {skills.map((f) => (
                  <li key={f.id} className="px-5 py-2.5">
                    <span className="block text-sm font-medium text-ink">{f.label}</span>
                    {f.guidance && <span className="block text-xs text-slate-500">{f.guidance}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-sm text-slate-500">No skills yet. Add the skills the panel should rate for this role.</p>
            )}
            <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">Rated 1–5 in the Skills and rating section of every evaluation.</p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white">
            <h2 className="flex items-center gap-2 border-b border-slate-200 px-5 py-3 text-sm font-semibold text-ink">
              <Users className="size-4 text-slate-400" aria-hidden /> Candidates
              <span className="ml-auto text-xs font-normal text-slate-500">{evaluations?.length ?? 0}</span>
            </h2>
            {!evaluations?.length ? (
              <p className="px-5 py-4 text-sm text-slate-500">No debriefs yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {evaluations.map((e) => (
                  <li key={e.id}>
                    <Link href={`/app/evaluations/${e.id}`} className="flex items-center gap-3 px-5 py-2.5 transition hover:bg-slate-50">
                      <Avatar label={e.candidate_label} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{e.candidate_label}</span>
                        <span className="block truncate text-xs text-slate-500">
                          {roundOf(e.name ?? "")} · {formatDate(e.created_at)}
                        </span>
                      </span>
                      {e.recommendation && <Tag tone={recommendationTone(e.recommendation)}>{e.recommendation}</Tag>}
                      <LinkIcon className="size-4 text-blue-500" icon={<ChevronRight className="size-4 text-slate-300" aria-hidden />} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <ActionBar desktop={false}>{start}</ActionBar>
    </Page>
  );
}
