import { notFound } from "next/navigation";
import { BackLink, Page, PageHeader, Stepper } from "@/components/ui";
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
  const { data: tpl } = await supabase.from("templates").select("id, name, structure, source, confirmed").eq("id", id).maybeSingle();
  if (!tpl) notFound();
  const structure = TemplateStructure.parse(tpl.structure);

  return (
    <Page>
      <BackLink href={role ? `/app/roles/${role}` : "/app"}>{role ? "Back to role" : "Your roles"}</BackLink>
      {!tpl.confirmed && <Stepper step={2} />}
      <PageHeader
        title={tpl.confirmed ? "Edit your sheet" : "Check your sheet"}
        description={
          tpl.source === "upload"
            ? "Here's what we read from your file. Fix anything we got wrong; it's saved for next time."
            : "We suggested these criteria from the job description. Edit them to match how you hire."
        }
      />
      <TemplateEditor id={tpl.id} initialName={tpl.name} initial={structure} roleId={role ?? null} />
    </Page>
  );
}
