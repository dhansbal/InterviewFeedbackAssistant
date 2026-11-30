import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import OpenAI, { toFile } from "openai";
import * as z from "zod";
import { SCALE, SKILLS_SECTION } from "./library";
import {
  FilledSheet,
  TemplateStructure,
  type CheckedField,
  type EvaluationResult,
  type Refinement,
  type UploadedInput,
} from "./types";

const MODEL = "claude-opus-5-5";
let anthropicClient: Anthropic | null = null;
const anthropic = () => (anthropicClient ??= new Anthropic());

export class AiError extends Error {}

/** Turns an uploaded file or pasted text into a content block Claude can read. */
function toBlock(input: UploadedInput): BetaContentBlockParam {
  if (input.kind === "text") return { type: "text", text: input.text };
  if (input.mediaType === "application/pdf") {
    return {
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: input.base64 },
    };
  }
  if (input.mediaType.startsWith("text/")) {
    return { type: "text", text: Buffer.from(input.base64, "base64").toString("utf8") };
  }
  return {
    type: "image",
    source: {
      type: "base64",
      media_type: input.mediaType as "image/png" | "image/jpeg" | "image/webp" | "image/gif",
      data: input.base64,
    },
  };
}

/** One structured call to Claude, with the server-side refusal fallback enabled. */
async function ask<T extends z.ZodType>(opts: {
  system: string;
  content: BetaContentBlockParam[];
  schema: T;
  effort: "low" | "medium" | "high";
}): Promise<z.infer<T>> {
  let response;
  try {
    response = await anthropic().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
      messages: [{ role: "user", content: opts.content }],
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      throw new AiError("The AI service is busy. Try again in a minute.");
    }
    if (error instanceof Anthropic.AuthenticationError) {
      throw new AiError("The AI service key is missing or invalid.");
    }
    if (error instanceof Anthropic.BadRequestError) {
      throw new AiError("The AI service could not read that input. Try a clearer file or paste the text.");
    }
    if (error instanceof Anthropic.APIError) {
      throw new AiError("The AI service had a problem. Try again.");
    }
    throw error;
  }
  if (response.stop_reason === "refusal") {
    throw new AiError("The AI declined this request. Try rewording your notes.");
  }
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new AiError("The AI response was incomplete. Try again.");
  }
  return response.parsed_output as z.infer<T>;
}

const JdText = z.object({ text: z.string() });

/** Plain text of a job description that arrived as a PDF or image. */
export async function readJobDescription(input: UploadedInput): Promise<string> {
  if (input.kind === "text") return input.text;
  const out = await ask({
    system:
      "You transcribe job descriptions. Return the full text of the job description in the document, in reading order, without commentary.",
    content: [toBlock(input), { type: "text", text: "Transcribe this job description." }],
    schema: JdText,
    effort: "low",
  });
  return out.text;
}

/** Reads an evaluation sheet (PDF, screenshot or pasted text) into a structured template. */
export async function readTemplate(input: UploadedInput): Promise<TemplateStructure> {
  return ask({
    system: [
      "You turn an interview evaluation sheet into structured data.",
      "Keep the sheet's own section names, field labels, and wording. Do not invent fields that are not on the sheet.",
      "Field types: 'rating' for anything scored on a scale; 'text' for free-text boxes (comments, strengths, concerns);",
      "'yes_no' for tick boxes or yes/no questions; 'recommendation' for the final decision, with options ['Recommended', 'Rejected'].",
      "If the sheet shows a rating scale, use it; otherwise use 1 to 5.",
      "Field ids are short snake_case versions of the label, unique within the sheet.",
      "If the input is not an evaluation sheet, return one section titled 'Not an evaluation sheet' with no fields.",
    ].join(" "),
    content: [toBlock(input), { type: "text", text: "Read this evaluation sheet." }],
    schema: TemplateStructure,
    effort: "low",
  });
}

/** Suggests the skills to rate for a role, from its job description. */
export async function skillsFromJobDescription(roleTitle: string, jdText: string): Promise<TemplateStructure> {
  const out = await ask({
    system: [
      "You pick the skills an interview panel should rate for a role.",
      "From the job description, choose 4 to 6 skills a panel interviewer can assess in one interview:",
      "technologies, tools or role-specific abilities, not generic traits like communication or attitude.",
      `Return one section titled '${SKILLS_SECTION}' with one rating field per skill, each with one line of guidance on what good looks like.`,
      "Name the sheet after the role.",
    ].join(" "),
    content: [{ type: "text", text: `Role: ${roleTitle}\n\nJob description:\n${jdText || "(none given)"}` }],
    schema: TemplateStructure,
    effort: "low",
  });
  const fields = out.sections.flatMap((s) => s.fields).map((f) => ({ ...f, type: "rating" as const, options: [] }));
  return { name: `${roleTitle} skills`, scale: SCALE, sections: [{ title: SKILLS_SECTION, fields }] };
}

/** Fills the template from the interviewer's notes, then checks every quote. */
export async function fillSheet(
  template: TemplateStructure,
  jdText: string,
  transcript: string,
): Promise<EvaluationResult> {
  const filled = await ask({
    system: [
      "You fill in an interview evaluation sheet from an interviewer's spoken notes, recorded right after the interview.",
      "Return exactly one entry per field in the template, using its field_id.",
      "Base every answer only on the notes. Never use outside knowledge about the candidate.",
      "For each answer, give 1 to 3 evidence quotes copied word for word from the notes (a few words to one sentence each).",
      "If the notes say nothing about a field, set assessed to false, leave the answer null and evidence empty. Do not guess.",
      "Ratings must be whole numbers on the template's scale. Use the template's own options for recommendation fields.",
      "The overall recommendation is exactly 'Recommended' or 'Rejected', following what the interviewer said.",
      "Text answers are short and written as the interviewer would write them.",
      "The summary covers strengths, concerns, and what the next interviewer should probe.",
    ].join(" "),
    content: [
      {
        type: "text",
        text: [
          `<template>\n${JSON.stringify(template)}\n</template>`,
          `<job_description>\n${jdText || "(none given)"}\n</job_description>`,
          `<interviewer_notes>\n${transcript}\n</interviewer_notes>`,
          "Fill in the evaluation sheet.",
        ].join("\n\n"),
      },
    ],
    schema: FilledSheet,
    effort: "medium",
  });
  return checkEvidence(template, filled, transcript);
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”"]/g, "")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Keeps only quotes that really appear in the notes. A field whose quotes were all
 * dropped is marked "needs your check" so the interviewer reviews it.
 */
export function checkEvidence(
  template: TemplateStructure,
  filled: FilledSheet,
  transcript: string,
): EvaluationResult {
  const source = normalize(transcript);
  const byId = new Map(filled.fields.map((f) => [f.field_id, f]));
  const fields: CheckedField[] = template.sections
    .flatMap((s) => s.fields)
    .map((tf) => {
      const f = byId.get(tf.id);
      if (!f) {
        return {
          field_id: tf.id,
          assessed: false,
          rating: null,
          choice: null,
          text: null,
          evidence: [],
          needs_check: false,
          edited: false,
        };
      }
      const kept = f.evidence.filter((q) => {
        const n = normalize(q);
        return n.length > 0 && source.includes(n);
      });
      const inRange =
        tf.type !== "rating" ||
        f.rating === null ||
        (f.rating >= template.scale.min && f.rating <= template.scale.max);
      const needs_check = f.assessed && (kept.length === 0 || !inRange);
      return {
        ...f,
        rating: inRange ? f.rating : null,
        evidence: kept,
        needs_check,
        edited: false,
      };
    });
  return { fields, summary: filled.summary, recommendation: filled.recommendation };
}

const RefinedText = z.object({
  summary: z.string().describe("the rewritten summary"),
  fields: z
    .array(z.object({ field_id: z.string(), text: z.string().nullable() }))
    .describe("every field that had text, with its rewritten text; null only if the instruction asks to remove it"),
  reply: z.string().describe("one short sentence telling the interviewer what you changed"),
});

/**
 * Rewrites the sheet's written feedback (the summary and each field's text) to
 * follow the interviewer's instruction. Ratings, choices and the recommendation
 * are never changed, and nothing may be added that is not in the notes.
 */
export async function refineFeedback(
  template: TemplateStructure,
  transcript: string,
  result: EvaluationResult,
  instruction: string,
  history: Refinement[],
): Promise<{ summary: string; texts: Record<string, string | null>; reply: string }> {
  const labels = new Map(template.sections.flatMap((s) => s.fields).map((f) => [f.id, f]));
  const current = result.fields
    .filter((f) => f.text)
    .map((f) => ({ field_id: f.field_id, label: labels.get(f.field_id)?.label ?? f.field_id, type: labels.get(f.field_id)?.type, rating: f.rating, choice: f.choice, text: f.text }));
  const out = await ask({
    system: [
      "You help an interviewer refine the written feedback on an interview evaluation sheet.",
      "Rewrite the summary and the field texts to follow the interviewer's instruction.",
      "Use only facts from the interviewer's notes. Never invent examples, numbers or opinions that are not in the notes.",
      "If the instruction asks for detail the notes do not contain, keep what the notes support and say so in your reply.",
      "Do not change ratings, choices or the overall recommendation, and keep the text consistent with them.",
      "Keep the interviewer's voice. Return every field you were given, with its field_id, even if its text is unchanged.",
    ].join(" "),
    content: [
      {
        type: "text",
        text: [
          `<interviewer_notes>\n${transcript}\n</interviewer_notes>`,
          `<overall_recommendation>${result.recommendation}</overall_recommendation>`,
          `<current_summary>\n${result.summary}\n</current_summary>`,
          `<current_fields>\n${JSON.stringify(current)}\n</current_fields>`,
          history.length ? `<earlier_instructions>\n${history.map((h) => `- ${h.instruction}`).join("\n")}\n</earlier_instructions>` : "",
          `<instruction>\n${instruction}\n</instruction>`,
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ],
    schema: RefinedText,
    effort: "low",
  });
  const allowed = new Set(current.map((f) => f.field_id));
  const texts: Record<string, string | null> = {};
  for (const f of out.fields) if (allowed.has(f.field_id)) texts[f.field_id] = f.text?.trim() || null;
  return { summary: out.summary.trim() || result.summary, texts, reply: out.reply.trim() };
}

let openaiClient: OpenAI | null = null;
const openai = () => (openaiClient ??= new OpenAI());

/** Speech to text for the interviewer's voice note. The audio is never stored. */
export async function transcribe(audio: File): Promise<string> {
  try {
    const file = await toFile(Buffer.from(await audio.arrayBuffer()), audio.name || "note.webm", {
      type: audio.type || "audio/webm",
    });
    const result = await openai().audio.transcriptions.create({
      model: process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe",
      file,
      language: "en",
      prompt: "An interviewer's notes on a job candidate, recorded right after the interview.",
    });
    return result.text.trim();
  } catch (error) {
    if (error instanceof OpenAI.APIError) {
      throw new AiError("Transcription failed. Your recording is kept on this page; try again.");
    }
    throw error;
  }
}
