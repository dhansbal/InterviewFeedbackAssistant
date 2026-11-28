import { ArrowRight, Briefcase, FileText, Mic, Plus, Users } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Card, Page, PageHeader, primaryButton } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function NewRoleButton() {
  return (
    <Link href="/app/roles/new" className={primaryButton}>
      <LinkIcon icon={<Plus className="size-4" aria-hidden />} /> New role
    </Link>
  );
}

export default async function RolesPage() {
  const { supabase } = await getUser();
  const { data: roles } = await supabase
    .from("roles")
    .select("id, title, created_at, templates(name), evaluations(count)")
    .order("created_at", { ascending: false });

  return (
    <Page>
      <PageHeader
        title="Your roles"
        description="Pick a role to record feedback for your next candidate."
        actions={roles?.length ? <NewRoleButton /> : undefined}
      />

      {!roles?.length ? (
        <Card className="animate-rise mx-auto mt-10 max-w-xl text-center md:p-10">
          <span className="brand-gradient mx-auto flex size-14 items-center justify-center rounded-2xl text-white shadow-lg shadow-indigo-600/30">
            <Mic className="size-7" aria-hidden />
          </span>
          <h2 className="mt-5 text-xl font-semibold text-ink">Set up your first role</h2>
          <p className="mx-auto mt-2 max-w-sm text-slate-600">
            Add the job description and your evaluation sheet once. After that, every candidate takes a 2-minute voice note.
          </p>
          <div className="mt-6 hidden justify-center md:flex">
            <NewRoleButton />
          </div>
        </Card>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => {
            const tpl = Array.isArray(r.templates) ? r.templates[0] : r.templates;
            const count = (r.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0;
            return (
              <li key={r.id} className="animate-rise">
                <Link
                  href={`/app/roles/${r.id}`}
                  className="group flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Briefcase className="size-5" aria-hidden />
                    </span>
                    <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500">
                      <LinkIcon className="size-5 text-indigo-500" icon={<ArrowRight className="size-5" aria-hidden />} />
                    </span>
                  </div>
                  <p className="mt-4 text-lg font-semibold text-ink">{r.title}</p>
                  <div className="mt-auto space-y-1.5 pt-4 text-sm text-slate-500">
                    <p className="flex items-center gap-2">
                      <FileText className="size-4" aria-hidden /> {tpl?.name ?? "No sheet yet"}
                    </p>
                    <p className="flex items-center gap-2">
                      <Users className="size-4" aria-hidden /> {count} {count === 1 ? "candidate" : "candidates"} scored
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <ActionBar desktop={false}>
        <NewRoleButton />
      </ActionBar>
    </Page>
  );
}
