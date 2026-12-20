import { parsePrompt } from "./prompt.ts";

export const types = {
  text: { label: "Text", sample: "example" },
  number: { label: "Number", sample: 1 },
  boolean: { label: "True / false", sample: true },
  list: { label: "List of text", sample: ["example"] },
};
export type Field = {
  name: string;
  type: keyof typeof types;
  sample?: unknown;
};
const presets: Record<string, Record<string, unknown>> = {
  "Plan a weekend": {
    days: ["Day 1 · title, walking route and cost per person"],
    packing_list: ["Walking shoes"],
  },
  "Write a difficult email": { subject: "Updated timeline", body: "Hi Sam, …" },
  "Learn a new skill": {
    day: 1,
    exercise: "Practice a new technique",
    progress_check: "Compare two attempts",
  },
  "Summarize a meeting": {
    summary: "Meeting summary",
    actions: ["Action · owner · deadline"],
    open_questions: ["Who prints the signs?"],
  },
  "Plan weeknight dinners": {
    shopping_list: ["2 onions"],
    dinners: ["Recipe steps and leftovers to save"],
  },
  "Review a code change": {
    failing_input: "Example input",
    expected: 100,
    actual: 90,
    fix: "Corrected code",
    tests: ["Regression test"],
  },
};
export function starter(title: string) {
  const item = presets[title] ?? {
    summary: "Short summary",
    next_steps: ["First step"],
  };
  return title === "Learn a new skill" ? [item] : item;
}

export function asFields(example: unknown): Field[] | null {
  if (Array.isArray(example) && example.length !== 1) return null;
  const item = Array.isArray(example) ? example[0] : example;
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const fields: Field[] = [];
  for (const [name, value] of Object.entries(item)) {
    if (!name.trim() || name.trim() !== name) return null;
    if (typeof value === "string")
      fields.push({ name, sample: value, type: "text" });
    else if (typeof value === "number")
      fields.push({ name, sample: value, type: "number" });
    else if (typeof value === "boolean")
      fields.push({ name, sample: value, type: "boolean" });
    else if (
      Array.isArray(value) &&
      value.length &&
      value.every((v) => typeof v === "string")
    )
      fields.push({ name, sample: value, type: "list" });
    else return null;
  }
  return fields.length ? fields : null;
}

export function fieldProblem(fields: Field[]) {
  const names = fields.map((f) => f.name.trim());
  if (!names.length || names.includes("")) return "Give each field a name.";
  if (new Set(names).size !== names.length)
    return "Each field needs a different name.";
  return "";
}
export function fromFields(fields: Field[], many: boolean) {
  const item = Object.fromEntries(
    fields.map((f) => [f.name.trim(), f.sample ?? types[f.type].sample]),
  );
  return many ? [item] : item;
}
export function jsonProblem(text: string) {
  if (!text.trim()) return "Paste an example object or list.";
  if (text.includes("{{"))
    return "Remove double opening braces so they aren’t treated as prompt variables.";
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || !Object.keys(value).length)
      return "Use a nonempty JSON object or list.";
    return "";
  } catch {
    return "Check your JSON. Use double quotes around field names and remove any trailing comma.";
  }
}

export const intro =
  "Return only valid JSON. Use this structure and value types instead of any other requested formatting:";
const ending =
  "Replace the sample values with your answer. Include every field. Do not add Markdown or commentary.";
export function outputRange(source: string) {
  const blocks = parsePrompt(source).blocks;
  const index = blocks.findIndex((b) =>
    /^(output( format)?|format)$/i.test(b.title),
  );
  if (index < 0) return null;
  const start = blocks[index].start;
  const end = blocks[index + 1]?.start ?? source.length;
  const body = source.slice(start, end).trimEnd();
  const marker = body.indexOf(intro + "\n");
  const stop = body.indexOf("\n" + ending, marker);
  const managed =
    marker >= 0 && stop >= 0
      ? {
          start: start + marker,
          end: start + stop + 1 + ending.length,
          example: body.slice(marker + intro.length + 1, stop),
        }
      : null;
  return { start, end: start + body.length, managed };
}
export function updateOutput(source: string, example: string | null) {
  const range = outputRange(source);
  const current = range?.managed;
  if (example === null) {
    if (!range || !current) return source;
    const before = source.slice(0, current.start).trimEnd();
    const after = source.slice(current.end);
    if (before.slice(range.start) === "Output:" && !after.trim())
      return source.slice(0, range.start).trimEnd();
    return before + after;
  }
  if (jsonProblem(example)) throw new Error("Invalid JSON example");
  const block = [
    intro,
    JSON.stringify(JSON.parse(example), null, 2),
    ending,
  ].join("\n");
  if (current)
    return source.slice(0, current.start) + block + source.slice(current.end);
  if (range)
    return source.slice(0, range.end) + "\n" + block + source.slice(range.end);
  return [source.trimEnd(), "Output:\n" + block].filter(Boolean).join("\n\n");
}
