export const reviewed = "20 Dec 2026";
const docs =
  "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/";

export const targets = {
  general: {
    label: "Any model",
    hint: "Use the standard five sections without model-specific instructions.",
    guidance: "",
    url: "",
  },
  haiku: {
    label: "Claude Haiku 5.5",
    hint: "For focused tasks. Keep the request short and make the expected result easy to check.",
    guidance:
      "Use compact, direct instructions. Lead the Task with the action. For extraction or classification, specify the fields or allowed labels and how to handle missing information. For multi-part tasks, enumerate all required results so the model finishes every part. For code changes, specify a real check of the changed behavior and ask it to flag checks it could not run. Avoid blanket search instructions.",
    url: docs + "prompting-claude-haiku-5-5",
  },
  sonnet: {
    label: "Claude Sonnet 5.5",
    hint: "For work with several steps. Clarify what to finish, what to leave alone and how to verify it.",
    guidance:
      "Define the deliverable and boundaries of the work. For a multi-step task, name the required outcomes and distinguish them from optional suggestions. Say when to proceed independently and what missing decision genuinely needs clarification. For coding tasks, keep changes within the request, use supplied examples or tests to verify behavior, and avoid unrelated refactors.",
    url: docs + "prompting-claude-sonnet-5-5",
  },
  opus: {
    label: "Claude Opus 5.5",
    hint: "For complex decisions or longer projects. Explain the goal, evidence and criteria for success.",
    guidance:
      "State the goal and why it matters. Separate supplied evidence from instructions and surface material uncertainties. For decisions, name relevant trade-offs and what would justify a recommendation. For extended work, specify completion criteria and the requested final artifact without prescribing every step or asking for private reasoning. For simple tasks, keep the requested answer brief.",
    url: docs + "prompting-claude-opus-5-5",
  },
};
export type Target = keyof typeof targets;
export const targetIds = Object.keys(targets) as Target[];

export function adaptation(target: Target) {
  const profile = targets[target];
  if (!profile.guidance) return "";
  return `\n\nPrepare the prompt for ${profile.label}. Apply only relevant guidance. Preserve the user's explicit scope, format, language and constraints. Do not mention the target model or add unrelated tasks. ${profile.guidance}\nFor Claude Code tasks, include the relevant project context and a specific observable success check. Never invent file paths, commands or test results. Do not put runtime configuration or model-switch commands in the prompt.`;
}

export const germanTargets: typeof targets = {
  general: {
    ...targets.general,
    label: "Alle Modelle",
    hint: "Verwende die fünf Standardabschnitte ohne Vorgaben für ein bestimmtes Modell.",
  },
  haiku: {
    ...targets.haiku,
    hint: "Für klar begrenzte Aufgaben. Formuliere kurz und mache das Ergebnis leicht überprüfbar.",
    guidance:
      "Beginne die Aufgabe mit einer konkreten Handlung. Nenne beim Auslesen oder Einordnen die Felder oder zulässigen Kategorien und den Umgang mit fehlenden Angaben. Liste alle geforderten Ergebnisse auf. Fordere bei Codeänderungen eine konkrete Prüfung des Verhaltens und Hinweise auf nicht durchführbare Tests. Vermeide pauschale Suchaufträge.",
  },
  sonnet: {
    ...targets.sonnet,
    hint: "Für mehrere Schritte. Lege fest, was zu erledigen ist, was unverändert bleibt und wie das Ergebnis geprüft wird.",
    guidance:
      "Benenne Ergebnis und Grenzen der Aufgabe. Trenne Pflichtschritte von Vorschlägen. Erkläre, wann selbstständig weitergearbeitet werden kann und wann eine Entscheidung fehlt. Beschränke Codeänderungen auf den Auftrag und prüfe das Verhalten anhand vorhandener Beispiele oder Tests.",
  },
  opus: {
    ...targets.opus,
    hint: "Für komplexe Entscheidungen oder längere Projekte. Beschreibe Ziel, Belege und Erfolgskriterien.",
    guidance:
      "Erkläre das Ziel und seinen Zweck. Trenne Belege von Anweisungen. Benenne Unsicherheiten und relevante Abwägungen. Erkläre, was eine Empfehlung rechtfertigt. Definiere bei längeren Aufgaben Abschlusskriterien und Ergebnis, ohne jeden Schritt vorzuschreiben oder interne Gedankengänge anzufordern. Halte einfache Antworten kurz.",
  },
};
