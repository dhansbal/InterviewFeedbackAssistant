import type { TemplateField, TemplateStructure } from "./types";

// Ready-made evaluation templates, skill sets, roles and job descriptions.
//
// There are two templates, modelled on the forms Dhanya's company uses:
// Technical (used for technical round 1 and round 2) and Management round.
// Skills are kept separately, one skill set per role. When an interviewer
// starts a debrief they pick a template and a skill set, and the skills fill
// the template's "Skills and rating" section.
//
// Job descriptions follow the usual job-board layout (summary, what you'll do,
// what you'll bring, nice to have). The text is written for Debrief, not copied
// from any listing.

export const SCALE = { min: 1, max: 5, labels: ["Poor", "Average", "Good", "Very good", "Excellent"] };
export const DECISION = ["Recommended", "Rejected"];
export const SKILLS_SECTION = "Skills and rating";
export const ROUNDS = ["Technical Round 1", "Technical Round 2", "Management Round"];

const rating = (id: string, label: string, guidance: string): TemplateField => ({ id, label, type: "rating", guidance, options: [] });
const text = (id: string, label: string, guidance: string): TemplateField => ({ id, label, type: "text", guidance, options: [] });
const decision: TemplateField = { id: "decision", label: "Decision", type: "recommendation", guidance: "Recommended or Rejected", options: DECISION };

export const TECHNICAL_TEMPLATE: TemplateStructure = {
  name: "Technical evaluation",
  scale: SCALE,
  sections: [
    {
      title: "Panel rating",
      fields: [
        rating("overall_rating", "Overall rating", "Your overall view of the candidate's technical ability for this role"),
      ],
    },
    { title: SKILLS_SECTION, fields: [] },
    {
      title: "Assessment",
      fields: [
        text("strengths", "Strengths", "Key strengths we could use on this or another project, and any niche skills"),
        text("learnability", "Learnability", "Ability to learn, scale and adapt to the technology we need"),
        text("interview_notes", "Interview notes", "A descriptive summary of the interview"),
        decision,
      ],
    },
  ],
};

export const MANAGEMENT_TEMPLATE: TemplateStructure = {
  name: "Management round evaluation",
  scale: SCALE,
  sections: [
    {
      title: "Remuneration and expectations",
      fields: [
        text("expected_role", "Expected role", "The role the candidate is looking for"),
        text("expected_location", "Expected location", "Where the candidate wants to work"),
      ],
    },
    {
      title: "Panel rating",
      fields: [
        rating("overall_rating", "Overall rating", "Your overall view of the candidate for this role"),
        rating("communication", "Communication", "Clear, structured and confident; listens well"),
        rating("attitude", "Attitude", "Positive, open to feedback, takes ownership"),
        rating("clarity_of_thought", "Clarity of thought", "Reasons clearly and gets to the point"),
        rating("values_culture", "Alignment to values and culture", "Shows the behaviours the company values"),
        rating("execution_mindset", "Execution mindset", "Bias to action; delivers and follows through"),
      ],
    },
    { title: SKILLS_SECTION, fields: [] },
    {
      title: "Assessment",
      fields: [
        text("strengths", "Strengths", "Key strengths we could use on this or another project, and any niche skills"),
        text("learnability", "Learnability", "Ability to learn, scale and adapt to what the role needs"),
        text("interview_notes", "Interview notes", "A descriptive summary of the interview"),
      ],
    },
    {
      title: "Offer",
      fields: [
        text("proposed_band", "Proposed band or grade", "The band or grade you'd propose"),
        text("proposed_role", "Proposed role", "The role you'd propose"),
        decision,
      ],
    },
  ],
};

export const baseTemplates = [TECHNICAL_TEMPLATE, MANAGEMENT_TEMPLATE];

/** A skill set is a sheet with one section of rated skills. */
export function skillSet(name: string, skills: [string, string, string][]): TemplateStructure {
  return { name, scale: SCALE, sections: [{ title: SKILLS_SECTION, fields: skills.map(([id, label, g]) => rating(id, label, g)) }] };
}

/**
 * The sheet an interviewer fills: the template with the skills placed in its
 * "Skills and rating" section (added first if the template has none), and the
 * round in its name.
 */
export function composeSheet(template: TemplateStructure, skills: TemplateStructure | null, round?: string | null): TemplateStructure {
  const skillFields = (skills?.sections ?? []).flatMap((s) => s.fields);
  const taken = new Set(template.sections.flatMap((s) => s.fields.map((f) => f.id)));
  const fields = skillFields.map((f) => (taken.has(f.id) ? { ...f, id: `skill_${f.id}` } : f));
  let placed = false;
  const sections = template.sections
    .map((s) => {
      if (s.title !== SKILLS_SECTION) return s;
      placed = true;
      return { ...s, fields: [...s.fields, ...fields] };
    })
    .filter((s) => s.fields.length > 0);
  if (!placed && fields.length) sections.unshift({ title: SKILLS_SECTION, fields });
  return { ...template, name: round ? `${template.name} · ${round}` : template.name, sections };
}

export type LibraryRole = {
  title: string;
  department: string;
  level: string;
  location: string;
  skills: TemplateStructure;
  jd: string;
};

function jd(title: string, meta: string, summary: string, doing: string[], bring: string[], nice: string[]) {
  const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
  return `${title}\n${meta}\n\nAbout the role\n${summary}\n\nWhat you'll do\n${list(doing)}\n\nWhat you'll bring\n${list(bring)}\n\nNice to have\n${list(nice)}`;
}

function role(
  title: string,
  department: string,
  level: string,
  location: string,
  skills: [string, string, string][],
  summary: string,
  doing: string[],
  bring: string[],
  nice: string[],
): LibraryRole {
  const meta = `${department} · ${level} · ${location} · Full-time`;
  return { title, department, level, location, skills: skillSet(`${title} skills`, skills), jd: jd(title, meta, summary, doing, bring, nice) };
}

export const libraryRoles: LibraryRole[] = [
  role(
    "Backend Engineer",
    "Engineering",
    "Mid-level, 3–6 years",
    "Bengaluru · Hybrid",
    [
      ["system_design", "System design", "Designs services for scale, failure and change; explains trade-offs"],
      ["api_data", "APIs and data modelling", "Clean API contracts, sensible schemas, thinks about migrations"],
      ["code_quality", "Code quality and testing", "Readable code, meaningful tests, handles edge cases"],
      ["reliability", "Reliability and operations", "Monitoring, incident response, performance under load"],
    ],
    "Join the platform team that runs the services behind our customer-facing product. You'll design and ship backend features end to end, and keep them fast and reliable as usage grows.",
    [
      "Design, build and run services in Go or Java on AWS",
      "Own features from technical design through rollout and monitoring",
      "Improve reliability: alerts, dashboards, load testing and on-call",
      "Review code and help raise the engineering bar across the team",
    ],
    [
      "3+ years building production backend systems",
      "Strong grasp of relational databases, caching and queues",
      "Experience designing REST or gRPC APIs used by other teams",
      "Clear written communication, especially in design docs",
    ],
    ["Experience with Kubernetes and infrastructure as code", "Has been on call for a high-traffic service"],
  ),
  role(
    "Frontend Engineer",
    "Engineering",
    "Mid-level, 3–6 years",
    "Bengaluru · Hybrid",
    [
      ["javascript_typescript", "JavaScript and TypeScript", "Comfortable with async code, types and browser APIs"],
      ["ui_architecture", "UI architecture", "Splits screens into components with clear state ownership"],
      ["accessibility_performance", "Accessibility and performance", "Keyboard and screen-reader support, fast on slow devices"],
      ["product_sense", "Product and design sense", "Questions requirements and cares about the user's experience"],
    ],
    "Build the web app our customers use every day. You'll work closely with design and product to turn ideas into fast, accessible screens, and help shape our component library.",
    [
      "Build features in React and TypeScript, from design hand-off to production",
      "Grow and maintain our shared design-system components",
      "Measure and improve performance on low-end phones",
      "Pair with designers and backend engineers on API and UX decisions",
    ],
    [
      "3+ years of professional frontend development",
      "Deep knowledge of React, TypeScript and modern CSS",
      "Care for accessibility and a habit of testing with real devices",
      "Comfort explaining technical choices to non-engineers",
    ],
    ["Experience with Next.js or server-side rendering", "Contributions to a design system"],
  ),
  role(
    "Senior Product Manager",
    "Product",
    "Senior, 6+ years",
    "Mumbai · Hybrid",
    [
      ["discovery", "Customer discovery", "Talks to users, finds the real problem, uses evidence over opinion"],
      ["prioritisation", "Prioritisation and strategy", "Makes clear trade-offs tied to business goals"],
      ["execution", "Execution and delivery", "Writes crisp specs, unblocks teams, ships on time"],
      ["metrics", "Metrics and analytics", "Defines success metrics and reads data to decide"],
    ],
    "Lead a product area end to end, from understanding customer problems to launching and measuring solutions, working with a team of engineers and a designer.",
    [
      "Own the roadmap for your area and the reasoning behind it",
      "Run discovery with customers, sales and support",
      "Write clear problem statements and specs; partner with engineering on scope",
      "Define success metrics and report on outcomes after launch",
    ],
    [
      "6+ years in product management, ideally B2B SaaS",
      "A track record of shipped products with measurable impact",
      "Strong written communication and stakeholder management",
      "Comfort with SQL or analytics tools to answer your own questions",
    ],
    ["Experience in HR tech or recruiting software", "Has managed or mentored other PMs"],
  ),
  role(
    "Product Designer",
    "Design",
    "Mid-level, 3–5 years",
    "Remote · India",
    [
      ["problem_framing", "Problem framing", "Starts from the user's problem and constraints, not the solution"],
      ["user_research", "User research", "Plans and runs research and turns findings into decisions"],
      ["interaction_visual", "Interaction and visual design", "Clear flows, strong hierarchy, attention to detail"],
      ["design_systems", "Design systems", "Builds reusable patterns and keeps the product consistent"],
    ],
    "Design the core journeys of our product, from early research to polished UI, and help build a design system that scales across web and mobile.",
    [
      "Run user interviews and usability tests and share what you learn",
      "Design flows, prototypes and high-fidelity UI in Figma",
      "Work with engineers through build and review what ships",
      "Contribute patterns and guidelines to the design system",
    ],
    [
      "3+ years designing digital products",
      "A portfolio showing how you framed problems, not just final screens",
      "Hands-on research experience",
      "Confidence presenting and defending design decisions",
    ],
    ["Experience designing complex B2B tools", "Basic HTML and CSS"],
  ),
  role(
    "Data Analyst",
    "Analytics",
    "Associate, 1–3 years",
    "Hyderabad · On-site",
    [
      ["sql", "SQL and data wrangling", "Writes correct, readable queries; checks data quality"],
      ["analysis", "Analytical thinking", "Frames the question, picks the right method, spots bias"],
      ["visualisation", "Dashboards and visualisation", "Builds dashboards people actually use"],
      ["storytelling", "Business storytelling", "Turns numbers into a clear recommendation"],
    ],
    "Help teams across the company make better decisions with data. You'll answer business questions, build trusted dashboards and present findings to leaders.",
    [
      "Write SQL to answer questions on product usage, growth and revenue",
      "Build and maintain dashboards in Looker or Power BI",
      "Run analyses and A/B test reads with product and marketing",
      "Present findings and recommendations to managers and leaders",
    ],
    [
      "1+ years in an analytics role, or a strong project portfolio",
      "Strong SQL and spreadsheet skills",
      "Structured problem solving and attention to detail",
      "Clear written and spoken communication",
    ],
    ["Python or R for analysis", "Basic statistics for experiments"],
  ),
  role(
    "Customer Success Manager",
    "Customer Success",
    "Mid-level, 2–5 years",
    "Bengaluru · Hybrid",
    [
      ["onboarding_adoption", "Onboarding and adoption", "Gets customers to value fast and drives usage"],
      ["relationships", "Relationship management", "Builds trust with users and executives"],
      ["renewal_expansion", "Renewals and expansion", "Spots risk early and finds growth opportunities"],
      ["escalations", "Handling escalations", "Stays calm, finds root causes and closes the loop"],
    ],
    "Own a portfolio of mid-market customers and make sure they get lasting value from our product, from onboarding through renewal.",
    [
      "Onboard new customers and run regular business reviews",
      "Track health scores and act early on churn risk",
      "Work with support, product and sales on escalations and feedback",
      "Find expansion opportunities and hand them to sales",
    ],
    [
      "2+ years in customer success or account management for SaaS",
      "Real empathy for customers and calm under pressure",
      "Ability to learn a technical product and explain it simply",
      "Organised enough to manage 30+ accounts at once",
    ],
    ["Experience with Gainsight or a similar CS platform", "Background selling to HR teams"],
  ),
  role(
    "Account Executive, Mid-Market",
    "Sales",
    "Mid-level, 3–5 years",
    "Mumbai · Hybrid",
    [
      ["discovery_qualification", "Discovery and qualification", "Asks sharp questions; qualifies with a clear framework"],
      ["pipeline", "Pipeline management", "Accurate forecasts, disciplined CRM hygiene"],
      ["negotiation", "Negotiation and closing", "Handles objections and closes on value, not discount"],
      ["product_demo", "Product demonstration", "Tailors demos to the buyer's problems"],
    ],
    "Own the full sales cycle for mid-market companies, from first call to signed contract, and help us build a repeatable sales playbook.",
    [
      "Run discovery, demos and proposals for inbound and outbound leads",
      "Manage a pipeline in our CRM and forecast accurately",
      "Negotiate commercial terms with buyers and procurement",
      "Share field feedback with product and marketing",
    ],
    [
      "3+ years closing B2B SaaS deals",
      "A consistent record of meeting or beating quota",
      "Comfort selling to HR, talent or operations leaders",
      "Excellent listening and presentation skills",
    ],
    ["Experience with MEDDICC or a similar sales method", "Has sold into enterprise accounts"],
  ),
  role(
    "QA Automation Engineer",
    "Engineering",
    "Mid-level, 2–5 years",
    "Pune · Hybrid",
    [
      ["test_strategy", "Test strategy", "Decides what to test, where, and how much"],
      ["automation", "Test automation", "Builds stable, fast automated suites"],
      ["debugging", "Debugging and root cause", "Reproduces issues and narrows them down quickly"],
      ["quality_advocacy", "Quality advocacy", "Raises quality early, in design and code review"],
    ],
    "Help our engineering teams ship with confidence by building automated tests that are fast, stable and trusted.",
    [
      "Design test plans for new features with engineers and product",
      "Build and maintain end-to-end and API tests in Playwright and Postman",
      "Run tests in CI and keep flaky tests to a minimum",
      "Investigate and report bugs with clear reproduction steps",
    ],
    [
      "2+ years in QA automation for web apps",
      "Programming skills in TypeScript, Java or Python",
      "Experience running tests in CI pipelines",
      "A curious, detail-minded approach to breaking things",
    ],
    ["Performance or security testing experience", "Experience testing mobile apps"],
  ),
  role(
    "Talent Acquisition Partner",
    "People",
    "Mid-level, 3–6 years",
    "Bengaluru · Hybrid",
    [
      ["sourcing", "Sourcing", "Finds and engages passive candidates through many channels"],
      ["stakeholders", "Hiring-manager partnership", "Sets clear role profiles and pushes back with data"],
      ["candidate_experience", "Candidate experience", "Keeps candidates informed and leaves a good impression"],
      ["closing", "Offer and closing", "Understands motivations and closes offers well"],
    ],
    "Partner with engineering and product leaders to hire great people, owning the process from role kick-off to signed offer.",
    [
      "Run intake meetings and agree on role profiles and scorecards",
      "Source and engage candidates on LinkedIn, referrals and communities",
      "Coordinate structured interviews and calibrate feedback",
      "Manage offers and report on funnel metrics",
    ],
    [
      "3+ years of full-cycle recruiting, ideally for tech roles",
      "Strong sourcing skills and a network in the Indian tech market",
      "Experience with an applicant tracking system",
      "Excellent communication and organisation",
    ],
    ["Experience building structured interview processes", "Employer-branding projects"],
  ),
];

export const librarySkillSets: TemplateStructure[] = libraryRoles.map((r) => r.skills);

/** Department, level and location for ready-made roles, by title. */

/** Earlier ready-made sheets, replaced by the two templates and the skill sets. */
/**
 * Fields taken out of the ready-made Technical template. Accounts that already
 * have the template get them removed too (see ensureLibrary); evaluations keep
 * their own copy of the sheet, so past answers still show and export.
 */
export const RETIRED_TECHNICAL_FIELDS = ["self_primary", "self_secondary", "primary_tech_rating", "secondary_tech_rating"];

/** The structure without the retired fields, or null when there is nothing to remove. */
export function withoutRetiredFields(structure: TemplateStructure): TemplateStructure | null {
  const has = structure.sections?.some((s) => s.fields.some((f) => RETIRED_TECHNICAL_FIELDS.includes(f.id)));
  if (!has) return null;
  const sections = structure.sections
    .map((s) => ({ ...s, fields: s.fields.filter((f) => !RETIRED_TECHNICAL_FIELDS.includes(f.id)) }))
    .filter((s) => s.fields.length > 0 || s.title === SKILLS_SECTION);
  return { ...structure, sections };
}

export const legacyTemplateNames = [
  "General interview sheet",
  "Frontend engineering sheet",
  "Design interview sheet",
  "Customer success sheet",
  ...libraryRoles.map((r) => `${r.title} scorecard`),
];

/** The skill set that best fits a role: same title, or one title containing the other. */
export function matchSkillSet<T extends { name: string }>(roleTitle: string, sets: T[]): T | undefined {
  const t = roleTitle.toLowerCase().trim();
  const base = (n: string) => n.toLowerCase().replace(/\s+skills$/, "").trim();
  return sets.find((s) => base(s.name) === t) ?? sets.find((s) => t.includes(base(s.name))) ?? sets.find((s) => base(s.name).includes(t));
}

/**
 * The interview round an evaluation was for, from its sheet name. Sheets
 * filled before rounds existed count as the Management Round unless they
 * were technical.
 */
export function roundOf(sheetName: string): string {
  const n = sheetName.toLowerCase();
  const num = sheetName.match(/round\s*(\d)/i)?.[1];
  if (n.includes("management")) return "Management Round";
  if (num) return `Technical Round ${num}`;
  if (n.includes("technical") || n.includes("engineering")) return "Technical Round";
  return "Management Round";
}

/** The ready-made template that fits a round. */
export const templateForRound = (round: string) => (/management/i.test(round) ? MANAGEMENT_TEMPLATE.name : TECHNICAL_TEMPLATE.name);
