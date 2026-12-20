<script setup lang="ts">
import { computed, ref, nextTick } from "vue";
import {
  Layers,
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
  X,
  LockKeyhole,
} from "lucide-vue-next";
import { examples } from "./examples";
import { parsePrompt, headings, fill } from "./prompt";

const dark = ref(document.documentElement.style.colorScheme === "dark");
function toggleTheme() {
  dark.value = !dark.value;
  const theme = dark.value ? "dark" : "light";
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem("prompt-lens-theme", theme);
  } catch {
    // The current tab still uses the selected theme.
  }
}

const selected = ref(0);
const drafts = ref(
  examples.map((example) => ({
    source: example.text,
    values: new Map(Object.entries(example.defaults)),
  })),
);
const source = computed({
  get: () => drafts.value[selected.value].source,
  set: (text: string) => {
    drafts.value[selected.value].source = text;
  },
});
const values = computed(() => drafts.value[selected.value].values);
const parsed = computed(() => parsePrompt(source.value));
const output = computed(() => fill(source.value, values.value));
const editor = ref<HTMLTextAreaElement>();
const dialog = ref<HTMLDialogElement>();
const mode = ref<"section" | "variable" | "reset">("section");
const name = ref("");
const status = ref("");
let timer: number;
function register(key: string, el: unknown) {
  if (el instanceof HTMLInputElement) fields.set(key, el);
  else fields.delete(key);
}
const fields = new Map<string, HTMLInputElement>();
function visual(title: string) {
  const key = title.toLowerCase();
  if (key === "role") return UserRound;
  if (["context", "background", "input"].includes(key)) return BookOpen;
  if (["task", "goal", "instructions"].includes(key)) return Target;
  if (["rules", "constraints", "requirements"].includes(key)) return ListChecks;
  if (["output", "output format", "format"].includes(key)) return LayoutList;
  return Heading;
}
function show(kind: typeof mode.value) {
  mode.value = kind;
  name.value = "";
  dialog.value?.showModal();
  nextTick(() => dialog.value?.querySelector("input")?.focus());
}
function jump(start: number, end = start) {
  const el = editor.value!;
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
async function insert(label: string) {
  const el = editor.value!;
  dialog.value?.close();
  const at = mode.value === "section" ? source.value.length : el.selectionStart;
  const before = source.value.slice(0, at);
  const after = source.value.slice(Math.max(at, el.selectionEnd));
  const prefix =
    mode.value === "variable"
      ? "{{" + label + "}}"
      : (before && !before.endsWith("\n") ? "\n\n" : "") +
        (headings.includes(label) ? label + ":" : "# " + label) +
        "\n";
  source.value = before + prefix + after;
  await nextTick();
  jump(before.length + prefix.length);
}
function reset() {
  status.value = "";
  const example = examples[selected.value];
  source.value = example.text;
  drafts.value[selected.value].values = new Map(
    Object.entries(example.defaults),
  );
  dialog.value?.close();
  nextTick(() => jump(0));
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
      <label class="picker"
        >Examples<select v-model="selected" @change="status = ''">
          <option
            v-for="(example, index) in examples"
            :key="example.title"
            :value="index"
          >
            {{ example.title }}
          </option>
        </select></label
      >
      <button
        class="theme"
        aria-label="Dark mode"
        :aria-pressed="dark"
        :title="dark ? 'Switch to light mode' : 'Switch to dark mode'"
        @click="toggleTheme"
      >
        <Sun v-if="dark" /><Moon v-else />
      </button>
      <button class="reset" @click="show('reset')"><RotateCcw />Reset</button>
      <button class="primary" :disabled="!source.trim()" @click="copy">
        <Check v-if="status === 'Copied'" /><Copy v-else /><span
          aria-live="polite"
          >{{ status || "Copy prompt" }}</span
        >
      </button>
    </div>
  </header>
  <main class="wrap">
    <div class="workspace" :key="selected">
      <section>
        <div class="bar top">
          <h2><PenLine />Editor</h2>
          <button @click="show('section')"><Plus />Section</button
          ><button @click="show('variable')"><Braces />Variable</button>
        </div>
        <textarea
          aria-label="Prompt editor"
          v-model="source"
          ref="editor"
          placeholder="Write or paste your prompt. Add a section to organize it."
        />
        <footer>
          {{ source.trim().split(/\s+/).filter(Boolean).length }} words
          <span>·</span> {{ source.length }} characters
        </footer>
      </section>
      <section>
        <div class="bar top">
          <h2><ScanEye />Preview</h2>
          <small><i />Live</small>
        </div>
        <div class="preview">
          <p v-if="!parsed.blocks.length">
            Your prompt will appear here as you type.
          </p>
          <article
            v-for="block in parsed.blocks"
            :key="block.start"
            :data-kind="block.title.toLowerCase()"
          >
            <button
              class="heading"
              v-if="block.title"
              @click="jump(block.start)"
              title="Jump to this section in the editor"
            >
              <component :is="visual(block.title)" />{{ block.title
              }}<ArrowUpRight class="arrow" />
            </button>
            <div class="line" v-for="(line, index) in block.lines" :key="index">
              <template v-for="token in line" :key="token.offset"
                ><button
                  v-if="token.key"
                  class="chip"
                  @click="fields.get(token.key)?.focus()"
                  :title="'Set ' + token.key"
                >
                  {{ values.get(token.key) || token.key }}</button
                ><span v-else :class="token.kind">{{
                  token.content
                }}</span></template
              >
            </div>
          </article>
        </div>
        <footer>
          <span class="legend">Variable</span
          ><span class="legend limit">Constraint</span
          ><span class="legend amount">Quantity</span>
        </footer>
      </section>
    </div>
    <div class="inputs" v-if="parsed.names.length">
      <h2><Braces />Variables</h2>
      <label v-for="key in parsed.names" :key="key"
        >{{ key
        }}<input
          :ref="(el) => register(key, el)"
          :value="values.get(key)"
          @input="values.set(key, ($event.target as HTMLInputElement).value)"
          :placeholder="'Enter ' + key"
      /></label>
    </div>
    <aside>
      <LockKeyhole />Edits stay in this tab. Copy before leaving.
      {{
        parsed.names.some((k) => !values.get(k))
          ? "Empty variables keep their braces."
          : ""
      }}
    </aside>
  </main>
  <dialog ref="dialog" aria-labelledby="modal">
    <div class="bar">
      <h2 id="modal">
        {{ mode === "reset" ? "Restore the example?" : "Insert a " + mode }}
      </h2>
      <button aria-label="Close" @click="dialog?.close()"><X /></button>
    </div>
    <template v-if="mode === 'reset'"
      ><p>
        This restores “{{ examples[selected].title }}” and its original values.
        Your other drafts stay as they are.
      </p>
      <button class="primary" @click="reset">Restore example</button></template
    >
    <template v-else>
      <div class="options" v-if="mode === 'section'">
        <button v-for="h in headings" :key="h" @click="insert(h)">
          <component :is="visual(h)" />{{ h }}
        </button>
      </div>
      <form @submit.prevent="insert(name.trim())">
        <label
          >{{ mode === "section" ? "Custom heading" : "Variable name"
          }}<input
            required
            pattern="[^{}]+"
            v-model="name"
            :placeholder="mode === 'section' ? 'Audience' : 'city'" /></label
        ><button class="primary" :disabled="!name.trim()">Insert</button>
      </form>
    </template>
  </dialog>
</template>
