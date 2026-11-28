import type { EvaluationResult, TemplateStructure } from "./types";

// Illustrative sample shown on the landing page before sign-up.
export const sampleNote =
  "Okay, R.K. for the backend role. Problem solving was good, she compared two cache options and picked the write-through one for a clear reason. Communication was really strong, she explained it clearly to the PM persona I played. We ran out of time so I didn't get to system design. Ownership, she said she ran the on-call rotation at her last job. I'd lean hire.";

export const sampleTemplate: TemplateStructure = {
  name: "Engineering interview sheet",
  scale: { min: 1, max: 4, labels: ["Not shown", "Some evidence", "Strong", "Exceptional"] },
  sections: [
    {
      title: "Technical",
      fields: [
        { id: "problem_solving", label: "Problem solving", type: "rating", guidance: "Breaks the problem down and weighs trade-offs", options: [] },
        { id: "system_design", label: "System design", type: "rating", guidance: "Designs for scale and failure", options: [] },
      ],
    },
    {
      title: "Behaviour",
      fields: [
        { id: "communication", label: "Communication", type: "rating", guidance: "Explains clearly to non-engineers", options: [] },
        { id: "ownership", label: "Ownership", type: "rating", guidance: "Takes responsibility end to end", options: [] },
      ],
    },
  ],
};

export const sampleResult: EvaluationResult = {
  recommendation: "Hire",
  summary:
    "Strong communicator who reasons through trade-offs. System design was not covered; the next interviewer should probe it.",
  fields: [
    { field_id: "problem_solving", assessed: true, rating: 3, choice: null, text: null, evidence: ["compared two cache options and picked the write-through one"], needs_check: false, edited: false },
    { field_id: "system_design", assessed: false, rating: null, choice: null, text: null, evidence: [], needs_check: false, edited: false },
    { field_id: "communication", assessed: true, rating: 4, choice: null, text: null, evidence: ["explained it clearly to the PM persona"], needs_check: false, edited: false },
    { field_id: "ownership", assessed: true, rating: 3, choice: null, text: null, evidence: ["she ran the on-call rotation at her last job"], needs_check: false, edited: false },
  ],
};
