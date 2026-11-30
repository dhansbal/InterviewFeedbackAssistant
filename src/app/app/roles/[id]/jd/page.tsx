import { notFound } from "next/navigation";
import { BackLink, Page, PageHeader } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { JdEditor } from "./JdEditor";

export const dynamic = "force-dynamic";

export default async function ReplaceJdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getUser();
  const { data: role } = await supabase.from("roles").select("id, title, jd_text").eq("id", id).maybeSingle();
  if (!role) notFound();
  const has = Boolean(role.jd_text.trim());
  return (
    <Page width="medium">
      <BackLink href={`/app/roles/${role.id}`}>{role.title}</BackLink>
      <PageHeader title={has ? "Edit job description" : "Add job description"} description={role.title} />
      <JdEditor roleId={role.id} initialText={role.jd_text} />
    </Page>
  );
}
