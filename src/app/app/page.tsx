import { ArrowRight, Briefcase, ChevronRight, FileText, Mic } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Avatar, Card, Page, SectionLabel, Tag, primaryButton } from "@/components/ui";
import { ensureLibrary } from "@/lib/library-seed";
import { formatDate, recommendationTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function NewDebriefButton() {
  return (
    <Link href="/app/new" className={primaryButton}>
      <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> New debrief
    </Link>
  );
}

export default async function HomePage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);

  const [{ data: evaluations }, { data: roles }, { data: sheets }] = await Promise.all([
    supabase
      .from("evaluations")
      .select("id, candidate_label, created_at, result->>recommendation, roles(title)")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase.from("roles").select("id, title, templates(name), evaluations(count)").order("created_at", { ascending: true }),
    supabase.from("templates").select("id, name, source").eq("confirmed", true).order("created_at", { ascending: true }),
  ]);

  return (
    <Page>
      <section className="brand-gradient relative overflow-hidden rounded-2xl p-5 text-white shadow-lg shadow-indigo-600/20 md:flex md:items-center md:justify-between md:gap-6 md:p-7">
        <div className="absolute -right-16 -top-16 size-56 rounded-full bg-white/10 blur-2xl" aria-hidden />
        <div className="relative">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Just finished an interview?</h1>
          <p className="mt-1 text-indigo-100">Pick the role, talk for two minutes, and get the sheet filled.</p>
        </div>
        <Link
          href="/app/new"
          className="relative mt-4 hidden shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-indigo-700 shadow transition hover:bg-indigo-50 active:scale-[0.98] md:mt-0 md:inline-flex"
        >
          <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> New debrief
        </Link>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
        <section>
          <SectionLabel>Recent evaluations</SectionLabel>
          <Card className="mt-2 !p-0">
            {!evaluations?.length ? (
              <p className="p-5 text-sm text-slate-500">Your filled sheets will appear here.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {evaluations.map((e) => {
                  const role = Array.isArray(e.roles) ? e.roles[0] : e.roles;
                  return (
                    <li key={e.id}>
                      <Link href={`/app/evaluations/${e.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 md:px-5">
                        <Avatar label={e.candidate_label} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-ink">{e.candidate_label}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {role?.title} · {formatDate(e.created_at)}
                          </span>
                        </span>
                        {e.recommendation && <Tag tone={recommendationTone(e.recommendation)}>{e.recommendation}</Tag>}
                        <LinkIcon className="size-4 text-indigo-500" icon={<ChevronRight className="size-4 text-slate-300" aria-hidden />} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>

        <div className="space-y-5">
          <section>
            <SectionLabel>Roles</SectionLabel>
            <Card className="mt-2 !p-0">
              <ul className="divide-y divide-slate-100">
                {(roles ?? []).map((r) => {
                  const tpl = Array.isArray(r.templates) ? r.templates[0] : r.templates;
                  const count = (r.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0;
                  return (
                    <li key={r.id}>
                      <Link href={`/app/roles/${r.id}`} className="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          <Briefcase className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink">{r.title}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {tpl?.name ?? "No sheet yet"} · {count} {count === 1 ? "candidate" : "candidates"}
                          </span>
                        </span>
                        <LinkIcon className="size-4 text-indigo-500" icon={<ArrowRight className="size-4 text-slate-300 group-hover:text-indigo-500" aria-hidden />} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </section>

          <section>
            <SectionLabel>Evaluation sheets</SectionLabel>
            <Card className="mt-2 !p-0">
              <ul className="divide-y divide-slate-100">
                {(sheets ?? []).map((s) => (
                  <li key={s.id}>
                    <Link href={`/app/templates/${s.id}`} className="group flex items-center gap-3 px-4 py-2.5 transition hover:bg-slate-50">
                      <FileText className="size-4 shrink-0 text-slate-400" aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{s.name}</span>
                      <span className="text-xs text-slate-400 group-hover:text-indigo-600">Edit</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        </div>
      </div>

      <ActionBar desktop={false}>
        <NewDebriefButton />
      </ActionBar>
    </Page>
  );
}
