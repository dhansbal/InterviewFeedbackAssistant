import { BackLink, Page, PageHeader } from "@/components/ui";
import { AddSheetForm } from "./AddSheetForm";

export default function AddSheetPage() {
  return (
    <Page width="medium">
      <BackLink href="/app/sheets">Evaluation sheets</BackLink>
      <PageHeader title="Add an evaluation sheet" description="Upload your company's form as a PDF or screenshot, or paste its text. You'll check what we read before it's saved." />
      <AddSheetForm />
    </Page>
  );
}
