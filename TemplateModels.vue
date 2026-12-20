<script setup lang="ts">
import { t, language } from "@/locale";
import { computed } from "vue";
import { Button } from "@/components/ui/button";
import {
  targets as englishTargets,
  germanTargets,
  targetIds,
  type Target,
} from "./targets";
import { parsePrompt, fill } from "./prompt";

const targets = computed(() =>
  language.value === "de" ? germanTargets : englishTargets,
);
const props = defineProps<{
  target: Target;
  original: string;
  current: string;
  values: Map<string, string>;
  custom: boolean;
}>();
defineEmits<{ choose: [target: Target] }>();
const notes = computed(() => ({
  general: t(
    "Choose a model to see how the task and output change.",
    "Wähle ein Modell und vergleiche Aufgabe und Ausgabe.",
  ),
  haiku: t(
    "Shorter instructions with an explicit answer format.",
    "Kurze Anweisungen mit festem Antwortformat.",
  ),
  sonnet: t(
    "Clear steps and a check that the result meets the requirements.",
    "Klare Schritte und eine Prüfung, ob das Ergebnis die Vorgaben erfüllt.",
  ),
  opus: t(
    "More context for decisions and trade-offs.",
    "Mehr Kontext für Entscheidungen und Abwägungen.",
  ),
}));
function parts(text: string) {
  const blocks = parsePrompt(text).blocks;
  return blocks.map((block, i) => ({
    name: block.title || "Introduction",
    body: text.slice(block.start, blocks[i + 1]?.start).trim(),
  }));
}
const changes = computed(() => {
  const original = parts(props.original),
    current = parts(props.current);
  const sameStructure =
    original.length === current.length &&
    original.every((part, i) => part.name === current[i].name);
  if (!sameStructure)
    return [
      { name: "Full prompt", before: props.original, after: props.current },
    ];
  return original.flatMap((part, i) =>
    part.body === current[i].body
      ? []
      : [{ name: part.name, before: part.body, after: current[i].body }],
  );
});
</script>
<template>
  <div class="models">
    <div
      class="choices"
      role="group"
      :aria-label="t('Template model', 'Modell für die Vorlage')"
    >
      <Button
        v-for="id in targetIds"
        :key="id"
        variant="ghost"
        size="sm"
        :aria-pressed="target === id"
        :aria-label="targets[id].label"
        @click="$emit('choose', id)"
        >{{
          id === "general"
            ? t("Any model", "Alle Modelle")
            : targets[id].label.split(" ")[1]
        }}</Button
      >
    </div>
    <p aria-live="polite" class="note">
      <strong v-if="target !== 'general'">{{ targets[target].label }} · </strong
      >{{
        custom
          ? t(
              "Use Build with AI to adapt your own draft to this model.",
              "Passe deinen Entwurf mit „Mit KI erstellen“ an dieses Modell an.",
            )
          : notes[target]
      }}
    </p>
    <details v-if="target !== 'general' && !custom">
      <summary>{{ t("Compare wording", "Texte vergleichen") }}</summary>
      <p v-if="!changes.length">
        {{
          t(
            "This draft matches the original example.",
            "Dieser Entwurf entspricht dem ursprünglichen Beispiel.",
          )
        }}
      </p>
      <div v-for="(change, index) in changes" :key="index" class="pair">
        <div>
          <strong>{{ t("Original example", "Original") }}</strong>
          <p>{{ fill(change.before, values) }}</p>
        </div>
        <div>
          <strong
            >{{ targets[target].label }} {{ t("draft", "Entwurf") }}</strong
          >
          <p>{{ fill(change.after, values) }}</p>
        </div>
      </div>
    </details>
  </div>
</template>
<style scoped>
.models {
  display: flex;
  align-items: center;
  gap: 10px 16px;
  flex-wrap: wrap;
  margin: 0 0 14px;
  font-size: 14px;
}
.choices {
  display: flex;
  background: var(--surface);
  padding: 3px;
  border: 1px solid var(--border);
  border-radius: 11px;
}
.choices button {
  transition: none;
  flex: 1;
  padding: 0 14px;
  font-size: 13px;
}
.choices [aria-pressed="true"] {
  color: white;
  background: #6643d7;
}
.note {
  flex: 1;
  min-width: min(100%, 260px);
  color: light-dark(#56566d, #c4c6de);
}
.note strong,
summary,
.pair strong {
  color: var(--purple);
}
summary {
  cursor: pointer;
  font-weight: 600;
}
details[open] {
  width: 100%;
}
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 10px;
}
.pair div {
  padding: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
}
.pair div + div {
  background: light-dark(#f0edff, #2c2841);
}
.pair p {
  margin-top: 5px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
@media (max-width: 700px) {
  .choices {
    width: 100%;
  }
  .choices button {
    padding: 0 4px;
    font-size: 12px;
  }
  .pair {
    grid-template-columns: 1fr;
  }
  .models {
    font-size: 13px;
    gap: 8px;
  }
}
</style>
