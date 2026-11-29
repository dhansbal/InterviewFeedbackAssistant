import { BackLink, Page } from "@/components/ui";
import { ensureLibrary } from "@/lib/library-seed";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";
import { NewDebrief, type RoleOption, type SheetOption } from "./NewDebrief";

export const dynamic = "force-dynamic";

export default async function NewDebriefPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; template?: string; skills?: string; at?: string; add?: string }>;
}) {
  const { role, template, skills, at, add } = await searchParams;
  const { supabase } = await getUser();
  await ensureLibrary(supabase);

  const [{ data: roles }, { data: templates }] = await Promise.all([
    supabase.from("roles").select("id, title, jd_text, template_id").order("created_at", { ascending: true }),
    supabase.from("templates").select("id, name, structure, source").eq("confirmed", true).order("created_at", { ascending: true }),
  ]);

  const sheets: SheetOption[] = (templates ?? []).flatMap((t) => {
    const parsed = TemplateStructure.safeParse(t.structure);
    return parsed.success ? [{ id: t.id, name: t.name, structure: parsed.data, kind: t.source === "skills" ? ("skills" as const) : ("template" as const) }] : [];
  });

  return (
    <Page width="wide">
      <BackLink href="/app">Evaluations</BackLink>
      <NewDebrief
        initialRoles={(roles ?? []) as RoleOption[]}
        initialSheets={sheets}
        startRole={role ?? null}
        startSheet={template ?? null}
        startSkills={skills ?? null}
        startAtSheet={at === "sheet"}
        addRole={add === "role"}
      />
    </Page>
  );
}
