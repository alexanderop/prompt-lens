import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePrompt, fill } from "./prompt.ts";

test("repeated variables share one field and values stay literal", () => {
  const source = "Task: {{ city }} and {{city}} for {{budget}}";
  assert.deepEqual(parsePrompt(source).names, ["city", "budget"]);
  assert.equal(
    fill(source, new Map([["city", "$& {{budget}}"]])),
    "Task: $& {{budget}} and $& {{budget}} for {{budget}}",
  );
});
test("inline headings, markdown and plain text keep their content", () => {
  const source = "Intro\n# Audience\nEveryone\nRules: Never exceed 50 words.";
  const { blocks } = parsePrompt(source);
  assert.deepEqual(
    blocks.map((b) => b.title),
    ["", "Audience", "Rules"],
  );
  const tokens = blocks.at(-1).lines[0];
  assert.equal(
    tokens.map((t) => t.content).join(""),
    " Never exceed 50 words.",
  );
  assert.equal(tokens.find((t) => t.content === "Never").kind, "limit");
  assert.equal(tokens.find((t) => t.content === "50 words").kind, "amount");
});

import { examples } from "./examples.ts";
test("every example has matching sample values and copies without placeholders", () => {
  for (const { title, text, defaults } of examples) {
    assert.deepEqual(
      parsePrompt(text).names.sort(),
      Object.keys(defaults).sort(),
      title,
    );
    assert.doesNotMatch(
      fill(text, new Map(Object.entries(defaults))),
      /{{|}}/,
      title,
    );
  }
});

import { matchingValues,replaceValues } from "./prompt.ts";
test("reusing a selection preserves longer words and existing placeholder names",()=>{
 const text="Mira, Miranda, {{Mira}} and Mira.";
 const matches=matchingValues(text,"Mira");
 assert.deepEqual(matches,[0,28]);
 const template=replaceValues(text,matches,4,"client");
 assert.equal(template,"{{client}}, Miranda, {{Mira}} and {{client}}.");
 assert.equal(fill(template,new Map([["client","Mira"]])),text);
});
