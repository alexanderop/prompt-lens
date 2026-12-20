<script setup lang="ts">
import { t, language } from "@/locale";
import { computed, ref, watch } from "vue";
import { Sparkles, Copy, ArrowLeft, LoaderCircle } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { generate, handoff, issue, listModels } from "./agent";

import {
  targets as englishTargets,
  germanTargets,
  targetIds,
  reviewed,
  type Target,
} from "./targets";
const targets = computed(() =>
  language.value === "de" ? germanTargets : englishTargets,
);
const props = defineProps<{
  hasDraft: boolean;
  protectedDraft: boolean;
  current: string;
  templateTarget: Target;
}>();
const target = ref<Target>(props.templateTarget);
watch(
  () => props.templateTarget,
  (next) => {
    if (!reviewing.value) target.value = next;
  },
);
const profile = computed(() => targets.value[target.value]);
function useDraft() {
  material.value = props.current;
  if (!goal.value.trim())
    goal.value = t(
      "Improve this existing prompt. Preserve its purpose, language, facts, constraints and all {{variables}}. Return the revised prompt without carrying out the task.",
      "Verbessere diesen Prompt. Behalte Ziel, Fakten, Vorgaben und alle {{Variablen}} bei. Gib den überarbeiteten Prompt auf Deutsch zurück, ohne die Aufgabe auszuführen.",
    );
}
const emit = defineEmits<{ apply: [text: string] }>();
const open = ref(false),
  reviewing = ref(false),
  local = ref(false);
const material = ref(""),
  goal = ref(""),
  result = ref(""),
  error = ref("");
const models = ref<string[]>([]),
  model = ref("");
const copied = ref(false),
  busy = ref(false);
const task = computed(() =>
  handoff(goal.value, material.value, target.value, language.value),
);
const unchanged = computed(
  () => !!result.value.trim() && result.value.trim() === material.value.trim(),
);
const problem = computed(() => issue(result.value, language.value));
const tooLong = computed(
  () => goal.value.length + material.value.length > 6000,
);
let controller: AbortController | undefined;
function cancel() {
  controller?.abort();
  controller = undefined;
  busy.value = false;
  error.value = "";
}
function close(value: boolean) {
  open.value = value;
  if (!value) cancel();
}
async function copyBrief() {
  error.value = "";
  try {
    await navigator.clipboard.writeText(task.value);
    result.value = "";
    copied.value = true;
    reviewing.value = true;
  } catch {
    error.value = t(
      "Copy was blocked. Open the instructions below, select the text and copy it manually.",
      "Kopieren blockiert. Öffne die Anweisungen unten, markiere den Text und kopiere ihn manuell.",
    );
  }
}
async function run(connect: boolean) {
  cancel();
  const request = new AbortController();
  controller = request;
  busy.value = true;
  const timer = setTimeout(() => request.abort(), connect ? 8000 : 180000);
  try {
    if (connect) {
      const choices = await listModels(request.signal);
      if (controller !== request) return;
      models.value = choices;
      model.value = choices[0] ?? "";
      if (!model.value)
        error.value = t(
          "No installed local models found. Install a model in Ollama, then reconnect.",
          "Keine lokalen Modelle gefunden. Installiere ein Modell in Ollama und verbinde dich erneut.",
        );
    } else {
      const draft = await generate(
        model.value,
        goal.value,
        material.value,
        request.signal,
        target.value,
        language.value,
      );
      if (controller !== request) return;
      result.value = draft;
      reviewing.value = true;
    }
  } catch {
    if (controller === request)
      error.value = connect
        ? t(
            "Couldn’t reach Ollama. Check the setup below or use Copy to agent.",
            "Ollama ist nicht erreichbar. Prüfe die Einrichtung oder kopiere die Anweisungen für deinen Agenten.",
          )
        : t(
            "Generation failed or timed out. Try again with a shorter input or use Copy to agent.",
            "Erstellung fehlgeschlagen oder Zeit überschritten. Kürze die Eingabe oder kopiere die Anweisungen.",
          );
  } finally {
    clearTimeout(timer);
    if (controller === request) {
      busy.value = false;
      controller = undefined;
    }
  }
}
function clear() {
  cancel();
  goal.value = material.value = result.value = "";
  copied.value = reviewing.value = false;
}
function apply() {
  if (problem.value || props.protectedDraft) return;
  emit("apply", result.value.trim());
  clear();
  close(false);
}
</script>
<template>
  <Dialog :open="open" @update:open="close">
    <DialogTrigger as-child
      ><Button variant="outline" size="sm"
        ><Sparkles />{{ t("Build with AI", "Mit KI erstellen") }}</Button
      ></DialogTrigger
    >
    <DialogContent class="builder sm:max-w-xl max-h-[92dvh] overflow-y-auto">
      <DialogTitle>{{
        reviewing
          ? t("Review your prompt", "Prompt prüfen")
          : t("Build a prompt with AI", "Prompt mit KI erstellen")
      }}</DialogTitle>
      <DialogDescription>{{
        reviewing
          ? t(
              "Check names, dates and limits against your notes before using this draft.",
              "Vergleiche Namen, Termine und Grenzen mit deinen Notizen, bevor du den Entwurf verwendest.",
            )
          : t(
              "Choose where you’ll use the prompt. Your agent writes the draft.",
              "Wähle das Zielmodell. Dein Agent schreibt den Entwurf.",
            )
      }}</DialogDescription>
      <template v-if="!reviewing">
        <div class="target">
          <div class="flex flex-wrap gap-2 items-center justify-between">
            <span id="target-label" class="text-sm font-semibold">{{
              t("Optimize for", "Optimieren für")
            }}</span>
            <Select v-model="target" :disabled="busy">
              <SelectTrigger
                aria-labelledby="target-label"
                aria-describedby="target-hint"
                class="w-48 max-w-full"
                ><SelectValue
              /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="id in targetIds" :key="id" :value="id">{{
                  targets[id].label
                }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p id="target-hint" aria-live="polite">{{ profile.hint }}</p>
          <details v-if="profile.url">
            <summary>{{ t("How this works", "So funktioniert es") }}</summary>
            <p>{{ profile.guidance }}</p>
            <p>
              {{
                t(
                  "This changes the instructions given to your agent. Choose the actual model in Claude separately.",
                  "Damit änderst du die Anweisungen für deinen Agenten. Das Modell selbst wählst du in Claude aus.",
                )
              }}
            </p>
            <p>
              {{ t("Guidance reviewed " + reviewed, "Stand 20. Dez. 2026") }} ·
              <a
                :href="profile.url"
                target="_blank"
                rel="noopener noreferrer"
                >{{ t("Model guide", "Modellleitfaden") }}</a
              >
              ·
              <a
                href="https://code.claude.com/docs/en/best-practices"
                target="_blank"
                rel="noopener noreferrer"
                >Claude Code</a
              >
            </p>
          </details>
        </div>
        <Button
          v-if="current.trim() && !material"
          :disabled="busy"
          variant="outline"
          size="sm"
          @click="useDraft"
          >{{ t("Use current prompt", "Aktuellen Prompt verwenden") }}</Button
        >
        <label
          >{{ t("What do you need?", "Was brauchst du?")
          }}<Textarea
            v-model="goal"
            :disabled="busy"
            rows="2"
            :placeholder="
              t(
                'Write a short update for parents. Keep it under 80 words.',
                'Schreibe eine kurze Nachricht für Eltern mit weniger als 80 Wörtern.',
              )
            "
        /></label>
        <label
          >{{ t("Source material (optional)", "Ausgangsmaterial (optional)")
          }}<Textarea
            v-model="material"
            :disabled="busy"
            rows="3"
            :placeholder="
              t(
                'Paste an email, notes or a rough draft here…',
                'Füge hier eine E-Mail, Notizen oder einen Entwurf ein …',
              )
            "
        /></label>
        <div class="switcher">
          <Button
            v-for="choice in [false, true]"
            :key="String(choice)"
            :disabled="busy"
            :aria-pressed="local === choice"
            variant="ghost"
            size="sm"
            @click="
              local = choice;
              error = '';
            "
            >{{
              choice
                ? t("Local Ollama", "Ollama lokal")
                : t("Copy to agent", "Für Agenten")
            }}</Button
          >
        </div>
        <template v-if="local">
          <p>
            {{
              t(
                "Connect to Ollama on this device. Only Generate sends the two fields above to the selected model.",
                "Verbinde dich mit Ollama auf diesem Gerät. Erst beim Erstellen des Prompts werden die beiden Felder an das gewählte Modell gesendet.",
              )
            }}
          </p>
          <Select v-if="models.length" v-model="model" :disabled="busy"
            ><SelectTrigger
              class="w-full"
              :aria-label="t('Local model', 'Lokales Modell')"
              ><SelectValue /></SelectTrigger
            ><SelectContent
              ><SelectItem v-for="item in models" :key="item" :value="item">{{
                item
              }}</SelectItem></SelectContent
            ></Select
          >
          <p v-if="tooLong" role="alert">
            {{
              t(
                "Shorten the two fields to 6,000 characters total or use Copy to agent.",
                "Kürze beide Felder auf insgesamt 6.000 Zeichen oder kopiere die Anweisungen für deinen Agenten.",
              )
            }}
          </p>
          <Button v-if="busy" variant="outline" @click="cancel"
            ><LoaderCircle class="animate-spin" />{{
              t(model ? "Cancel generation" : "Cancel connection", "Abbrechen")
            }}</Button
          >
          <Button v-else-if="!model" @click="run(true)">{{
            t("Connect to Ollama", "Mit Ollama verbinden")
          }}</Button>
          <Button v-else :disabled="!goal.trim() || tooLong" @click="run(false)"
            ><Sparkles />{{ t("Generate prompt", "Prompt erstellen") }}</Button
          >
          <details :open="!!error">
            <summary>{{ t("Ollama setup", "Ollama einrichten") }}</summary>
            <p>
              {{
                t(
                  "Run Ollama with a downloaded model and allow local network access in your browser. If Ollama is already running, quit it before starting this command in a macOS or Linux terminal.",
                  "Nutze Ollama mit einem heruntergeladenen Modell und erlaube dem Browser den Zugriff auf das lokale Netzwerk. Beende Ollama, falls es läuft, und starte es mit diesem Befehl im Terminal unter macOS oder Linux.",
                )
              }}
            </p>
            <code
              >OLLAMA_NO_CLOUD=1 OLLAMA_ORIGINS=https://alexanderop.github.io
              ollama serve</code
            >
            <p>
              {{
                t(
                  "This allows pages on alexanderop.github.io to access Ollama while the command runs. Stop it with Ctrl+C. You can also use Copy to agent without changing settings.",
                  "Solange der Befehl läuft, können Seiten auf alexanderop.github.io auf Ollama zugreifen. Beende ihn mit Strg+C. Du kannst die Anweisungen auch ohne Änderungen an deinen Einstellungen kopieren.",
                )
              }}
            </p>
          </details>
        </template>
        <template v-else>
          <p>
            {{
              t(
                "Copy instructions and both fields into your preferred agent, then paste its reply here. Check where your agent sends data before sharing sensitive notes.",
                "Kopiere die Anweisungen und beide Felder in deinen Agenten. Füge seine Antwort hier ein. Prüfe vorab, wohin dein Agent sensible Daten sendet.",
              )
            }}
          </p>
          <Button :disabled="!goal.trim()" @click="copyBrief"
            ><Copy />{{
              t("Copy instructions", "Anweisungen kopieren")
            }}</Button
          >
          <details>
            <summary>
              {{ t("Preview instructions", "Anweisungen ansehen") }}
            </summary>
            <pre>{{ task }}</pre>
          </details>
          <Button
            variant="outline"
            @click="
              reviewing = true;
              copied = false;
              error = '';
            "
            >{{
              t("Paste an existing reply", "Vorhandene Antwort einfügen")
            }}</Button
          >
        </template>
      </template>
      <template v-else>
        <p v-if="target !== 'general'" class="target">
          {{ t("Target", "Zielmodell") }} · {{ profile.label }}.
          {{ profile.hint }}
        </p>
        <p v-if="copied" role="status">
          {{
            t(
              "Instructions copied. Paste them into your agent, then bring its reply back here.",
              "Anweisungen kopiert. Füge sie in deinen Agenten ein und kopiere seine Antwort hierher.",
            )
          }}
        </p>
        <label
          >{{ t("Agent reply", "Antwort des Agenten")
          }}<Textarea
            v-model="result"
            rows="10"
            :placeholder="
              t(
                'Paste the five sections here…',
                'Füge hier die fünf Abschnitte ein …',
              )
            "
        /></label>
        <p :role="result.trim() && problem ? 'alert' : undefined">
          {{
            result.trim() && problem
              ? problem
              : t(
                  "Role · Context · Task · Rules · Output",
                  "Rolle · Kontext · Aufgabe · Regeln · Ausgabe",
                )
          }}
        </p>
        <p v-if="unchanged" role="status" class="target">
          {{
            t(
              "The reply matches your source. Go back and specify what to improve, or close to keep your current draft.",
              "Die Antwort entspricht deiner Vorlage. Gehe zurück und beschreibe die gewünschte Änderung genauer oder schließe das Fenster, um deinen Entwurf zu behalten.",
            )
          }}
        </p>
        <p v-if="protectedDraft" role="alert">
          {{
            t(
              "Unlock the sections in My prompt before replacing it.",
              "Entsperre die Abschnitte in „Mein Prompt“, bevor du ihn ersetzt.",
            )
          }}
        </p>
        <p v-else-if="hasDraft">
          {{
            t(
              "Applying this replaces “My prompt” and its field values. Saved templates and examples stay unchanged.",
              "Du ersetzt „Mein Prompt“ und die zugehörigen Eingaben. Gespeicherte Vorlagen und Beispiele bleiben erhalten.",
            )
          }}
        </p>
        <div class="flex flex-wrap justify-between gap-2">
          <Button
            variant="outline"
            @click="
              reviewing = false;
              copied = false;
            "
            ><ArrowLeft />{{ t("Back", "Zurück") }}</Button
          >
          <Button :disabled="!!problem || protectedDraft" @click="apply">{{
            hasDraft
              ? t("Replace my prompt", "Prompt ersetzen")
              : t("Open in editor", "Im Editor öffnen")
          }}</Button>
        </div>
      </template>
      <p v-if="error" role="alert">{{ error }}</p>
      <button
        v-if="!busy && (goal || material || result)"
        class="text-xs underline justify-self-start"
        @click="clear"
      >
        {{ t("Clear builder", "Eingaben löschen") }}
      </button>
    </DialogContent>
  </Dialog>
</template>
<style scoped>
.target {
  display: grid;
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  background: light-dark(#f6f4ff, #2a2640);
}
.target details p {
  margin-top: 8px;
}
.target a {
  color: var(--purple);
  text-decoration: underline;
}
.builder {
  gap: 12px;
}

.builder > * {
  min-width: 0;
  overflow-wrap: anywhere;
}
.builder label {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.builder textarea {
  height: auto;
  min-height: 0;
  max-height: 36dvh;
  resize: vertical;
  font-family: inherit;
  font-weight: 400;
  font-size: 15px;
  line-height: 1.5;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 12px;
}
.builder p,
.builder details {
  font-size: 14px;
}
.switcher {
  display: flex;
  padding: 4px;
  background: light-dark(#f2f1f8, #131420);
  border-radius: 10px;
}
.switcher button {
  flex: 1;
}
.switcher [aria-pressed="true"] {
  background: var(--surface);
  color: var(--purple);
  box-shadow: 0 1px 4px #19162e1c;
}
summary {
  cursor: pointer;
  color: var(--purple);
  font-weight: 550;
}
pre,
code {
  display: block;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 24dvh;
  overflow: auto;
  padding: 10px;
  background: #8881;
  font-size: 13px;
  user-select: all;
}
@media (max-width: 480px) {
  .builder {
    padding: 16px;
  }
  .builder textarea {
    font-size: 16px;
  }
  .switcher button {
    padding-inline: 6px;
    font-size: 12px;
  }
}
</style>
