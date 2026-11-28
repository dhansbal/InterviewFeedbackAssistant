import { BackLink, Page } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";
import { NewRoleForm } from "./NewRoleForm";

export const dynamic = "force-dynamic";

export default async function NewRolePage() {
  const { supabase } = await getUser();
  const { data: templates } = await supabase
    .from("templates")
    .select("id, name")
    .eq("confirmed", true)
    .order("created_at", { ascending: false });

  return (
    <Page>
      <BackLink href="/app">← My roles</BackLink>
      <h1 className="mt-3 text-2xl font-bold">New role</h1>
      <NewRoleForm templates={templates ?? []} />
    </Page>
  );
}
