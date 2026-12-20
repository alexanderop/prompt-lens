import { splitPrompt, type parsePrompt } from "./prompt.ts";

export type Access = "edit" | "variables" | "locked";
export type View = "full" | "sections" | "fill";
type Blocks = ReturnType<typeof parsePrompt>["blocks"];

// Preserve the original heading, inline spacing and separator outside the field.
export function sectionRanges(source: string, blocks: Blocks) {
  return blocks.map((block, i) => {
    const end = blocks[i + 1]?.start ?? source.length;
    const from = block.bodyStart;
    const body = source.slice(from, end);
    const to =
      end - (blocks[i + 1] ? (body.match(/\n{1,2}$/)?.[0].length ?? 0) : 0);
    const names = [
      ...new Set(
        block.lines.flatMap((line) =>
          line.flatMap((token) => (token.key ? [token.key] : [])),
        ),
      ),
    ];
    return {
      title: block.title,
      from,
      to,
      text: source.slice(from, to),
      names,
      needsBreak: !!block.title && source[from - 1] !== "\n" && from === end,
      needsSeparator: !!blocks[i + 1] && to === end,
    };
  });
}
export type Part = ReturnType<typeof sectionRanges>[number];
export function replaceSection(
  source: string,
  parts: Part[],
  index: number,
  text: string,
) {
  const part = parts[index];
  if (text === part.text) return source;
  const next =
    source.slice(0, part.from) +
    (part.needsBreak && text ? "\n" : "") +
    text +
    (part.needsSeparator ? "\n" : "") +
    source.slice(part.to);
  const blocks = splitPrompt(next);
  if (
    blocks.length !== parts.length ||
    blocks.some((b, i) => b.title !== parts[i].title)
  )
    return null;
  return next;
}

export function lockedNames(parts: Part[], access: Access[]) {
  return new Set(
    parts.flatMap((part, i) => (access[i] === "locked" ? part.names : [])),
  );
}

const prefix = "prompt-lens:v2\n";
export function encodeTemplate(text: string, access: Access[]) {
  return prefix + JSON.stringify({ text, access });
}
export function decodeTemplate(raw: string): {
  text: string;
  access: Access[];
} {
  if (raw.startsWith(prefix)) {
    try {
      const data = JSON.parse(raw.slice(prefix.length));
      if (
        typeof data?.text === "string" &&
        Array.isArray(data.access) &&
        data.access.every(
          (x: unknown) => x === "edit" || x === "locked" || x === "variables",
        ) &&
        (!data.access.length ||
          data.access.length === splitPrompt(data.text).length)
      )
        return { text: data.text, access: data.access };
    } catch {
      /* An older plain-text draft may start with the marker. */
    }
  }
  return { text: raw, access: [] };
}
