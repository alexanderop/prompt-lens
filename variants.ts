import type { Target } from "./targets.ts";

type Rewrite = { task: string; output: string };
type Versions = Record<Exclude<Target, "general">, Rewrite>;

// The original context, examples, variables and rules stay identical for comparison.
export const versions: Record<string, Versions> = {
  "Plan a weekend": {
    haiku: {
      task: "Plan 3 days in {{city}}. Spend at most {{budget}} per person.",
      output:
        "Use 3 rows, one per day. Include a title, walking route and price per person. Finish with a packing list.",
    },
    sonnet: {
      task: "Build a 3-day walking itinerary for {{city}} within {{budget}} per person. Group nearby stops, then check the cost of all three days against the budget.",
      output:
        "For each day give a short title, stops in walking order and estimated cost per person. Show the total, flag any costs it excludes and end with a packing list.",
    },
    opus: {
      task: "Design a 3-day weekend in {{city}} for {{budget}} per person. Balance street food and photo opportunities with quiet breaks. Favor time exploring over time in transit.",
      output:
        "Give each day a title, a walking route and an estimated cost. Briefly explain the most important trade-off in your route and identify uncertain prices. End with a packing list.",
    },
  },
  "Write a difficult email": {
    haiku: {
      task: "Email {{recipient}}. Own the delay, offer the outline now and ask if {{deadline}} works.",
      output: "Return only a subject line and a ready-to-send email.",
    },
    sonnet: {
      task: "Draft an apology to {{recipient}}. Take responsibility, offer the outline now and ask whether {{deadline}} works for the full draft. Do not promise anything beyond those options.",
      output:
        "Check the word limit and timing, then return just the subject and email body.",
    },
    opus: {
      task: "Write to {{recipient}} in a way that protects trust. Own the missed commitment without making excuses. Make it easy for them to say if {{deadline}} would cause a problem.",
      output:
        "Give a subject line and a ready-to-send email. Lead with the delay, offer the outline now and end with a clear question about the revised timing.",
    },
  },
  "Learn a new skill": {
    haiku: {
      task: "Create 7 daily practice sessions for {{skill}}. Start tonight.",
      output:
        "Use 7 rows. Each row needs a 20-minute exercise and one observable sign of progress.",
    },
    sonnet: {
      task: "Plan 7 days of {{skill}} practice starting tonight. Build each session on the last. Check that every session fits 20 minutes and uses only {{equipment}}.",
      output:
        "List each day’s exercise and one progress check. Use the same check on days 1 and 7 so I can compare them.",
    },
    opus: {
      task: "Design a 7-day path into {{skill}} starting tonight. Pick a first exercise that will reveal improvement when repeated, even if my confidence changes.",
      output:
        "Give one daily exercise and one way to assess it. Explain what to record tonight and how to interpret the difference on day 7.",
    },
  },
  "Summarize a meeting": {
    haiku: {
      task: "Extract confirmed decisions, actions and open questions for {{project}} volunteers.",
      output:
        "Write 1 summary sentence, a table with Action | Owner | Deadline, then a list of open questions.",
    },
    sonnet: {
      task: "Write a volunteer follow-up for {{project}}. Identify agreed actions, then check each owner and date against the notes. Leave proposals out of the committed actions.",
      output:
        "Start with a 1-sentence decision summary. Give an action table with owners and deadlines, then list unresolved questions, including missing assignments.",
    },
    opus: {
      task: "Help {{project}} volunteers distinguish what they can act on now from what still depends on a decision. Treat the notes as the only evidence of commitments.",
      output:
        "Give a 1-sentence summary and an action table with owners and deadlines. End with the open questions, putting those that block other work first.",
    },
  },
  "Plan weeknight dinners": {
    haiku: {
      task: "Plan 3 vegetarian dinners for {{people}}. Use the fresh ingredients first.",
      output:
        "Give one shopping list with quantities, then 3 short recipes. Note the leftovers to save after each meal.",
    },
    sonnet: {
      task: "Sequence 3 vegetarian dinners for {{people}} so fresh ingredients get used first. Check each cooking time and count extra ingredients across the full plan.",
      output:
        "Combine quantities into one shopping list. For each dinner give a short recipe, total time and the amount to set aside for the next meal.",
    },
    opus: {
      task: "Plan 3 vegetarian dinners for {{people}}. Use the freshest ingredients first and balance variety against food waste by reusing ingredients in different ways.",
      output:
        "Give a single shopping list with quantities and 3 short recipes. Explain how each leftover becomes part of the next dinner and why that order reduces waste.",
    },
  },
  "Review a code change": {
    haiku: {
      task: "Find the discount bug. Check 0, a missing discount and a nonzero discount.",
      output:
        "Show one failing input, expected and actual totals, the smallest fix and 3 tests with expected totals.",
    },
    sonnet: {
      task: "Reproduce the incorrect total, isolate the defaulting behavior and propose a fix limited to the discount calculation. Verify the three boundary cases if you can run the code.",
      output:
        "Show one failing input with expected and actual totals, the minimal patch and 3 regression tests. Distinguish observed results from predictions.",
    },
    opus: {
      task: "Examine how the calculation distinguishes a missing discount from an explicit zero. Consider the {{language}} type contract as well as runtime behavior. Preserve valid discounts.",
      output:
        "Show one failing input with expected and actual totals. Explain the cause to a junior developer, justify the smallest fix and give 3 tests that distinguish the cases.",
    },
  },
};

export function templateText(
  example: { title: string; text: string },
  target: Target,
) {
  if (target === "general") return example.text;
  const version = versions[example.title]?.[target];
  if (!version) return example.text;
  return example.text.replace(
    /^(Task|Output):\n[^\n]+/gm,
    (_, heading: string) =>
      heading + ":\n" + (heading === "Task" ? version.task : version.output),
  );
}
