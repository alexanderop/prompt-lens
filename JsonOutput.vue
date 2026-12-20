<script setup lang="ts">
import { t, language } from "@/locale";
import { computed, ref } from "vue";
import { FileJson, Plus, Trash2 } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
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
import {
  types,
  starter,
  asFields,
  fieldProblem,
  fromFields,
  jsonProblem,
  outputRange,
  updateOutput,
  type Field,
} from "./json-output";

const props = defineProps<{ source: string; title: string }>();
const emit = defineEmits<{ apply: [source: string] }>();
const open = ref(false),
  raw = ref(false),
  many = ref(false);
const fields = ref<Field[]>([]);
const pasted = ref("");
const existing = computed(() => outputRange(props.source)?.managed);
const example = computed(() =>
  raw.value
    ? pasted.value
    : JSON.stringify(
        fromFields(fields.value, many.value, language.value),
        null,
        2,
      ),
);
const problem = computed(
  () =>
    (!raw.value && fieldProblem(fields.value, language.value)) ||
    jsonProblem(example.value, language.value),
);
function load(value: unknown) {
  const rows = asFields(value);
  if (!rows) return false;
  fields.value = rows;
  many.value = Array.isArray(value);
  raw.value = false;
  return true;
}
function toggle(value: boolean) {
  open.value = value;
  if (!value) return;
  pasted.value =
    existing.value?.example ?? JSON.stringify(starter(props.title), null, 2);
  raw.value = !!jsonProblem(pasted.value) || !load(JSON.parse(pasted.value));
}
function changeType(row: Field, id: unknown) {
  if (typeof id === "string" && Object.hasOwn(types, id) && row.type !== id) {
    row.type = id as Field["type"];
    delete row.sample;
  }
}
function apply(remove = false) {
  emit(
    "apply",
    updateOutput(props.source, remove ? null : example.value, language.value),
  );
  open.value = false;
}
const canEdit = computed(
  () => raw.value && !problem.value && !!asFields(JSON.parse(pasted.value)),
);
</script>
<template>
  <Dialog :open="open" @update:open="toggle">
    <DialogTrigger as-child
      ><Button variant="outline" size="sm"
        ><FileJson />{{
          existing
            ? t("Edit JSON", "JSON bearbeiten")
            : t("JSON output", "JSON-Ausgabe")
        }}</Button
      ></DialogTrigger
    >
    <DialogContent
      class="json-builder sm:max-w-xl max-h-[92dvh] overflow-y-auto"
    >
      <DialogTitle>{{ t("JSON output", "JSON-Ausgabe") }}</DialogTitle>
      <DialogDescription>{{
        t(
          "Choose what the AI should return. The values below are examples. Your prompt will ask for JSON only.",
          "Lege fest, was die KI zurückgeben soll. Die Werte sind Beispiele. Dein Prompt fordert eine reine JSON-Antwort an.",
        )
      }}</DialogDescription>
      <div class="modes">
        <Button
          variant="ghost"
          size="sm"
          :aria-pressed="!raw"
          :disabled="raw && !canEdit"
          @click="raw && load(JSON.parse(pasted))"
          >{{ t("Build fields", "Felder anlegen") }}</Button
        >
        <Button
          variant="ghost"
          size="sm"
          :aria-pressed="raw"
          @click="
            pasted = example;
            raw = true;
          "
          >{{ t("Paste JSON", "JSON einfügen") }}</Button
        >
      </div>
      <template v-if="!raw">
        <div class="shape">
          <span>{{ t("Return", "Ausgabe") }}</span>
          <Select
            :model-value="many ? 'list' : 'one'"
            @update:model-value="many = $event === 'list'"
            ><SelectTrigger :aria-label="t('Return shape', 'Ausgabeform')"
              ><SelectValue
            /></SelectTrigger>
            <SelectContent
              ><SelectItem value="one">{{
                t("One object", "Ein Objekt")
              }}</SelectItem
              ><SelectItem value="list">{{
                t("List of objects", "Liste von Objekten")
              }}</SelectItem></SelectContent
            ></Select
          >
        </div>
        <div class="rows">
          <div class="row captions">
            <span>{{ t("Field name", "Feldname") }}</span><span>{{
              t("Type", "Typ")
            }}</span>
          </div>
          <div v-for="(row, i) in fields" :key="i" class="row">
            <Input
              v-model="row.name"
              :aria-label="t('Field name ', 'Feldname ') + (i + 1)"
              :placeholder="t('e.g. price', 'z. B. Preis')"
            />
            <Select
              :model-value="row.type"
              @update:model-value="changeType(row, $event)"
              ><SelectTrigger
                :aria-label="t('Field type ', 'Feldtyp ') + (i + 1)"
                class="w-full"
                ><SelectValue /></SelectTrigger
              ><SelectContent
                ><SelectItem
                  v-for="(type, id) in types"
                  :key="id"
                  :value="id"
                  >{{
                    t(
                      type.label,
                      {
                        text: "Text",
                        number: "Zahl",
                        boolean: "Wahr / falsch",
                        list: "Textliste",
                      }[id],
                    )
                  }}</SelectItem
                ></SelectContent
              ></Select
            >
            <Button
              size="icon"
              variant="ghost"
              :aria-label="t('Remove field ', 'Feld entfernen ') + (i + 1)"
              :disabled="fields.length === 1"
              @click="fields.splice(i, 1)"
              ><Trash2
            /></Button>
          </div>
          <Button
            variant="outline"
            size="sm"
            @click="fields.push({ name: '', type: 'text' })"
            ><Plus />{{ t("Add field", "Feld hinzufügen") }}</Button
          >
        </div>
        <div>
          <strong>{{ t("Example response", "Beispielantwort") }}</strong>
          <pre v-if="!problem">{{ example }}</pre>
        </div>
      </template>
      <template v-else>
        <label
          >{{ t("JSON example", "JSON-Beispiel")
          }}<Textarea v-model="pasted" spellcheck="false" rows="9"
        /></label>
        <p v-if="!problem && !canEdit">
          {{
            t(
              "This example uses a structure you can edit directly here, including nested data.",
              "Du kannst diese Struktur mit allen verschachtelten Daten direkt hier bearbeiten.",
            )
          }}
        </p>
      </template>
      <p v-if="problem" role="alert">{{ problem }}</p>
      <p v-else class="note">
        {{
          t(
            "Your prompt keeps its content requirements. JSON takes priority for formatting.",
            "Die inhaltlichen Vorgaben bleiben erhalten. Für das Format hat JSON Vorrang.",
          )
        }}
      </p>
      <div class="actions">
        <Button v-if="existing" variant="ghost" @click="apply(true)">{{
          t("Remove JSON", "JSON entfernen")
        }}</Button>
        <Button class="ml-auto" :disabled="!!problem" @click="apply()">{{
          existing
            ? t("Update JSON", "JSON aktualisieren")
            : t("Add to prompt", "Zum Prompt hinzufügen")
        }}</Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
<style scoped>
.json-builder > * {
  min-width: 0;
}
.json-builder {
  font-size: 14px;
  gap: 14px;
}
.modes,
.shape,
.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.modes {
  background: light-dark(#f2f1f8, #131420);
  padding: 4px;
  border-radius: 10px;
}
.modes button {
  flex: 1;
}
.modes [aria-pressed="true"] {
  background: var(--surface);
  color: var(--purple);
  box-shadow: 0 1px 4px #19162e1c;
}
.actions {
  position: sticky;
  bottom: -24px;
  background: var(--surface);
  padding: 10px 0 16px;
  border-top: 1px solid var(--border);
  margin-bottom: -14px;
}
.shape {
  justify-content: space-between;
  font-weight: 550;
}
.rows {
  display: grid;
  gap: 8px;
  justify-items: start;
}
.row {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 40%) 34px;
  gap: 8px;
  align-items: center;
}
.captions {
  font-weight: 550;
}
pre,
textarea {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 28dvh;
  overflow: auto;
  background: light-dark(#f6f5fc, #141520);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px;
  font: 13px/1.6 monospace;
  margin-top: 6px;
}
label {
  display: block;
}
textarea {
  height: auto;
  resize: vertical;
  min-height: 145px;
}
.note {
  color: light-dark(#605f72, #c0bfd3);
  font-size: 13px;
}
@media (max-width: 480px) {
  .json-builder {
    padding: 16px;
    gap: 10px;
  }
  .actions {
    bottom: -16px;
  }
  .row button[data-slot="button"] svg {
    display: block;
  }
  .row button[data-slot="button"] {
    width: 30px;
  }
  .json-builder pre {
    max-height: 19dvh;
  }
  .row input {
    font-size: 14px;
  }
  .row {
    gap: 4px;
    grid-template-columns: minmax(0, 1fr) 108px 30px;
  }
  .row button,
  .row input {
    padding-inline: 6px;
  }
  .row button {
    font-size: 12px;
  }
  .actions button {
    padding-inline: 8px;
    font-size: 12px;
  }
  .row button svg {
    display: block;
  }
}
</style>
