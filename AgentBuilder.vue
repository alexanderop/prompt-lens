<script setup lang="ts">
import { computed, ref } from "vue";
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

defineProps<{ hasDraft: boolean }>();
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
const task = computed(() => handoff(goal.value, material.value));
const problem = computed(() => issue(result.value));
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
    error.value =
      "Copy was blocked. Open the instructions below, select the text and copy it manually.";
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
        error.value =
          "No installed local models found. Install a model in Ollama, then reconnect.";
    } else {
      const draft = await generate(
        model.value,
        goal.value,
        material.value,
        request.signal,
      );
      if (controller !== request) return;
      result.value = draft;
      reviewing.value = true;
    }
  } catch {
    if (controller === request)
      error.value = connect
        ? "Couldn’t reach Ollama. Check the setup below or use Copy to agent."
        : "Generation failed or timed out. Try again with a shorter input or use Copy to agent.";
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
  if (problem.value) return;
  emit("apply", result.value.trim());
  clear();
  close(false);
}
</script>
<template>
  <Dialog :open="open" @update:open="close">
    <DialogTrigger as-child
      ><Button variant="outline" size="sm"
        ><Sparkles />Build with AI</Button
      ></DialogTrigger
    >
    <DialogContent class="builder sm:max-w-xl max-h-[92dvh] overflow-y-auto">
      <DialogTitle>{{
        reviewing ? "Review your prompt" : "Build a prompt with AI"
      }}</DialogTitle>
      <DialogDescription>{{
        reviewing
          ? "Check names, dates and limits against your notes before using this draft."
          : "Paste your notes and describe the result you want. Your agent will turn them into a five-part prompt."
      }}</DialogDescription>
      <template v-if="!reviewing">
        <label
          >What do you need?<Textarea
            v-model="goal"
            :disabled="busy"
            rows="2"
            placeholder="Write a short update for parents. Keep it under 80 words."
        /></label>
        <label
          >Source material (optional)<Textarea
            v-model="material"
            :disabled="busy"
            rows="4"
            placeholder="Paste an email, notes or a rough draft here…"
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
            >{{ choice ? "Local Ollama" : "Copy to agent" }}</Button
          >
        </div>
        <template v-if="local">
          <p>
            Connect to Ollama on this device. Only Generate sends the two fields
            above to the selected model.
          </p>
          <Select v-if="models.length" v-model="model" :disabled="busy"
            ><SelectTrigger class="w-full" aria-label="Local model"
              ><SelectValue /></SelectTrigger
            ><SelectContent
              ><SelectItem v-for="item in models" :key="item" :value="item">{{
                item
              }}</SelectItem></SelectContent
            ></Select
          >
          <p v-if="tooLong" role="alert">
            Shorten the two fields to 6,000 characters total or use Copy to
            agent.
          </p>
          <Button v-if="busy" variant="outline" @click="cancel"
            ><LoaderCircle class="animate-spin" />Cancel
            {{ model ? "generation" : "connection" }}</Button
          >
          <Button v-else-if="!model" @click="run(true)"
            >Connect to Ollama</Button
          >
          <Button v-else :disabled="!goal.trim() || tooLong" @click="run(false)"
            ><Sparkles />Generate prompt</Button
          >
          <details :open="!!error">
            <summary>Ollama setup</summary>
            <p>
              Run Ollama with a downloaded model and allow local network access
              in your browser. If Ollama is already running, quit it before
              starting this command in a macOS or Linux terminal.
            </p>
            <code
              >OLLAMA_NO_CLOUD=1 OLLAMA_ORIGINS=https://alexanderop.github.io
              ollama serve</code
            >
            <p>
              This allows pages on alexanderop.github.io to access Ollama while
              the command runs. Stop it with Ctrl+C. You can also use Copy to
              agent without changing settings.
            </p>
          </details>
        </template>
        <template v-else>
          <p>
            Copy instructions and both fields into your preferred agent, then
            paste its reply here. Check where your agent sends data before
            sharing sensitive notes.
          </p>
          <Button :disabled="!goal.trim()" @click="copyBrief"
            ><Copy />Copy instructions</Button
          >
          <details>
            <summary>Preview instructions</summary>
            <pre>{{ task }}</pre>
          </details>
          <Button
            variant="outline"
            @click="
              reviewing = true;
              copied = false;
              error = '';
            "
            >Paste an existing reply</Button
          >
        </template>
      </template>
      <template v-else>
        <p v-if="copied" role="status">
          Instructions copied. Paste them into your agent, then bring its reply
          back here.
        </p>
        <label
          >Agent reply<Textarea
            v-model="result"
            rows="10"
            placeholder="Paste the five sections here…"
        /></label>
        <p :role="result.trim() && problem ? 'alert' : undefined">
          {{
            result.trim() && problem
              ? problem
              : "Role · Context · Task · Rules · Output"
          }}
        </p>
        <p v-if="hasDraft">
          Applying this replaces “My prompt” and its field values. Saved
          templates and examples stay unchanged.
        </p>
        <div class="flex flex-wrap justify-between gap-2">
          <Button
            variant="outline"
            @click="
              reviewing = false;
              copied = false;
            "
            ><ArrowLeft />Back</Button
          >
          <Button :disabled="!!problem" @click="apply">{{
            hasDraft ? "Replace my prompt" : "Open in editor"
          }}</Button>
        </div>
      </template>
      <p v-if="error" role="alert">{{ error }}</p>
      <button
        v-if="!busy && (goal || material || result)"
        class="text-xs underline justify-self-start"
        @click="clear"
      >
        Clear builder
      </button>
    </DialogContent>
  </Dialog>
</template>
<style scoped>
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
