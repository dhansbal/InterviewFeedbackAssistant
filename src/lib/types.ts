import * as z from "zod";

export const FieldType = z.enum(["rating", "text", "yes_no", "recommendation"]);

export const TemplateField = z.object({
  id: z.string().describe("short snake_case id, unique in the template"),
  label: z.string(),
  type: FieldType,
  guidance: z
    .string()
    .describe("what good looks like, or the question the field asks; empty if none"),
  options: z
    .array(z.string())
    .describe("allowed answers for recommendation fields, e.g. Recommended, Rejected; empty otherwise"),
});

export const TemplateStructure = z.object({
  name: z.string().describe("a short name for this evaluation sheet"),
  scale: z.object({
    min: z.number().int(),
    max: z.number().int(),
    labels: z
      .array(z.string())
      .describe("label for each scale point from min to max, if the sheet gives them; empty otherwise"),
  }),
  sections: z.array(
    z.object({
      title: z.string(),
      fields: z.array(TemplateField),
    }),
  ),
});

export type TemplateStructure = z.infer<typeof TemplateStructure>;
export type TemplateField = z.infer<typeof TemplateField>;

export const FilledField = z.object({
  field_id: z.string(),
  assessed: z
    .boolean()
    .describe("false when the notes give no evidence for this field"),
  rating: z.number().int().nullable().describe("rating fields only, on the sheet's scale"),
  choice: z.string().nullable().describe("yes_no or recommendation fields only"),
  text: z.string().nullable().describe("text fields only: the answer, in the interviewer's voice"),
  evidence: z
    .array(z.string())
    .describe("1-3 short quotes copied word for word from the notes that justify the answer"),
});

export const FilledSheet = z.object({
  fields: z.array(FilledField),
  summary: z.string().describe("2-3 sentences: strengths, concerns, what to probe next"),
  recommendation: z.string().describe("overall recommendation, Recommended or Rejected"),
});

export type FilledSheet = z.infer<typeof FilledSheet>;

/** A filled field after our own evidence check. */
export type CheckedField = z.infer<typeof FilledField> & {
  needs_check: boolean;
  edited: boolean;
};

/** The AI's text before a field (or the summary) was first refined, kept to compare or revert. */
export type OriginalText = { summary?: string; texts: Record<string, string | null> };

/** One "Refine" request. target is a field_id, or "summary". */
export type Refinement = { target: string; instruction: string; reply: string; at: string };

export type EvaluationResult = {
  fields: CheckedField[];
  summary: string;
  recommendation: string;
  original?: OriginalText;
  refinements?: Refinement[];
};

export type UploadedInput =
  | { kind: "text"; text: string }
  | { kind: "file"; mediaType: string; base64: string; name: string };

export { MAX_UPLOAD_BYTES, ACCEPTED_FILE_TYPES } from "./limits";
