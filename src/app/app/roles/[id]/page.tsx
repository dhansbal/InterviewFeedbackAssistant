import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink, Page } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { Recorder } from "./Recorder";

export const dynamic = "force-dynamic";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getUser();
  const { data: role } = await supabase
    .from("roles")
    .select("id, title, template_id, templates(name, confirmed)")
    .eq("id", id)
    .maybeSingle();
  if (!role) notFound();
  const tpl = Array.isArray(role.templates) ? role.templates[0] : role.templates;

  const { data: evaluations } = await supabase
    .from("evaluations")
    .select("id, candidate_label, created_at, result->>recommendation")
    .eq("role_id", id)
    .order("created_at", { ascending: false });

  return (
    <Page>
      <BackLink href="/app">← My roles</BackLink>
      <h1 className="mt-3 text-2xl font-bold">{role.title}</h1>
      <p className="mt-1 text-sm text-slate-500">
        Sheet: {tpl?.name ?? "none"}
        {role.template_id && (
          <>
            {" · "}
            <Link href={`/app/templates/${role.template_id}?role=${role.id}`} className="underline">
              {tpl?.confirmed ? "Edit" : "Check it first"}
            </Link>
          </>
        )}
      </p>

      <Recorder roleId={role.id} />

      {evaluations && evaluations.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Candidates you scored</h2>
          <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {evaluations.map((e) => (
              <li key={e.id}>
                <Link href={`/app/evaluations/${e.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
                  <span className="font-medium">{e.candidate_label}</span>
                  <span className="text-sm text-slate-500">
                    {e.recommendation} · {new Date(e.created_at).toLocaleDateString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
