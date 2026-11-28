import Link from "next/link";
import { BottomBar, Card, Page, primaryButton } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function RolesPage() {
  const { supabase } = await getUser();
  const { data: roles } = await supabase
    .from("roles")
    .select("id, title, created_at, templates(name), evaluations(count)")
    .order("created_at", { ascending: false });

  return (
    <Page>
      <h1 className="text-2xl font-bold">My roles</h1>

      {!roles?.length ? (
        <Card className="mt-6 text-center">
          <p className="font-medium">No roles yet</p>
          <p className="mt-1 text-sm text-slate-600">
            Set up a role once with its job description and your evaluation sheet. Then record a short note after
            each interview.
          </p>
        </Card>
      ) : (
        <ul className="mt-6 space-y-3">
          {roles.map((r) => {
            const tpl = Array.isArray(r.templates) ? r.templates[0] : r.templates;
            const count = (r.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0;
            return (
              <li key={r.id}>
                <Link href={`/app/roles/${r.id}`}>
                  <Card className="transition hover:border-slate-300">
                    <p className="font-semibold">{r.title}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {tpl?.name ?? "No sheet"} · {count} {count === 1 ? "candidate" : "candidates"}
                    </p>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <BottomBar>
        <Link href="/app/roles/new" className={primaryButton}>
          New role
        </Link>
      </BottomBar>
    </Page>
  );
}
