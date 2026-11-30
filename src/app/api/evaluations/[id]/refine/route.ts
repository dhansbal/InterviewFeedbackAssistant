import { NextResponse } from "next/server";
import * as z from "zod";
import { refineText } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { metered } from "@/lib/budget";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure, type EvaluationResult } from "@/lib/types";

export const maxDuration = 60;

const MAX_TURNS = 40;
const Body = z.object({
  target: z.string().min(1).max(100),
  instruction: z.string().trim().min(2).max(500),
  /** The text as the interviewer sees it now, which may be ahead of the last autosave. */
  text: z.string().max(8000).optional(),
});

// "Refine": the AI rewrites one field's comment (or the summary) from an
// instruction. The first time, the AI's original text is kept to compare or revert.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);
  const { id } = await params;

  try {
    const body = Body.safeParse(await request.json());
    if (!body.success) return fail("Tell the AI how to change this text.");
    const { target, instruction, text } = body.data;

    const { data: ev } = await supabase
      .from("evaluations")
      .select("transcript, template_snapshot, result")
      .eq("id", id)
      .maybeSingle();
    if (!ev) return fail("Evaluation not found.", 404);
    const template = TemplateStructure.safeParse(ev.template_snapshot);
    if (!template.success) return fail("This evaluation sheet can't be refined.");

    const result = ev.result as EvaluationResult;
    const history = result.refinements ?? [];
    if (history.length >= MAX_TURNS) return fail("You've reached the refine limit for this sheet. Edit the text directly instead.");

    const isSummary = target === "summary";
    const field = isSummary ? null : result.fields.find((f) => f.field_id === target);
    const tf = template.data.sections.flatMap((s) => s.fields).find((f) => f.id === target);
    const current = text ?? (isSummary ? result.summary : field?.text);
    if (!isSummary && (!field || !tf)) return fail("That field isn't on this sheet.", 404);
    if (!current?.trim()) return fail("There's no text here to refine yet.");

    const context = field?.rating != null ? `rated ${field.rating} of ${template.data.scale.max}` : field?.choice ? `answer: ${field.choice}` : "";
    const out = await metered(supabase, () => refineText({
      transcript: ev.transcript,
      recommendation: result.recommendation,
      label: isSummary ? "Overall summary" : tf!.label,
      context,
      text: current,
      instruction,
      earlier: history.filter((h) => h.target === target).map((h) => h.instruction),
    }));

    const original = { summary: result.original?.summary, texts: { ...(result.original?.texts ?? {}) } };
    if (isSummary) original.summary ??= result.summary;
    else if (!(target in original.texts)) original.texts[target] = current;

    const next: EvaluationResult = {
      ...result,
      summary: isSummary ? out.text : result.summary,
      fields: isSummary ? result.fields : result.fields.map((f) => (f.field_id === target ? { ...f, text: out.text, edited: true } : f)),
      original,
      refinements: [...history, { target, instruction, reply: out.reply, at: new Date().toISOString() }],
    };

    const { error } = await supabase.from("evaluations").update({ result: next, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) throw error;
    return NextResponse.json({ text: out.text, reply: out.reply, original: next.original, refinements: next.refinements });
  } catch (error) {
    return handleError(error);
  }
}
