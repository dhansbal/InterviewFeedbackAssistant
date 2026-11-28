import { BackLink, Page, PageHeader, Stepper } from "@/components/ui";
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
      <BackLink href="/app">Your roles</BackLink>
      <Stepper step={1} />
      <PageHeader title="Set up a role" description="Do this once per role. Every candidate after that is just a voice note." />
      <NewRoleForm templates={templates ?? []} />
    </Page>
  );
}
