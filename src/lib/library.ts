import type { TemplateField, TemplateStructure } from "./types";

// Ready-made roles, job descriptions and evaluation sheets. Every account gets
// a copy the first time it opens "New debrief", so people can try the whole
// journey before uploading anything of their own.

const SCALE_4 = { min: 1, max: 4, labels: ["Not shown", "Some evidence", "Strong", "Exceptional"] };
const SCALE_5 = { min: 1, max: 5, labels: ["Poor", "Below the bar", "Meets the bar", "Above the bar", "Outstanding"] };
const DECISION = ["Strong hire", "Hire", "No hire", "Strong no hire"];

const rating = (id: string, label: string, guidance: string): TemplateField => ({ id, label, type: "rating", guidance, options: [] });
const text = (id: string, label: string, guidance: string): TemplateField => ({ id, label, type: "text", guidance, options: [] });
const overall = (options = DECISION) => ({
  title: "Overall",
  fields: [
    text("strengths", "Strengths", "What stood out, with examples"),
    text("concerns", "Concerns", "Gaps or risks the next interviewer should probe"),
    { id: "recommendation", label: "Recommendation", type: "recommendation" as const, guidance: "", options },
  ],
});

export const libraryTemplates: TemplateStructure[] = [
  {
    name: "General interview sheet",
    scale: SCALE_4,
    sections: [
      {
        title: "Skills",
        fields: [
          rating("role_knowledge", "Role knowledge", "Knows the tools and methods the job needs"),
          rating("problem_solving", "Problem solving", "Breaks a problem down and explains the trade-offs"),
          rating("communication", "Communication", "Clear, structured, checks they were understood"),
          rating("collaboration", "Collaboration", "Works well with others and handles disagreement"),
        ],
      },
      overall(),
    ],
  },
  {
    name: "Frontend engineering sheet",
    scale: SCALE_4,
    sections: [
      {
        title: "Technical",
        fields: [
          rating("js_fundamentals", "JavaScript and TypeScript", "Comfortable with async code, types and the browser"),
          rating("ui_architecture", "UI architecture", "Splits a screen into components with clear state ownership"),
          rating("code_quality", "Code quality", "Readable code, sensible tests, handles edge cases"),
          rating("accessibility_performance", "Accessibility and performance", "Thinks about keyboard, screen readers and load time"),
        ],
      },
      {
        title: "Behaviour",
        fields: [
          rating("communication", "Communication", "Explains decisions to designers and PMs"),
          rating("ownership", "Ownership", "Takes work from idea to production and follows up"),
        ],
      },
      overall(),
    ],
  },
  {
    name: "Design interview sheet",
    scale: SCALE_4,
    sections: [
      {
        title: "Craft",
        fields: [
          rating("problem_framing", "Problem framing", "Starts from the user's problem, not the solution"),
          rating("user_research", "User research", "Uses real evidence from users to make decisions"),
          rating("interaction_visual", "Interaction and visual craft", "Clear flows, hierarchy and attention to detail"),
        ],
      },
      {
        title: "Collaboration",
        fields: [
          rating("communication", "Communication", "Walks others through the design and its reasoning"),
          rating("feedback", "Taking feedback", "Listens, adapts, and defends decisions with evidence"),
        ],
      },
      overall(),
    ],
  },
  {
    name: "Customer success sheet",
    scale: SCALE_5,
    sections: [
      {
        title: "Customer",
        fields: [
          rating("empathy", "Customer empathy", "Understands what the customer is trying to achieve"),
          rating("problem_resolution", "Problem resolution", "Gets to the root cause and closes the loop"),
          rating("product_knowledge", "Product knowledge", "Learns the product fast and explains it simply"),
        ],
      },
      {
        title: "Business",
        fields: [
          rating("account_growth", "Account growth", "Spots renewal risk and expansion chances"),
          rating("prioritisation", "Prioritisation", "Handles many accounts without dropping any"),
        ],
      },
      overall(["Strong hire", "Hire", "Hold", "No hire"]),
    ],
  },
];

export const libraryRoles: { title: string; template: string; jd: string }[] = [
  {
    title: "Frontend Engineer",
    template: "Frontend engineering sheet",
    jd: `Frontend Engineer (3 to 6 years)

We are looking for a frontend engineer to build the web app our customers use every day.

What you will do
- Build fast, accessible screens in React and TypeScript, from design to production.
- Own features end to end with a designer and a product manager.
- Write tests, review code, and keep the app quick on slow phones.

What we look for
- Strong JavaScript and TypeScript, and a good grasp of how the browser works.
- Experience splitting complex UIs into clean, reusable components.
- Care for accessibility and performance.
- Clear communication with non-engineers.`,
  },
  {
    title: "Product Designer",
    template: "Design interview sheet",
    jd: `Product Designer

You will design the core journeys of our product, from early research to the final pixels.

What you will do
- Talk to users, turn what you learn into problems worth solving, and test your ideas.
- Design flows, wireframes and polished UI for web and mobile.
- Work closely with engineers and product managers, and present your work to the team.

What we look for
- A portfolio that shows how you framed problems, not just final screens.
- Hands-on user research experience.
- Strong interaction and visual design skills.
- Comfort giving and taking feedback.`,
  },
  {
    title: "Customer Success Manager",
    template: "Customer success sheet",
    jd: `Customer Success Manager (B2B SaaS)

You will look after a portfolio of mid-sized customers and help them get value from our product.

What you will do
- Onboard new customers and run regular check-ins.
- Solve problems with support and engineering, and close the loop with the customer.
- Spot renewal risk early and find chances to grow accounts.

What we look for
- 2+ years in customer success or account management.
- Real empathy for customers and calm under pressure.
- Ability to learn a technical product and explain it simply.
- Good at juggling many accounts at once.`,
  },
  {
    title: "Data Analyst",
    template: "General interview sheet",
    jd: `Data Analyst

You will help teams across the company make decisions with data.

What you will do
- Write SQL to answer business questions and build dashboards people actually use.
- Run analyses on product usage, growth and revenue.
- Present findings clearly to managers and leaders.

What we look for
- Strong SQL and spreadsheet skills; Python is a plus.
- Structured problem solving: knows which question to answer first.
- Clear written and spoken communication.
- Works well with product, marketing and finance teams.`,
  },
];
