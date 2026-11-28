// Offline checks: evidence verification and structured-output schema conversion.
import assert from "node:assert/strict";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { checkEvidence } from "../src/lib/ai";
import { sampleNote, sampleTemplate } from "../src/lib/sample";
import { FilledSheet, TemplateStructure } from "../src/lib/types";

const filled = {
  summary: "s",
  recommendation: "Hire",
  fields: [
    // real quote, different case and curly quotes -> kept
    { field_id: "problem_solving", assessed: true, rating: 3, choice: null, text: null, evidence: ["Compared two cache options"] },
    // invented quote -> dropped, needs check
    { field_id: "communication", assessed: true, rating: 4, choice: null, text: null, evidence: ["gave a brilliant talk"] },
    // out-of-range rating -> nulled, needs check
    { field_id: "ownership", assessed: true, rating: 9, choice: null, text: null, evidence: ["ran the on-call rotation"] },
    // system_design missing entirely -> not assessed
  ],
};
const r = checkEvidence(sampleTemplate, filled, sampleNote);
const by = Object.fromEntries(r.fields.map((f) => [f.field_id, f]));
assert.equal(r.fields.length, 4, "one entry per template field");
assert.deepEqual(by.problem_solving.evidence, ["Compared two cache options"]);
assert.equal(by.problem_solving.needs_check, false);
assert.deepEqual(by.communication.evidence, []);
assert.equal(by.communication.needs_check, true);
assert.equal(by.ownership.rating, null);
assert.equal(by.ownership.needs_check, true);
assert.equal(by.system_design.assessed, false);
assert.equal(by.system_design.needs_check, false);
console.log("evidence check: ok");

for (const [name, schema] of [["TemplateStructure", TemplateStructure], ["FilledSheet", FilledSheet]] as const) {
  const fmt = betaZodOutputFormat(schema) as unknown as { schema: unknown };
  const json = JSON.stringify(fmt.schema ?? fmt);
  assert.ok(json.includes('"type"'), `${name} converts to JSON schema`);
  console.log(`${name} schema: ok (${json.length} chars)`);
}
