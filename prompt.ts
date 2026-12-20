import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

const rules = {
  variable: String.raw`\{\{\s*[^{}\s][^{}]*?\}\}`,
  limit: String.raw`\b(?:niemals|nie|immer|vermeide|muss|darf nicht|nicht|nur|mindestens|höchstens|maximal|unter|genau|never|always|avoid|must(?: not)?|do not|only|at least|at most|no more than|under|exactly)\b`,
  amount: String.raw`[$€£]?\b\d+(?:[.,]\d+)?(?:[- ](?:Wochen?|Monat(?:e|en)?|Tag(?:e|en)?|Stunden?|Minuten?|Wörter(?:n)?|Seiten?|Sätze|Prozent|Euro|Uhr|weeks?|months?|days?|hours?|minutes?|words?|items?|pages?|sentences?))?\b`,
};
const accents = { limit: "#AC510D", amount: "#007568" };
const highlighter = createHighlighterCoreSync({
  engine: createJavaScriptRegexEngine(),
  langs: [
    {
      repository: {},
      name: "prompt",
      scopeName: "text.prompt",
      patterns: Object.entries(rules).map(([name, match]) => ({
        name: "prompt." + name,
        match: "(?i:" + match + ")",
      })),
    },
  ],
  themes: [
    {
      name: "lens",
      type: "light",
      settings: [
        { settings: { foreground: "#303244", background: "#ffffff" } },
        { scope: "prompt.variable", settings: { foreground: "#6840C4" } },
        { scope: "prompt.limit", settings: { foreground: accents.limit } },
        { scope: "prompt.amount", settings: { foreground: accents.amount } },
      ],
    },
  ],
});

export const headings = [
  "Role",
  "Context",
  "Task",
  "Rules",
  "Output",
  "Examples",
];
const germanTitles: Record<string, string> = {
  Role: "Rolle",
  Context: "Kontext",
  Task: "Aufgabe",
  Rules: "Regeln",
  Output: "Ausgabe",
  Examples: "Beispiele",
};
export function germanHeading(title: string) {
  return germanTitles[title] ?? title;
}
export function canonical(title: string) {
  const key = title.toLowerCase();
  return (
    Object.entries(germanTitles)
      .find(([, de]) => de.toLowerCase() === key)?.[0]
      .toLowerCase() ?? (key === "ausgabeformat" ? "output" : key)
  );
}
const label =
  /^(rolle|kontext|aufgabe|regeln?|ausgabe(?:format)?|beispiele?|ton|zielgruppe|eingabe|ziel|hintergrund|anforderungen|role|context|background|task|goal|instructions?|rules?|constraints?|requirements?|output(?: format)?|format|examples?|tone|audience|input)\s*(?::|$)/i;
const markdown = /^#{1,6}\s+(.+?)\s*$/;

export function splitPrompt(source: string) {
  const sections: {
    title: string;
    start: number;
    bodyStart: number;
    lines: { text: string; start: number }[];
  }[] = [];
  let offset = 0;
  for (const line of source.split("\n")) {
    const heading = markdown.exec(line) ?? label.exec(line);
    if (heading || !sections.length) {
      const prefix = heading?.[0].length ?? 0;
      const rest = line.slice(prefix);
      const bodyStart = !heading
        ? offset
        : rest.trim()
          ? offset + prefix + rest.length - rest.trimStart().length
          : Math.min(source.length, offset + line.length + 1);
      sections.push({
        title: heading?.[1] ?? "",
        start: offset,
        bodyStart,
        lines: [],
      });
    }
    const prefix = heading?.[0].length ?? 0;
    const text = line.slice(prefix);
    if (!heading || text.trim())
      sections.at(-1)!.lines.push({ text, start: offset + prefix });
    offset += line.length + 1;
  }
  return sections.filter((s) => s.title || s.lines.some((l) => l.text.trim()));
}
export function parsePrompt(source: string) {
  const names = new Set<string>();
  const blocks = splitPrompt(source).map((s) => {
    const { tokens } = highlighter.codeToTokens(
      s.lines.map((l) => l.text).join("\n"),
      { lang: "prompt", theme: "lens" },
    );
    return {
      ...s,
      lines: s.lines.map((line, i) =>
        tokens[i].map((token) => {
          const key = token.content.match(/^\{\{([^{}]+)\}\}$/)?.[1].trim();
          if (key) names.add(key);
          const kind =
            token.color === accents.limit
              ? "limit"
              : token.color === accents.amount
                ? "amount"
                : undefined;
          return { ...token, key, kind };
        }),
      ),
    };
  });
  return { blocks, names: [...names] };
}

export function fill(source: string, values: Map<string, string>) {
  return source.replace(
    new RegExp(rules.variable, "g"),
    (raw) => values.get(raw.slice(2, -2).trim()) || raw,
  );
}

export function matchingValues(text: string, value: string) {
  if (!value) return [];
  const matches: number[] = [];
  const word = /[\p{L}\p{M}\p{N}_]/u;
  const slots = [...text.matchAll(new RegExp(rules.variable, "g"))];
  for (
    let i = text.indexOf(value);
    i !== -1;
    i = text.indexOf(value, i + value.length)
  ) {
    const end = i + value.length;
    if (word.test(text[i - 1] ?? "") || word.test(text[end] ?? "")) continue;
    if (
      slots.some((slot) => i < slot.index + slot[0].length && end > slot.index)
    )
      continue;
    matches.push(i);
  }
  return matches;
}

export function replaceValues(
  text: string,
  positions: number[],
  length: number,
  label: string,
) {
  const marker = "{{" + label + "}}";
  return positions.reduceRight(
    (s, index) => s.slice(0, index) + marker + s.slice(index + length),
    text,
  );
}
