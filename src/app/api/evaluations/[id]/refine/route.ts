import { NextResponse } from "next/server";
import * as z from "zod";
import { refineFeedback } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { getUser } from "@/lib/supabase/server";
import { TemplateStructure, type EvaluationResult } from "@/lib/types";

export const maxDuration = 60;

const MAX_TURNS = 20;
const Body = z.object({ instruction: z.string().trim().min(2).max(500) });

// "Refine feedback": the AI rewrites the sheet's written feedback from one
// instruction. The first time, the AI's original text is kept for compare/revert.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);
  const { id } = await params;

  try {
    const body = Body.safeParse(await request.json());
    if (!body.success) return fail("Tell the AI how to change the feedback.");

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
    if (history.length >= MAX_TURNS) return fail("You've reached the limit for this sheet. Edit the text directly instead.");

    const out = await refineFeedback(template.data, ev.transcript, result, body.data.instruction, history);

    const original = result.original ?? {
      summary: result.summary,
      texts: Object.fromEntries(result.fields.map((f) => [f.field_id, f.text])),
    };
    const next: EvaluationResult = {
      ...result,
      summary: out.summary,
      fields: result.fields.map((f) =>
        f.field_id in out.texts && out.texts[f.field_id] !== f.text ? { ...f, text: out.texts[f.field_id], edited: true } : f,
      ),
      original,
      refinements: [...history, { instruction: body.data.instruction, reply: out.reply, at: new Date().toISOString() }],
    };

    const { error } = await supabase
      .from("evaluations")
      .update({ result: next, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    return NextResponse.json({ result: next });
  } catch (error) {
    return handleError(error);
  }
}
