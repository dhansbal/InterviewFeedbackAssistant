import { notFound } from "next/navigation";
import { BackLink, Page } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure, type EvaluationResult } from "@/lib/types";
import { SheetEditor } from "./SheetEditor";

export const dynamic = "force-dynamic";

export default async function EvaluationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getUser();
  const { data: ev } = await supabase
    .from("evaluations")
    .select("id, candidate_label, transcript, template_snapshot, result, share_token, created_at, roles(id, title)")
    .eq("id", id)
    .maybeSingle();
  if (!ev) notFound();
  const role = Array.isArray(ev.roles) ? ev.roles[0] : ev.roles;

  return (
    <Page>
      <BackLink href={role ? `/app/roles/${role.id}` : "/app"}>{role?.title ?? "Back"}</BackLink>
      <SheetEditor
        id={ev.id}
        candidate={ev.candidate_label}
        roleTitle={role?.title ?? ""}
        date={ev.created_at}
        template={TemplateStructure.parse(ev.template_snapshot)}
        initial={ev.result as EvaluationResult}
        transcript={ev.transcript}
        initialShareToken={ev.share_token}
        roleId={role?.id ?? null}
      />
    </Page>
  );
}
