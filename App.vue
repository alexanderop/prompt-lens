<script setup lang="ts">
import { t, language, toggleLanguage, prompts } from "@/locale";
import { computed, ref, nextTick, watch } from "vue";
import {
  Layers,
  Languages,
  Sun,
  Moon,
  Copy,
  RotateCcw,
  Plus,
  Braces,
  PenLine,
  ScanEye,
  UserRound,
  BookOpen,
  Target,
  ListChecks,
  LayoutList,
  Heading,
  ArrowUpRight,
  Check,
  LockKeyhole,
  Save,
  Lightbulb,
} from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import SectionEditor from "./SectionEditor.vue";
import {
  sectionRanges,
  lockedNames,
  encodeTemplate,
  decodeTemplate,
  type Access,
  type View,
} from "./sections";
import JsonOutput from "./JsonOutput.vue";
import AgentBuilder from "./AgentBuilder.vue";
import TemplateModels from "./TemplateModels.vue";
import { templateText } from "./variants";
import { targets, type Target as ModelTarget } from "./targets";
import ExamplePicker from "./ExamplePicker.vue";
import { prompts as english, ownIndex } from "./examples";
import {
  parsePrompt,
  canonical,
  germanHeading,
  headings,
  fill,
  matchingValues,
  replaceValues,
} from "./prompt";

import { germanPrompts } from "./german";
const dark = ref(document.documentElement.dataset.theme === "dark");
function toggleTheme() {
  dark.value = !dark.value;
  const theme = dark.value ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("prompt-lens-theme", theme);
  } catch {
    // The current tab still uses the selected theme.
  }
}

const storageKey = "prompt-lens-template";
const saved = ref("");
const savedAccess = ref<Access[]>([]);
const permissions = ref(new Map<string, Access[]>());
const snapshots = ref(new Map<string, Map<string, string>>());
const storageError = ref("");
try {
  const restored = decodeTemplate(localStorage.getItem(storageKey) ?? "");
  saved.value = restored.text;
  savedAccess.value = restored.access;
  if (restored.access.length) permissions.value.set("own", restored.access);
} catch {
  storageError.value = t(
    "Browser storage unavailable. Copy your prompt before leaving.",
    "Browserspeicher nicht verfügbar. Kopiere deinen Prompt vor dem Verlassen.",
  );
}
const selected = ref(saved.value ? ownIndex : 0);
const model = ref<ModelTarget>("general");
const variantDrafts = ref(new Map<string, string>());
const activeModel = computed(() =>
  selected.value === ownIndex ? "general" : model.value,
);
const draftKey = computed(
  () => language.value + "-" + selected.value + "-" + activeModel.value,
);
const original = computed(() =>
  templateText(prompts.value[selected.value], activeModel.value),
);
const makeDrafts = (prompts: typeof english) =>
  prompts.map((example) => ({
    source: example.text,
    values: new Map(Object.entries(example.defaults)),
  }));
// Examples have independent edits per language. The personal draft is shared.
const localizedDrafts = ref({
  en: makeDrafts(english),
  de: makeDrafts(germanPrompts),
});
localizedDrafts.value.de[ownIndex] = localizedDrafts.value.en[ownIndex];
const drafts = computed(() => localizedDrafts.value[language.value]);
if (saved.value) drafts.value[ownIndex].source = saved.value;
function saveTemplate(text: string) {
  try {
    if (text)
      localStorage.setItem(storageKey, encodeTemplate(text, access.value));
    else localStorage.removeItem(storageKey);
    saved.value = text;
    savedAccess.value = text ? [...access.value] : [];
    storageError.value = "";
    dialogOpen.value = false;
  } catch {
    storageError.value = t(
      "Could not update browser storage. Your draft is still here.",
      "Speichern fehlgeschlagen. Dein Entwurf ist noch da.",
    );
  }
}
const source = computed({
  get: () =>
    activeModel.value === "general"
      ? drafts.value[selected.value].source
      : (variantDrafts.value.get(draftKey.value) ?? original.value),
  set: (text: string) => {
    if (activeModel.value === "general")
      drafts.value[selected.value].source = text;
    else variantDrafts.value.set(draftKey.value, text);
  },
});
const identity = computed(() =>
  selected.value === ownIndex ? "own" : draftKey.value,
);
const access = computed(() => permissions.value.get(identity.value) ?? []);
const protectedDraft = computed(() => access.value.length > 0);
const unchanged = computed(
  () =>
    saved.value === source.value &&
    savedAccess.value.join() === access.value.join(),
);
const values = computed(
  () =>
    snapshots.value.get(identity.value) ?? drafts.value[selected.value].values,
);
const view = ref<View>(savedAccess.value.length ? "fill" : "full");
const active = ref(0);
const views = computed(
  () =>
    [
      { id: "full", title: t("Full prompt", "Gesamttext") },
      { id: "sections", title: t("Sections", "Abschnitte") },
      { id: "fill", title: t("Fill in", "Ausfüllen") },
    ] as const,
);
watch(identity, () => {
  active.value = 0;
  view.value = protectedDraft.value ? "fill" : "full";
});
function protect(next: Access[]) {
  if (next.some((a) => a !== "edit")) {
    permissions.value.set(identity.value, next);
    // Other model versions share defaults. Freeze this draft's values independently.
    if (!snapshots.value.has(identity.value))
      snapshots.value.set(identity.value, new Map(values.value));
  } else {
    permissions.value.delete(identity.value);
    const snapshot = snapshots.value.get(identity.value);
    if (snapshot) {
      drafts.value[selected.value].values = snapshot;
      snapshots.value.delete(identity.value);
    }
  }
}
function selectView(next: View) {
  view.value = next;
  if (next === "sections")
    focusSection(Math.min(active.value, parts.value.length - 1));
}
async function focusSection(index: number, fromPreview = false) {
  active.value = index;
  view.value = "sections";
  await nextTick();
  const target = preview.value?.querySelector<HTMLElement>("article.focused");
  if (target && preview.value)
    preview.value.scrollTop +=
      target.getBoundingClientRect().top -
      preview.value.getBoundingClientRect().top -
      18;
  const field = document.getElementById("part-" + index);
  if (fromPreview) field?.focus();
}

const parsed = computed(() => parsePrompt(source.value));
const parts = computed(() => sectionRanges(source.value, parsed.value.blocks));
const fixed = computed(() => lockedNames(parts.value, access.value));
const available = computed(() =>
  parsed.value.names.filter((key) => !fixed.value.has(key)),
);
function showField(key: string) {
  if (fixed.value.has(key)) {
    focusSection(
      parts.value.findIndex(
        (part, i) => access.value[i] === "locked" && part.names.includes(key),
      ),
      true,
    );
  } else fields.get(key)?.focus();
}
const output = computed(() => fill(source.value, values.value));
const editor = ref<InstanceType<typeof Textarea>>();
const dialogOpen = ref(false);
const mode = ref<"section" | "variable" | "reset" | "save">("section");
const name = ref("");
const status = ref("");
const copyLabel = computed(() =>
  status.value === "Copied"
    ? t("Copied", "Kopiert")
    : status.value
      ? t("Copy blocked", "Kopieren blockiert")
      : t("Copy prompt", "Kopieren"),
);
let timer: number;
function register(key: string, el: unknown) {
  if (
    el &&
    typeof el === "object" &&
    "$el" in el &&
    el.$el instanceof HTMLInputElement
  )
    fields.set(key, el.$el);
  else fields.delete(key);
}
const fields = new Map<string, HTMLInputElement>();
function visual(title: string) {
  const key = canonical(title);
  if (key === "role") return UserRound;
  if (["context", "background", "input"].includes(key)) return BookOpen;
  if (["task", "goal", "instructions"].includes(key)) return Target;
  if (["rules", "constraints", "requirements"].includes(key)) return ListChecks;
  if (["output", "output format", "format"].includes(key)) return LayoutList;
  return Heading;
}
const guidance = computed<Record<string, string>>(() => ({
  Role: t(
    "Who should help? Try “Act as a teacher.”",
    "Wer soll helfen? „Du bist Lehrer.“",
  ),
  Context: t(
    "What matters here? Try “We have one hour.”",
    "Was ist wichtig? „Wir haben eine Stunde.“",
  ),
  Task: t(
    "What do you need? Try “Plan a lesson.”",
    "Was brauchst du? „Plane eine Unterrichtsstunde.“",
  ),
  Rules: t(
    "What limits apply? Try “Keep it under €20.”",
    "Welche Grenzen gelten? „Bleibe unter 20 €.“",
  ),
  Output: t(
    "How should the answer look? Try “Give me a checklist.”",
    "Welches Format? „Erstelle eine Checkliste.“",
  ),
  Examples: t(
    "What should it sound like? Share a sample sentence.",
    "Wie soll es klingen? Gib einen Beispielsatz an.",
  ),
}));
const wordCount = computed(
  () => source.value.trim().split(/\s+/).filter(Boolean).length,
);
const marked = computed(
  () =>
    new Set(
      parsed.value.blocks.flatMap((block) =>
        block.lines.flat().map((token) => token.kind),
      ),
    ),
);
const missing = computed(() =>
  available.value.filter((key) => !values.value.get(key)?.trim()),
);
const tips = computed(() => {
  const text = source.value.trim();
  if (
    !text ||
    wordCount.value > 55 ||
    parsed.value.blocks.filter((b) => b.title).length >= 2
  )
    return [];
  const learning =
    /(?:^|[^\p{L}])(learn|study|practice|teach|tutor|improve|master|lernen|lerne|üben|übe|verbessern|beibringen)\b/iu.test(
      text,
    );
  const ideas = [
    {
      title: "Context",
      question: learning
        ? t(
            "What’s your level and deadline?",
            "Was kannst du schon und bis wann willst du dein Ziel erreichen?",
          )
        : t("Who is this for?", "Für wen ist das gedacht?"),
      skip: /\b(context|audience|beginner|intermediate|advanced|deadline|kontext|zielgruppe|anfänger|fortgeschritten|frist)\b/i,
    },
    {
      title: "Rules",
      question: learning
        ? t(
            "How much time can you practice?",
            "Wie viel Zeit hast du zum Üben?",
          )
        : t(
            "Any limits on time or cost?",
            "Wie viel Zeit oder Geld steht zur Verfügung?",
          ),
      skip: /\b(rules|constraints|minutes?|hours?|regeln|minuten?|stunden?|unter|höchstens|budget|under|at most)\b|[€£$]/i,
    },
    {
      title: "Output",
      question: learning
        ? t("How will you check progress?", "Wie prüfst du deinen Fortschritt?")
        : t(
            "What should the answer look like?",
            "Wie soll die Antwort aussehen?",
          ),
      skip: /\b(output|format|ausgabe|tabelle|checkliste|fortschritt|table|checklist|quiz|progress|self-check)\b/i,
    },
  ];
  return ideas.filter((idea) => !idea.skip.test(text));
});
async function addDetail(title: string) {
  const heading = t(title, germanHeading(title)) + ":\n";
  source.value = source.value.trimEnd() + "\n\n" + heading;
  await nextTick();
  jump(source.value.length);
}
function applyGenerated(text: string) {
  if (permissions.value.has("own")) return;
  snapshots.value.delete("own");
  view.value = "full";
  Object.assign(drafts.value[ownIndex], { source: text, values: new Map() });
  selected.value = ownIndex;
  status.value = "";
}
async function startOwn() {
  selected.value = ownIndex;
  status.value = "";
  await nextTick();
  jump(source.value.length);
}
const selection = ref({ at: 0, text: "" });
const replaceAll = ref(false);
const matches = computed(() =>
  matchingValues(source.value, selection.value.text),
);
const conflict = computed(() => {
  if (mode.value !== "variable") return "";
  const { text, at } = selection.value;
  if (
    /[{}\n]/.test(text) ||
    (source.value.lastIndexOf("{{", at - 1) >
      source.value.lastIndexOf("}}", at - 1) &&
      at > 0)
  )
    return t(
      "Select plain text outside an existing variable.",
      "Markiere Text außerhalb bestehender Variablen.",
    );
  const key = name.value.trim();
  if (text && values.value.get(key) && values.value.get(key) !== text)
    return t(
      "That name already has a different value. Choose another name.",
      "Dieser Name hat schon einen anderen Wert. Wähle einen anderen Namen.",
    );
  return "";
});
function show(kind: typeof mode.value) {
  if (kind === "section" || kind === "variable") {
    if (protectedDraft.value || view.value !== "full") return;
    const el: HTMLTextAreaElement = editor.value!.$el;
    const raw = el.value.slice(el.selectionStart, el.selectionEnd);
    selection.value = {
      at: el.selectionStart + raw.length - raw.trimStart().length,
      text: raw.trim(),
    };
  }
  replaceAll.value = false;
  mode.value = kind;
  name.value = "";
  dialogOpen.value = true;
}
function jump(start: number, end = start) {
  if (!editor.value) return;
  const el: HTMLTextAreaElement = editor.value!.$el;
  el.focus();
  el.setSelectionRange(start, end);
  const mirror = document.createElement("div");
  mirror.style.cssText =
    "position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word";
  mirror.style.width = el.clientWidth - 48 + "px";
  mirror.style.font = getComputedStyle(el).font;
  mirror.textContent = source.value.slice(0, start) + "|";
  document.body.append(mirror);
  el.scrollTop = mirror.offsetHeight - el.clientHeight / 2;
  mirror.remove();
}
let pendingCursor: number | undefined;
function restoreCursor(event: Event) {
  if (pendingCursor === undefined) return;
  event.preventDefault();
  jump(pendingCursor);
  pendingCursor = undefined;
}
function insert(label: string) {
  if (!label || conflict.value) return;
  const { at, text } = selection.value;
  if (mode.value === "variable") {
    const positions = replaceAll.value ? matches.value : [at];
    source.value = replaceValues(source.value, positions, text.length, label);
    if (text) values.value.set(label, text);
    pendingCursor =
      at +
      label.length +
      4 +
      positions.filter((i) => i < at).length * (label.length + 4 - text.length);
  } else {
    const before = source.value.slice(0, at);
    const prefix =
      (before && !before.endsWith("\n") ? "\n\n" : "") +
      (headings.includes(label)
        ? t(label, germanHeading(label)) + ":"
        : "# " + label) +
      "\n";
    source.value = before + prefix + source.value.slice(at);
    pendingCursor = at + prefix.length;
  }
  dialogOpen.value = false;
}
const preview = ref<HTMLElement>();
async function applyJson(text: string) {
  if (protectedDraft.value) return;
  view.value = "full";
  source.value = text;
  status.value = "";
  await nextTick();
  const part = preview.value?.querySelector<HTMLElement>(
    '[data-kind="output"],[data-kind="output format"],[data-kind="format"]',
  );
  if (part && preview.value)
    preview.value.scrollTop +=
      part.getBoundingClientRect().top -
      preview.value.getBoundingClientRect().top -
      12;
}
function reset() {
  if (protectedDraft.value) return;
  view.value = "full";
  snapshots.value.delete(identity.value);
  active.value = 0;
  status.value = "";
  const example = prompts.value[selected.value];
  source.value = original.value;
  if (activeModel.value === "general")
    drafts.value[selected.value].values = new Map(
      Object.entries(example.defaults),
    );
  dialogOpen.value = false;
  pendingCursor = 0;
}
async function copy() {
  try {
    await navigator.clipboard.writeText(output.value);
    status.value = "Copied";
  } catch {
    status.value = "Copy blocked";
  }
  clearTimeout(timer);
  timer = window.setTimeout(() => (status.value = ""), 2200);
}
</script>
<template>
  <header>
    <div class="wrap bar">
      <h1>
        <span class="logo"><Layers /></span>Prompt Lens
      </h1>
      <Button
        variant="ghost"
        class="language"
        :lang="t('de', 'en')"
        @click="
          toggleLanguage();
          status = '';
        "
        ><Languages />{{ t("Deutsch", "English") }}</Button
      >
      <ExamplePicker
        :selected="selected"
        :edited="source !== original"
        @choose="
          selected = $event;
          status = '';
        "
      />
      <Button
        variant="outline"
        size="icon"
        class="theme"
        :aria-label="t('Dark mode', 'Dunkelmodus')"
        :aria-pressed="dark"
        :title="
          dark
            ? t('Switch to light mode', 'Hellen Modus aktivieren')
            : t('Switch to dark mode', 'Dunkelmodus aktivieren')
        "
        @click="toggleTheme"
      >
        <Sun v-if="dark" /><Moon v-else />
      </Button>
      <Button
        variant="ghost"
        class="reset"
        :disabled="protectedDraft"
        :title="t('Reset', 'Zurücksetzen')"
        @click="show('reset')"
        ><RotateCcw />{{ t("Reset", "Zurücksetzen") }}</Button
      >
      <Button class="primary" :disabled="!source.trim()" @click="copy">
        <Check v-if="status === 'Copied'" /><Copy v-else /><span
          aria-live="polite"
          >{{ copyLabel }}</span
        >
      </Button>
    </div>
  </header>
  <main class="wrap">
    <div class="intro">
      <p v-if="selected !== ownIndex">
        {{
          t(
            "Edit this example or write your own. Copy the finished prompt into your AI chat.",
            "Passe das Beispiel an oder schreibe selbst einen Prompt. Kopiere ihn dann in deinen KI-Chat.",
          )
        }}
      </p>
      <p v-else>
        {{
          t(
            "Write in your own words. Use Add section for examples of what to include.",
            "Schreibe in deinen eigenen Worten. Unter „Abschnitt“ findest du Anregungen.",
          )
        }}
      </p>
      <div class="builder-actions">
        <AgentBuilder
          :current="source"
          :template-target="model"
          :protected-draft="permissions.has('own')"
          :has-draft="!!drafts[ownIndex].source"
          @apply="applyGenerated"
        />
        <Button
          v-if="selected !== ownIndex"
          variant="outline"
          size="sm"
          @click="startOwn"
          ><PenLine />{{
            drafts[ownIndex].source
              ? t("Resume my prompt", "Weiterarbeiten")
              : t("Start blank", "Leer starten")
          }}</Button
        >
      </div>
    </div>
    <TemplateModels
      :target="model"
      :original="prompts[selected].text"
      :current="source"
      :values="values"
      :custom="selected === ownIndex"
      @choose="
        model = $event;
        status = '';
      "
    />
    <div class="workspace" :key="draftKey">
      <section>
        <div class="bar top">
          <h2><PenLine />Editor</h2>
          <template v-if="view === 'full' && !protectedDraft"
            ><Button variant="outline" size="sm" @click="show('section')"
              ><Plus />{{ t("Add section", "Abschnitt") }}</Button
            ><Button variant="outline" size="sm" @click="show('variable')"
              ><Braces />Variable</Button
            >
          </template>
          <span class="lock-count" v-if="protectedDraft"
            ><LockKeyhole />{{ access.filter((a) => a !== "edit").length }}
            {{ t("protected", "geschützt") }}</span
          >
        </div>
        <div
          class="view-switch"
          role="group"
          :aria-label="t('Editing mode', 'Bearbeitungsmodus')"
        >
          <Button
            v-for="item in views"
            :key="item.id"
            variant="ghost"
            size="sm"
            :aria-pressed="view === item.id"
            :disabled="!parts.length && item.id !== 'full'"
            @click="selectView(item.id)"
            >{{ item.title }}</Button
          >
        </div>
        <template v-if="view === 'full'">
          <button
            v-if="protectedDraft"
            class="protected-note"
            @click="selectView('sections')"
          >
            {{
              t(
                "Read-only while sections are protected. Edit in Sections →",
                "Geschützte Abschnitte. Unter „Abschnitte“ bearbeiten →",
              )
            }}
          </button>
          <p v-else class="hint">
            {{ t("Select text, then choose", "Markiere Text und wähle") }}
            <strong>Variable</strong
            >{{ t(" to reuse it.", ", um ihn wiederzuverwenden.") }}
          </p>
          <Textarea
            :aria-label="t('Prompt editor', 'Prompt-Editor')"
            v-model="source"
            :readonly="protectedDraft"
            ref="editor"
            :placeholder="
              t(
                'What would you like help with? For example, “Plan a dinner for four using what’s in my fridge.”',
                'Wobei brauchst du Hilfe? Zum Beispiel „Plane mit meinen Kühlschrankvorräten ein Abendessen für vier Personen.“',
              )
            "
          />
        </template>
        <SectionEditor
          v-else
          :source="source"
          :parts="parts"
          :access="access"
          :active="active"
          :fill-only="view === 'fill'"
          @change="source = $event"
          @protect="protect"
          @select="focusSection($event)"
        >
          <button
            class="protected-note"
            v-if="
              parsed.names.some((key) => fixed.has(key) && !values.get(key))
            "
            @click="
              showField(
                parsed.names.find((key) => fixed.has(key) && !values.get(key))!,
              )
            "
          >
            {{
              t(
                "Some placeholders are locked. Review access →",
                "Einige Platzhalter sind gesperrt. Rechte prüfen →",
              )
            }}
          </button>
          <div class="fill-fields" v-if="available.length">
            <label v-for="key in available" :key="key"
              >{{ key
              }}<Input
                :ref="(el) => register(key, el)"
                :model-value="values.get(key) ?? ''"
                @update:model-value="values.set(key, String($event))"
                :placeholder="t('Enter ', 'Wert für ') + key"
            /></label>
          </div>
          <button
            class="protected-note"
            v-if="
              !available.length && !access.includes('edit') && protectedDraft
            "
            @click="selectView('sections')"
          >
            {{
              t(
                "No editable fields. Manage access in Sections →",
                "Keine bearbeitbaren Felder. Rechte unter „Abschnitte“ ändern →",
              )
            }}
          </button>
        </SectionEditor>
        <footer>
          {{ wordCount }}
          {{ wordCount === 1 ? t("word", "Wort") : t("words", "Wörter") }}
          <Button
            size="sm"
            variant="ghost"
            class="ml-auto"
            @click="show('save')"
            :disabled="!source.trim() && !saved"
            ><Save />{{
              saved && unchanged
                ? t("Template saved", "Gespeichert")
                : t("Save template", "Vorlage speichern")
            }}</Button
          >
        </footer>
      </section>
      <section>
        <div class="bar top">
          <h2><ScanEye />{{ t("Preview", "Vorschau") }}</h2>
          <JsonOutput
            v-if="!protectedDraft"
            :source="source"
            :title="prompts[selected].title"
            @apply="applyJson"
          />
          <small><i />Live</small>
        </div>
        <button
          v-if="missing.length"
          class="missing"
          @click="fields.get(missing[0])?.focus()"
        >
          {{
            t("Fill in ", "Ergänze ") +
            missing.join(", ") +
            t(
              " or copy with placeholders.",
              " oder kopiere den Text mit Platzhaltern.",
            )
          }}
          →
        </button>
        <div class="preview" ref="preview">
          <p v-if="!parsed.blocks.length">
            {{
              t(
                "Your words will appear here. Try adding a limit like “under 30 minutes” or an answer format like “a shopping list”.",
                "Hier erscheint dein Text. Probiere eine Grenze wie „unter 30 Minuten“ oder ein Format wie „eine Einkaufsliste“ aus.",
              )
            }}
          </p>
          <article
            v-for="(block, i) in parsed.blocks"
            :class="{
              focused: view === 'sections' && active === i,
              muted: view === 'sections' && active !== i,
            }"
            :key="block.start"
            :data-kind="canonical(block.title)"
          >
            <button
              class="heading"
              v-if="block.title"
              @click="focusSection(i, true)"
              :title="t('Focus on this section', 'Diesen Abschnitt bearbeiten')"
            >
              <LockKeyhole v-if="access[i] === 'locked'" /><Braces
                v-else-if="access[i] === 'variables'"
              /><component v-else :is="visual(block.title)" />{{ block.title
              }}<ArrowUpRight class="arrow" />
            </button>
            <div class="line" v-for="(line, index) in block.lines" :key="index">
              <template v-for="token in line" :key="token.offset"
                ><button
                  v-if="token.key"
                  class="chip"
                  @click="showField(token.key)"
                  :title="
                    (fixed.has(token.key)
                      ? t('Locked variable ', 'Gesperrte Variable ')
                      : t('Set ', 'Wert für ')) + token.key
                  "
                >
                  {{ values.get(token.key) || token.key }}</button
                ><span
                  v-else
                  :class="token.kind"
                  :title="
                    token.kind === 'amount'
                      ? t(
                          'Check this quantity, cost or time.',
                          'Prüfe diese Menge, Kosten oder Zeitangabe.',
                        )
                      : token.kind === 'limit'
                        ? t(
                            'This word can set a rule for the answer.',
                            'Dieses Wort kann eine Vorgabe für die Antwort sein.',
                          )
                        : undefined
                  "
                  >{{ token.content }}</span
                ></template
              >
            </div>
            <p
              v-if="
                block.title &&
                !block.lines.some((line) => line.some((t) => t.content.trim()))
              "
              class="guide-text"
            >
              {{
                guidance[
                  headings.find(
                    (h) => h.toLowerCase() === canonical(block.title),
                  ) ?? ""
                ] ||
                t(
                  "Add a detail here in the editor.",
                  "Ergänze hier ein Detail im Editor.",
                )
              }}
            </p>
          </article>
          <div
            v-if="tips.length && !protectedDraft && view === 'full'"
            class="tips"
          >
            <h3>
              <Lightbulb />{{
                t("Want to be more specific?", "Möchtest du genauer werden?")
              }}
            </h3>
            <p>
              {{
                t(
                  "Pick a question to add a heading, then type your answer.",
                  "Wähle eine Frage aus und schreibe deine Antwort unter die neue Überschrift.",
                )
              }}
            </p>
            <button
              v-for="idea in tips"
              :key="idea.title"
              @click="addDetail(idea.title)"
            >
              <Plus />{{ idea.question }}
            </button>
          </div>
        </div>
        <footer class="legend-row">
          <span v-if="parsed.names.length" class="legend">Variable</span>
          <span v-if="marked.has('limit')" class="legend limit">{{
            t("Limit words", "Vorgaben")
          }}</span>
          <span v-if="marked.has('amount')" class="legend amount">{{
            t("Numbers & units", "Zahlen & Einheiten")
          }}</span>
          <span
            v-if="
              !parsed.names.length &&
              !marked.has('limit') &&
              !marked.has('amount')
            "
            >{{
              t(
                "Only your prompt text is copied.",
                "Nur dein Prompt wird kopiert.",
              )
            }}</span
          >
        </footer>
      </section>
    </div>
    <div class="inputs" v-if="parsed.names.length && view !== 'fill'">
      <h2><Braces />{{ t("Variables", "Variablen") }}</h2>
      <label v-for="key in parsed.names" :key="key"
        ><LockKeyhole
          v-if="fixed.has(key)"
          :aria-label="t('Locked', 'Gesperrt')" />{{ key
        }}<Input
          :disabled="fixed.has(key)"
          :ref="(el) => register(key, el)"
          :model-value="values.get(key) ?? ''"
          @update:model-value="values.set(key, String($event))"
          :placeholder="t('Enter ', 'Wert für ') + key"
      /></label>
    </div>
    <aside>
      <LockKeyhole />{{
        saved
          ? t(
              "One template saved in this browser. Other edits and field values clear on reload.",
              "Eine Vorlage ist in diesem Browser gespeichert. Andere Änderungen und Feldwerte gehen beim Neuladen verloren.",
            )
          : t(
              "Save a template or copy before leaving. Edits clear on reload.",
              "Speichere eine Vorlage oder kopiere den Prompt. Beim Neuladen gehen Änderungen verloren.",
            )
      }}
      {{
        parsed.names.some((k) => !values.get(k))
          ? t(
              "Empty variables keep their braces.",
              "Leere Variablen behalten ihre Klammern.",
            )
          : ""
      }}
    </aside>
  </main>
  <Dialog v-model:open="dialogOpen">
    <DialogContent
      class="sm:max-w-lg max-h-[90dvh] overflow-y-auto"
      @close-auto-focus="restoreCursor"
    >
      <DialogTitle>{{
        mode === "save"
          ? t(
              "Save a template on this device",
              "Vorlage auf diesem Gerät speichern",
            )
          : mode === "reset"
            ? selected === ownIndex
              ? t("Clear your prompt?", "Deinen Prompt löschen?")
              : t("Restore the example?", "Beispiel wiederherstellen?")
            : t(
                "Insert a " + mode,
                mode === "section" ? "Abschnitt einfügen" : "Variable einfügen",
              )
      }}</DialogTitle>
      <template v-if="mode === 'save'">
        <DialogDescription>{{
          t(
            "Save this template and its section settings in this browser. It opens next time. Field values are excluded, but names or other details typed directly into the text below are saved.",
            "Speichere die Vorlage mit ihren Abschnittsrechten in diesem Browser. Sie öffnet sich beim nächsten Besuch. Die Werte der Variablen werden ausgelassen. Namen und andere Angaben direkt im Text werden mitgespeichert.",
          )
        }}</DialogDescription>
        <p v-if="fixed.size" class="text-sm">
          {{
            t(
              "Locked variables reopen as blank placeholders. To fill them later, set every section that uses them to Variables only or Editable.",
              "Gesperrte Variablen bleiben nach dem Öffnen leer. Wähle zum Ausfüllen in allen betroffenen Abschnitten „Nur Variablen“ oder „Bearbeitbar“.",
            )
          }}
          {{ [...fixed].join(", ") }}
        </p>
        <pre class="template-text">{{ source }}</pre>
        <p v-if="saved && !unchanged">
          {{
            t(
              "Saving will replace your previous template.",
              "Damit ersetzt du deine bisherige Vorlage.",
            )
          }}
        </p>
        <p v-if="storageError" role="alert">{{ storageError }}</p>
        <Button
          v-if="source.trim() && !unchanged"
          @click="saveTemplate(source)"
          >{{
            saved
              ? t("Replace saved template", "Vorlage ersetzen")
              : t("Save on this device", "Auf diesem Gerät speichern")
          }}</Button
        >
        <Button v-if="saved" variant="outline" @click="saveTemplate('')">{{
          t("Remove saved template", "Gespeicherte Vorlage löschen")
        }}</Button>
      </template>
      <template v-else-if="mode === 'reset'">
        <DialogDescription v-if="selected === ownIndex">{{
          t(
            "This clears your own text and values. Your example drafts stay as they are.",
            "Dein Text und deine Eingaben werden gelöscht. Deine Entwürfe für die Beispiele bleiben erhalten.",
          )
        }}</DialogDescription><DialogDescription
          v-else-if="activeModel !== 'general'"
          >{{
            t(
              "Restore the " +
                targets[activeModel].label +
                " wording for this example? Other versions and variable values stay unchanged.",
              "Die Fassung für " +
                targets[activeModel].label +
                " wiederherstellen? Andere Versionen und Variablenwerte bleiben erhalten.",
            )
          }}</DialogDescription
        ><DialogDescription v-else>{{
          t(
            "This restores “" +
              prompts[selected].title +
              "” and its original values shared by its model versions. Other versions keep their wording.",
            "Du stellst „" +
              prompts[selected].title +
              "“ und die gemeinsamen Variablenwerte aller Versionen wieder her. Die Texte der anderen Versionen bleiben erhalten.",
          )
        }}</DialogDescription>
        <Button @click="reset">{{
          selected === ownIndex
            ? t("Clear prompt", "Prompt löschen")
            : t("Restore example", "Beispiel wiederherstellen")
        }}</Button>
      </template>
      <template v-else>
        <DialogDescription>{{
          mode === "section"
            ? t(
                "Add one heading at your cursor. Use only the sections that help you.",
                "Füge an der Cursorposition eine Überschrift ein. Wähle nur Abschnitte, die dir helfen.",
              )
            : selection.text
              ? t("Give “", "Gib „") +
                selection.text +
                t(
                  "” a reusable name. We’ll keep the selected text as its current value.",
                  "“ einen Namen. Der markierte Text bleibt als Wert erhalten.",
                )
              : t(
                  "Name the detail that changes each time. Fill in its value below the editor.",
                  "Gib dem veränderlichen Detail einen Namen. Trage den Wert unter dem Editor ein.",
                )
        }}</DialogDescription>
        <div class="options" v-if="mode === 'section'">
          <Button
            variant="outline"
            v-for="h in headings"
            :key="h"
            :aria-label="t(h, germanHeading(h))"
            @click="insert(h)"
            ><span
              ><component :is="visual(h)" />{{ t(h, germanHeading(h)) }}</span
            ><small>{{ guidance[h] }}</small></Button
          >
        </div>
        <label
          v-if="
            mode === 'variable' &&
            matches.length > 1 &&
            matches.includes(selection.at)
          "
          class="repeat"
          ><input type="checkbox" v-model="replaceAll" />{{
            t(
              "Replace all " + matches.length + " matches",
              "Alle " + matches.length + " Treffer ersetzen",
            )
          }}</label
        >
        <p v-if="conflict" role="alert">{{ conflict }}</p>
        <form @submit.prevent="insert(name.trim())">
          <label
            >{{
              mode === "section"
                ? t("Custom heading", "Eigene Überschrift")
                : t("Variable name", "Variablenname")
            }}<Input
              required
              pattern="[^{}]+"
              v-model="name"
              :placeholder="
                mode === 'section'
                  ? t('Audience', 'Zielgruppe')
                  : t('e.g. client or date', 'z. B. Kunde oder Datum')
              "
          /></label>
          <Button type="submit" :disabled="!name.trim() || !!conflict">{{
            t("Insert", "Einfügen")
          }}</Button>
        </form>
      </template>
    </DialogContent>
  </Dialog>
</template>
