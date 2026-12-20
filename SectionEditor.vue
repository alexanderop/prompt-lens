<script setup lang="ts">
import { computed, ref, watch, onMounted } from "vue";
import { LockKeyhole, Braces, PenLine, LockOpen } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { t } from "./locale";
import { replaceSection, type Access, type Part } from "./sections";
import { canonical } from "./prompt";
const props = defineProps<{
  source: string;
  parts: Part[];
  access: Access[];
  active: number;
  fillOnly: boolean;
}>();
const emit = defineEmits<{
  select: [number];
  change: [string];
  protect: [Access[]];
}>();
const options = computed(
  () =>
    [
      { id: "edit", label: t("Editable", "Bearbeitbar"), icon: PenLine },
      {
        id: "variables",
        label: t("Variables only", "Nur Variablen"),
        icon: Braces,
      },
      { id: "locked", label: t("Locked", "Gesperrt"), icon: LockKeyhole },
    ] as const,
);
const current = computed(() => props.access[props.active] ?? "edit");
const error = ref("");
// Keep the original boundaries during typing, even when a new blank line
// temporarily looks like the separator between two sections.
const editing = ref<{
  index: number;
  source: string;
  parts: Part[];
  text: string;
}>();
function begin(index: number) {
  editing.value = {
    index,
    source: props.source,
    parts: props.parts,
    text: props.parts[index].text,
  };
}
const navigation = ref<HTMLElement>();
function reveal() {
  const nav = navigation.value;
  const selected = nav?.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!nav || !selected) return;
  const bounds = nav.getBoundingClientRect();
  const row = selected.getBoundingClientRect();
  if (row.top < bounds.top || row.bottom > bounds.bottom)
    nav.scrollTop += row.top - bounds.top - 12;
}

const visible = computed(() =>
  props.parts
    .map((part, index) => ({ part, index }))
    .filter(({ index }) =>
      props.fillOnly
        ? (props.access[index] ?? "edit") === "edit"
        : index === props.active,
    ),
);
const title = (part: Part) => part.title || t("Introduction", "Einleitung");
function protect(mode: unknown) {
  const option = options.value.find((o) => o.id === mode);
  if (option)
    emit(
      "protect",
      props.parts.map((_, i) =>
        i === props.active ? option.id : (props.access[i] ?? "edit"),
      ),
    );
}
function change(event: Event, index: number) {
  const input = event.target as HTMLTextAreaElement;
  const draft = editing.value;
  if (
    !draft ||
    draft.index !== index ||
    (props.access[index] && props.access[index] !== "edit")
  )
    return;
  const next = replaceSection(draft.source, draft.parts, index, input.value);
  if (next === null) {
    // A word like “Role” may be the start of a sentence while typing.
    draft.text = input.value;
    error.value =
      !input.value.trim() && !props.parts[index].title
        ? t(
            "Keep some introductory text or remove it in Full prompt.",
            "Lass etwas Text stehen oder entferne die Einleitung im Gesamttext.",
          )
        : t(
            "This looks like a heading. Finish the sentence or use Full prompt for new headings. This edit hasn’t been applied.",
            "Das sieht wie eine Überschrift aus. Schreibe den Satz zu Ende oder füge Überschriften im Gesamttext ein. Die Änderung wurde nicht übernommen.",
          );
    return;
  }
  error.value = "";
  draft.text = input.value;
  emit("change", next);
}
onMounted(reveal);
watch(
  () => [props.active, props.fillOnly],
  () => {
    error.value = "";
    reveal();
  },
  { flush: "post" },
);
</script>
<template>
  <div class="section-editor" :class="{ filling: fillOnly }">
    <template v-if="!fillOnly">
      <nav
        ref="navigation"
        :aria-label="t('Prompt sections', 'Prompt-Abschnitte')"
      >
        <button
          v-for="(part, i) in parts"
          :key="i"
          :aria-pressed="active === i"
          :data-kind="canonical(part.title)"
          @click="emit('select', i)"
        >
          <span class="dot" /><span>{{ title(part) }}</span>
          <LockKeyhole
            v-if="access[i] === 'locked'"
            :aria-label="t('Locked', 'Gesperrt')"
          />
          <Braces
            v-else-if="access[i] === 'variables'"
            :aria-label="t('Variables only', 'Nur Variablen')"
          />
        </button>
      </nav>
    </template>
    <div class="bodies">
      <template v-if="!fillOnly">
        <div class="tools">
          <Select :model-value="current" @update:model-value="protect">
            <SelectTrigger
              size="sm"
              :aria-label="t('Section access', 'Bearbeitungsrechte')"
              ><SelectValue
            /></SelectTrigger>
            <SelectContent
              ><SelectItem v-for="opt in options" :key="opt.id" :value="opt.id"
                ><component :is="opt.icon" />{{ opt.label }}</SelectItem
              ></SelectContent
            >
          </Select>
          <Button
            v-if="
              parts.length > 1 &&
              current === 'edit' &&
              parts.some((_, i) => i !== active && access[i] !== 'locked')
            "
            size="sm"
            variant="ghost"
            @click="
              emit(
                'protect',
                parts.map((_, i) => (i === active ? 'edit' : 'locked')),
              )
            "
            ><LockKeyhole />{{ t("Lock others", "Andere sperren") }}</Button
          >
          <Button
            v-if="access.length"
            size="sm"
            variant="ghost"
            @click="emit('protect', [])"
            ><LockOpen />{{ t("Unlock all", "Alle entsperren") }}</Button
          >
        </div>
        <p class="explain">
          {{
            current === "locked"
              ? t(
                  "Text and values are locked. Choose Editable to make changes.",
                  "Text und Werte sind gesperrt. Wähle „Bearbeitbar“, um sie zu ändern.",
                )
              : current === "variables"
                ? t(
                    "The wording stays fixed. Use Fill in to change variable values.",
                    "Der Text bleibt fest. Ändere Variablen unter „Ausfüllen“.",
                  )
                : t(
                    "Edit this section here. Copy includes the whole prompt.",
                    "Bearbeite diesen Abschnitt. Kopiert wird der ganze Prompt.",
                  )
          }}
        </p>
      </template>
      <slot v-else />
      <p v-if="error" role="alert">{{ error }}</p>
      <div v-for="{ part, index } in visible" :key="index" class="body">
        <label :for="'part-' + index">{{ title(part) }}</label>
        <textarea
          :id="'part-' + index"
          :value="editing?.index === index ? editing.text : part.text"
          @focus="begin(index)"
          @blur="
            editing = undefined;
            error = '';
          "
          :readonly="!fillOnly && current !== 'edit'"
          @input="change($event, index)"
          :rows="Math.min(10, Math.max(3, part.text.split('\n').length + 1))"
        />
      </div>
    </div>
  </div>
</template>
<style scoped>
.section-editor,
.bodies,
.body {
  display: flex;
  min-height: 0;
  min-width: 0;
  flex: 1;
}
.section-editor {
  background: var(--surface);
}
nav {
  width: 29%;
  flex: none;
  padding: 12px 8px;
  overflow: auto;
  border-right: 1px solid var(--border);
  background: light-dark(#fafafd, #191926);
}
nav button {
  display: flex;
  align-items: center;
  text-align: left;
  width: 100%;
  gap: 8px;
  padding: 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 550;
  margin-bottom: 3px;
  overflow-wrap: anywhere;
}
nav button:hover,
.tools button:hover {
  background: var(--accent);
}
nav button[aria-pressed="true"] {
  color: var(--purple);
  background: light-dark(#eeeaff, #362e53);
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ink, var(--purple));
  flex: none;
}
nav svg {
  width: 14px;
  height: 14px;
  margin-left: auto;
  flex: none;
}
.bodies,
.body {
  flex-direction: column;
}
.bodies {
  overflow: auto;
}
.tools {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  padding: 16px 16px 0;
}
.tools button {
  font-size: 12px;
  padding: 6px 8px;
}
.explain,
[role="alert"] {
  padding: 10px 18px;
  font-size: 13px;
}
.explain {
  color: light-dark(#605f72, #c0bfd3);
}
.body label {
  flex: none;
  padding: 12px 18px 6px;
  font-size: 16px;
  min-width: 0;
}
.body textarea {
  padding: 10px 18px;
  flex: 1;
  height: auto;
}
.body textarea:read-only {
  color: light-dark(#666377, #c8c6d9);
  background: light-dark(#fafafd, #191926);
}
.filling .body {
  flex: none;
  padding: 0 18px 16px;
}
.filling label {
  padding-inline: 0;
}
.filling textarea {
  flex: none;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 12px;
  resize: vertical;
  min-height: 90px;
}
@media (max-width: 1150px) {
  .section-editor {
    flex-direction: column;
  }
  nav {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    width: 100%;
    max-height: 120px;
    padding: 8px;
    border: 0;
    border-bottom: 1px solid var(--border);
  }
  nav button {
    width: auto;
    max-width: 100%;
    padding: 6px 8px;
    margin: 0;
  }
  .tools {
    padding: 10px 10px 0;
  }
}
@media (max-width: 800px) {
  .section-editor {
    flex: none;
    height: clamp(340px, 52dvh, 520px);
  }
}
</style>
