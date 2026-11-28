import { notFound } from "next/navigation";
import { BackLink, Page } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";
import { TemplateEditor } from "./TemplateEditor";

export const dynamic = "force-dynamic";

export default async function ConfirmTemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ role?: string }>;
}) {
  const { id } = await params;
  const { role } = await searchParams;
  const { supabase } = await getUser();
  const { data: tpl } = await supabase
    .from("templates")
    .select("id, name, structure, source")
    .eq("id", id)
    .maybeSingle();
  if (!tpl) notFound();
  const structure = TemplateStructure.parse(tpl.structure);

  return (
    <Page>
      <BackLink href="/app">← My roles</BackLink>
      <h1 className="mt-3 text-2xl font-bold">Check your sheet</h1>
      <p className="mt-1 text-sm text-slate-600">
        {tpl.source === "upload"
          ? "Here's what we read from your file. Fix anything we got wrong; it's saved for next time."
          : "We suggested these criteria from the job description. Edit them to match how you hire."}
      </p>
      <TemplateEditor id={tpl.id} initialName={tpl.name} initial={structure} roleId={role ?? null} />
    </Page>
  );
}
