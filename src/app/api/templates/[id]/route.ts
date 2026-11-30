import { NextResponse } from "next/server";
import { fail, handleError } from "@/lib/http";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure } from "@/lib/types";

// Saves the template after the user has checked and corrected it.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);
  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = TemplateStructure.safeParse(body.structure);
    if (!parsed.success) return fail("The template has missing or invalid fields.");
    const structure = parsed.data;

    const fieldCount = structure.sections.reduce((n, s) => n + s.fields.length, 0);
    if (fieldCount === 0) return fail("Keep at least one field on the sheet.");
    if (structure.scale.min >= structure.scale.max) return fail("The rating scale needs a lower minimum than maximum.");
    const ids = structure.sections.flatMap((s) => s.fields.map((f) => f.id));
    if (new Set(ids).size !== ids.length) return fail("Two fields share the same id.");
    if (structure.sections.some((s) => s.fields.some((f) => !f.label.trim()))) {
      return fail("Every field needs a label.");
    }

    const name = String(body.name ?? structure.name).trim().slice(0, 80) || "Evaluation sheet";
    const { data, error } = await supabase
      .from("templates")
      .update({ name, structure: { ...structure, name }, confirmed: true })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return fail("Template not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

// Deletes a custom evaluation template. Pre-defined templates and role skill
// sets can't be deleted here. Evaluations keep their own copy of the sheet.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);
  const { id } = await params;

  try {
    const { data: tpl, error: readError } = await supabase.from("templates").select("id, source").eq("id", id).maybeSingle();
    if (readError) throw readError;
    if (!tpl) return fail("Template not found.", 404);
    if (tpl.source === "library" || tpl.source === "skills") return fail("Pre-defined templates can't be deleted.", 403);

    const { error } = await supabase.from("templates").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
