export const examples: {
  title: string;
  text: string;
  defaults: Record<string, string>;
}[] = [
  {
    title: "Plan a weekend",
    defaults: { city: "Lisbon", budget: "€250" },
    text: `Role:
You’re a local travel writer who knows {{city}} well.

Context:
We’re two friends visiting for the first time. We love street food, photography and quiet parks.

Task:
Plan a 3-day weekend in {{city}} with a budget of {{budget}} per person.

Rules:
- Keep each day in one neighborhood.
- Never recommend a place that needs a car.
- Include at least one free activity each day.

Output:
Give each day a short title, a walking route and a cost estimate. End with a packing list.`,
  },
  {
    title: "Write a difficult email",
    defaults: { recipient: "Sam", deadline: "Thursday at noon" },
    text: `Context:
I promised {{recipient}} a first draft today. Two customer interviews ran late. I can send the outline now and the full draft by {{deadline}}.

Task:
Write an email that takes responsibility for the delay and asks whether the new timing works.

Tone:
Warm and direct. We work together every week.

Rules:
- Keep it under 100 words.
- Avoid blaming the customers.
- Offer a 10-minute call if the delay creates a problem.

Output:
Give me a subject line and the email, ready to send.`,
  },
  {
    title: "Learn a new skill",
    defaults: { skill: "street photography", equipment: "a phone camera" },
    text: `Role:
You’re a patient coach teaching {{skill}} to a beginner.

Context:
I have {{equipment}} and 20 minutes after work each day.

Task:
Design a 7-day practice plan. Start with something I can try tonight.

Rules:
- Introduce only one new technique each day.
- Never require a purchase.
- Have me repeat the first exercise on day 7 so I can compare results.

Output:
For each day, give me an exercise and one way to check my progress.`,
  },
  {
    title: "Summarize a meeting",
    defaults: { project: "Book fair" },
    text: `Task:
Turn these notes from the {{project}} meeting into a follow-up for volunteers.

# Meeting notes
We agreed to open at 10 am. Dan will collect the tables on Friday. Jo suggested a quiet reading corner, but we need to check the space. Someone still needs to print the signs.

Rules:
- Separate decisions from suggestions.
- Never guess an owner or a due date. Use “Unassigned” or “TBD” when details are missing.

Output:
Start with a 1-sentence summary. Then list actions, owners and deadlines in a table. End with open questions.`,
  },
  {
    title: "Plan weeknight dinners",
    defaults: { ingredients: "chickpeas, spinach and lemons", people: "4" },
    text: `Context:
I’m cooking for {{people}} people. I already have {{ingredients}}, olive oil, salt and pepper.

Task:
Plan 3 vegetarian dinners that use up the fresh ingredients first.

Rules:
- Each dinner must take under 30 minutes.
- Use only a stovetop and one pot.
- Buy at most 5 extra ingredients across all meals.

Output:
Give me one shopping list with quantities, then a short recipe for each evening. Explain which leftovers to save for the next day.`,
  },
  {
    title: "Review a code change",
    defaults: { language: "TypeScript" },
    text: `Role:
You’re reviewing a small {{language}} change for a junior developer.

Task:
Check whether this discount calculation handles the boundary cases correctly.

# Code
function total(price: number, discountPercent: number) {
  return price * (1 - (discountPercent || 10) / 100)
}

Rules:
- A discount of 0 must leave the price unchanged.
- Only a missing discount should default to 10 percent.
- Avoid unrelated refactoring.

Output:
Show one failing input with expected and actual totals. Then give the smallest fix and 3 regression tests.`,
  },
];

export const prompts = [
  ...examples,
  { title: "My prompt", text: "", defaults: {} as Record<string, string> },
];
export const ownIndex = examples.length;
