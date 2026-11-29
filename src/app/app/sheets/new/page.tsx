import { BackLink, Page, PageHeader } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { AddSheetForm } from "./AddSheetForm";

export default async function AddSheetPage({ searchParams }: { searchParams: Promise<{ kind?: string; role?: string }> }) {
  const { kind, role: roleId } = await searchParams;
  const skills = kind === "skills";
  let role: { id: string; title: string; hasJd: boolean } | null = null;
  if (skills && roleId) {
    const { supabase } = await getUser();
    const { data } = await supabase.from("roles").select("id, title, jd_text").eq("id", roleId).maybeSingle();
    if (data) role = { id: data.id, title: data.title, hasJd: Boolean(data.jd_text.trim()) };
  }
  return (
    <Page width="medium">
      {role ? <BackLink href={`/app/roles/${role.id}`}>{role.title}</BackLink> : <BackLink href="/app/sheets">Evaluation sheets</BackLink>}
      <PageHeader
        title={skills ? (role ? `Skills for ${role.title}` : "Add skills") : "Upload an evaluation template"}
        description={
          skills
            ? "List the skills to rate, one per line. They're rated 1–5 in the Skills and rating section of every evaluation for this role."
            : "Upload your company's form as a PDF or screenshot, or paste its text. You'll check what we read before it's saved."
        }
      />
      <AddSheetForm kind={skills ? "skills" : "template"} role={role} />
    </Page>
  );
}
