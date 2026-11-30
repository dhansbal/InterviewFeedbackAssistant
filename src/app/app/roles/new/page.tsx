import { BackLink, Page, PageHeader } from "@/components/ui";
import { AddRoleForm } from "./AddRoleForm";

export default function AddRolePage() {
  return (
    <Page width="medium">
      <BackLink href="/app/roles">Roles</BackLink>
      <PageHeader title="Add a role" description="A role holds its job description and the skills to rate. We suggest the skills from the JD; you can edit them after." />
      <AddRoleForm />
    </Page>
  );
}
