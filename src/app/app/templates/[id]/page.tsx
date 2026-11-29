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
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const { id } = await params;
  const { role, next: rawNext } = await searchParams;
  // Only return to pages inside the app.
  const next = rawNext && rawNext.startsWith("/app/") && !rawNext.startsWith("//") ? rawNext : null;
  const { supabase } = await getUser();
  const { data: tpl } = await supabase.from("templates").select("id, name, structure, source, confirmed").eq("id", id).maybeSingle();
  if (!tpl) notFound();
  const structure = TemplateStructure.parse(tpl.structure);

  return (
    <Page>
      <BackLink href={next ?? (role ? `/app/roles/${role}` : "/app/sheets")}>{next === "/app/sheets" ? "Evaluation sheets" : next ? "Back to your debrief" : role ? "Back to role" : "Evaluation sheets"}</BackLink>
      {!tpl.confirmed && <Stepper step={2} />}
      <PageHeader
        title={tpl.confirmed ? "Edit evaluation sheet" : "Check your evaluation sheet"}
        description={
          tpl.source === "upload"
            ? "Here's what we read from your file. Fix anything we got wrong; it's saved for next time."
            : tpl.source === "library"
              ? "A ready-made evaluation sheet. Edit the criteria to match how you hire."
              : "We suggested these criteria from the job description. Edit them to match how you hire."
        }
      />
      <TemplateEditor id={tpl.id} initialName={tpl.name} initial={structure} roleId={role ?? null} next={next} />
    </Page>
  );
}
