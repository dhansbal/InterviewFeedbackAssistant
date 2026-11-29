import { ChevronRight, Mic } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Avatar, Page, PageHeader, Tag, primaryButton } from "@/components/ui";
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

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-ink">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}

const DAY = 24 * 60 * 60 * 1000;

export default async function EvaluationsPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);

  const [{ data: evaluations }, { data: roles }] = await Promise.all([
    supabase
      .from("evaluations")
      .select("id, candidate_label, created_at, result->>recommendation, roles(title)")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("roles").select("id, title, evaluations(count)").order("title", { ascending: true }),
  ]);

  const list = evaluations ?? [];
  const now = Date.now();
  const thisWeek = list.filter((e) => now - new Date(e.created_at).getTime() < 7 * DAY).length;
  const advance = list.filter((e) => e.recommendation && recommendationTone(e.recommendation) === "green").length;
  const activeRoles = (roles ?? [])
    .map((r) => ({ id: r.id as string, title: r.title as string, count: (r.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0 }))
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));

  return (
    <Page width="wide">
      <PageHeader title="Recent evaluations" description="Every evaluation sheet you've filled, newest first." />

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Evaluations" value={list.length} hint="All time" />
        <Stat label="This week" value={thisWeek} hint="Last 7 days" />
        <Stat label="Recommended to advance" value={advance} hint={list.length ? `${Math.round((advance / list.length) * 100)}% of evaluations` : "—"} />
        <Stat label="Roles with candidates" value={activeRoles.filter((r) => r.count > 0).length} hint={`of ${activeRoles.length} roles`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        {!list.length ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
            <p className="font-semibold text-ink">No evaluations yet</p>
            <p className="mt-1 text-sm text-slate-500">Right after your next interview, start a debrief. It takes about two minutes.</p>
          </div>
        ) : (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_140px_110px_20px] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 md:grid">
              <span>Candidate</span>
              <span>Role</span>
              <span>Recommendation</span>
              <span>Date</span>
              <span />
            </div>
            <ul className="divide-y divide-slate-100">
              {list.map((e) => {
                const role = Array.isArray(e.roles) ? e.roles[0] : e.roles;
                return (
                  <li key={e.id}>
                    <Link
                      href={`/app/evaluations/${e.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_140px_110px_20px] md:gap-4 md:px-5"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar label={e.candidate_label} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink">{e.candidate_label}</span>
                          <span className="block truncate text-xs text-slate-500 md:hidden">
                            {role?.title} · {formatDate(e.created_at)}
                          </span>
                        </span>
                      </span>
                      <span className="hidden truncate text-sm text-slate-600 md:block">{role?.title}</span>
                      <span className="shrink-0">
                        {e.recommendation ? <Tag tone={recommendationTone(e.recommendation)}>{e.recommendation}</Tag> : <span className="text-sm text-slate-400">—</span>}
                      </span>
                      <span className="hidden text-sm tabular-nums text-slate-500 md:block">{formatDate(e.created_at)}</span>
                      <LinkIcon className="size-4 text-blue-500" icon={<ChevronRight className="size-4 text-slate-300" aria-hidden />} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <aside className="hidden self-start rounded-xl lg:block border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">Candidates by role</h2>
            <p className="text-xs text-slate-500">Start a debrief for a role in one tap</p>
          </div>
          <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto">
            {activeRoles.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                <Link href={`/app/roles/${r.id}`} className="min-w-0 flex-1 truncate text-sm text-slate-700 hover:text-accent">
                  {r.title}
                </Link>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium tabular-nums text-slate-600">{r.count}</span>
                <Link href={`/app/new?role=${r.id}`} className="text-xs font-medium text-accent hover:underline">
                  Debrief
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <ActionBar desktop={false}>
        <NewDebriefButton />
      </ActionBar>
    </Page>
  );
}
