import { BackLink, Page, PageHeader } from "@/components/ui";
import { AddSheetForm } from "./AddSheetForm";

export default async function AddSheetPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const skills = (await searchParams).kind === "skills";
  return (
    <Page width="medium">
      <BackLink href="/app/sheets">Evaluation sheets</BackLink>
      <PageHeader
        title={skills ? "Add skills" : "Upload an evaluation template"}
        description={
          skills
            ? "List the skills to rate for a role, one per line. They're rated in the template's Skills and rating section."
            : "Upload your company's form as a PDF or screenshot, or paste its text. You'll check what we read before it's saved."
        }
      />
      <AddSheetForm kind={skills ? "skills" : "template"} />
    </Page>
  );
}
