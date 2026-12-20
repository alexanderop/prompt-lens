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
  "Wochenende planen": {
    tage: ["Tag 1 · Titel, Fußweg und Kosten pro Person"],
    packliste: ["Bequeme Schuhe"],
  },
  "Schwierige E-Mail": { betreff: "Neuer Termin", nachricht: "Hallo Sam, …" },
  "Etwas Neues lernen": {
    tag: 1,
    übung: "Neue Technik ausprobieren",
    fortschritt: "Zwei Versuche vergleichen",
  },
  "Besprechung auswerten": {
    zusammenfassung: "Kurzfassung",
    aufgaben: ["Aufgabe · Person · Frist"],
    fragen: ["Wer druckt die Schilder?"],
  },
  "Abendessen planen": {
    einkaufsliste: ["2 Zwiebeln"],
    rezepte: ["Zubereitung und Reste"],
  },
  "Code prüfen": {
    eingabe: "Beispiel",
    erwartet: 100,
    tatsächlich: 90,
    korrektur: "Korrigierter Code",
    tests: ["Regressionstest"],
  },
  "Mein Prompt": {
    zusammenfassung: "Kurzfassung",
    schritte: ["Erster Schritt"],
  },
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
  return title === "Learn a new skill" || title === "Etwas Neues lernen"
    ? [item]
    : item;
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

export function fieldProblem(fields: Field[], lang: "en" | "de" = "en") {
  const names = fields.map((f) => f.name.trim());
  if (!names.length || names.includes(""))
    return lang === "de"
      ? "Gib jedem Feld einen Namen."
      : "Give each field a name.";
  if (new Set(names).size !== names.length)
    return lang === "de"
      ? "Jedes Feld braucht einen eigenen Namen."
      : "Each field needs a different name.";
  return "";
}
export function fromFields(
  fields: Field[],
  many: boolean,
  lang: "en" | "de" = "en",
) {
  const item = Object.fromEntries(
    fields.map((f) => [
      f.name.trim(),
      f.sample ??
        (lang === "de" && f.type === "text"
          ? "Beispiel"
          : lang === "de" && f.type === "list"
            ? ["Beispiel"]
            : types[f.type].sample),
    ]),
  );
  return many ? [item] : item;
}
export function jsonProblem(text: string, lang: "en" | "de" = "en") {
  if (!text.trim())
    return lang === "de"
      ? "Füge ein Beispielobjekt oder eine Liste ein."
      : "Paste an example object or list.";
  if (text.includes("{{"))
    return lang === "de"
      ? "Entferne doppelte öffnende geschweifte Klammern. Sie markieren Variablen."
      : "Remove double opening braces so they aren’t treated as prompt variables.";
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || !Object.keys(value).length)
      return lang === "de"
        ? "Verwende ein nicht leeres JSON-Objekt oder eine Liste."
        : "Use a nonempty JSON object or list.";
    return "";
  } catch {
    return lang === "de"
      ? "Prüfe das JSON. Setze Feldnamen in doppelte Anführungszeichen und entferne abschließende Kommas."
      : "Check your JSON. Use double quotes around field names and remove any trailing comma.";
  }
}

export const intro =
  "Return only valid JSON. Use this structure and value types instead of any other requested formatting:";
const ending =
  "Replace the sample values with your answer. Include every field. Do not add Markdown or commentary.";
const germanIntro =
  "Antworte ausschließlich mit gültigem JSON. Diese Struktur und Datentypen haben Vorrang vor anderen Formatvorgaben:";
const germanEnding =
  "Ersetze die Beispielwerte durch deine Antwort. Gib alle Felder an. Verzichte auf Markdown und Kommentare.";
export function outputRange(source: string) {
  const blocks = parsePrompt(source).blocks;
  const index = blocks.findIndex((b) =>
    /^(output( format)?|ausgabe(format)?|format)$/i.test(b.title),
  );
  if (index < 0) return null;
  const start = blocks[index].start;
  const end = blocks[index + 1]?.start ?? source.length;
  const body = source.slice(start, end).trimEnd();
  const [opening, closing] = body.includes(germanIntro + "\n")
    ? [germanIntro, germanEnding]
    : [intro, ending];
  const marker = body.indexOf(opening + "\n");
  const stop = body.indexOf("\n" + closing, marker);
  const managed =
    marker >= 0 && stop >= 0
      ? {
          start: start + marker,
          end: start + stop + 1 + closing.length,
          example: body.slice(marker + opening.length + 1, stop),
        }
      : null;
  return { start, end: start + body.length, managed };
}
export function updateOutput(
  source: string,
  example: string | null,
  lang: "en" | "de" = "en",
) {
  const range = outputRange(source);
  const current = range?.managed;
  if (example === null) {
    if (!range || !current) return source;
    const before = source.slice(0, current.start).trimEnd();
    const after = source.slice(current.end);
    if (/^(Output|Ausgabe):$/.test(before.slice(range.start)) && !after.trim())
      return source.slice(0, range.start).trimEnd();
    return before + after;
  }
  if (jsonProblem(example)) throw new Error("Invalid JSON example");
  const block = [
    lang === "de" ? germanIntro : intro,
    JSON.stringify(JSON.parse(example), null, 2),
    lang === "de" ? germanEnding : ending,
  ].join("\n");
  if (current)
    return source.slice(0, current.start) + block + source.slice(current.end);
  if (range)
    return source.slice(0, range.end) + "\n" + block + source.slice(range.end);
  return [
    source.trimEnd(),
    (lang === "de" ? "Ausgabe:\n" : "Output:\n") + block,
  ]
    .filter(Boolean)
    .join("\n\n");
}
