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
  LockKeyhole,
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
import ExamplePicker from "./ExamplePicker.vue";
import { prompts, ownIndex } from "./examples";
import { parsePrompt, headings, fill } from "./prompt";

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

const selected = ref(0);
const drafts = ref(
  prompts.map((example) => ({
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
const editor = ref<InstanceType<typeof Textarea>>();
const dialogOpen = ref(false);
const mode = ref<"section" | "variable" | "reset">("section");
const name = ref("");
const status = ref("");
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
  const key = title.toLowerCase();
  if (key === "role") return UserRound;
  if (["context", "background", "input"].includes(key)) return BookOpen;
  if (["task", "goal", "instructions"].includes(key)) return Target;
  if (["rules", "constraints", "requirements"].includes(key)) return ListChecks;
  if (["output", "output format", "format"].includes(key)) return LayoutList;
  return Heading;
}
const guidance:Record<string,string> = {
 Role:"Who should help? Try “Act as a teacher.”",
 Context:"What matters here? Try “We have one hour.”",
 Task:"What do you need? Try “Plan a lesson.”",
 Rules:"What limits apply? Try “Keep it under €20.”",
 Output:"How should the answer look? Try “Give me a checklist.”",
 Examples:"What should it sound like? Share a sample sentence."
}
async function startOwn(){
 selected.value=ownIndex;
 status.value="";
 await nextTick();
 jump(source.value.length);
}
function show(kind: typeof mode.value) {
  mode.value = kind;
  name.value = "";
  dialogOpen.value = true;
}
function jump(start: number, end = start) {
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
  const el: HTMLTextAreaElement = editor.value!.$el;
  dialogOpen.value = false;
  const at = el.selectionStart;
  const before = source.value.slice(0, at);
  const after = source.value.slice(mode.value === "section" ? at : el.selectionEnd);
  const prefix =
    mode.value === "variable"
      ? "{{" + label + "}}"
      : (before && !before.endsWith("\n") ? "\n\n" : "") +
        (headings.includes(label) ? label + ":" : "# " + label) +
        "\n";
  source.value = before + prefix + after;
  pendingCursor = before.length + prefix.length;
}
function reset() {
  status.value = "";
  const example = prompts[selected.value];
  source.value = example.text;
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
      <ExamplePicker
        :selected="selected" :edited="source!==prompts[selected].text"
        @choose="
          selected = $event;
          status = '';
        "
      />
      <Button
        variant="outline"
        size="icon"
        class="theme"
        aria-label="Dark mode"
        :aria-pressed="dark"
        :title="dark ? 'Switch to light mode' : 'Switch to dark mode'"
        @click="toggleTheme"
      >
        <Sun v-if="dark" /><Moon v-else />
      </Button>
      <Button variant="ghost" class="reset" @click="show('reset')"
        ><RotateCcw />Reset</Button
      >
      <Button class="primary" :disabled="!source.trim()" @click="copy">
        <Check v-if="status === 'Copied'" /><Copy v-else /><span
          aria-live="polite"
          >{{ status || "Copy prompt" }}</span
        >
      </Button>
    </div>
  </header>
  <main class="wrap">
    <div class="intro">
<p v-if="selected!==ownIndex">Edit this example or write your own. Copy the finished prompt into your AI chat.</p>
<p v-else>Describe what you need in your own words. Add details about who it’s for and how you want the answer.</p>
<Button v-if="selected!==ownIndex" variant="outline" size="sm" @click="startOwn"><PenLine/>{{drafts[ownIndex].source ? 'Resume my prompt' : 'Start blank'}}</Button>
</div>
<div class="workspace" :key="selected">
      <section>
        <div class="bar top">
          <h2><PenLine />Editor</h2>
          <Button variant="outline" size="sm" @click="show('section')"
            ><Plus />Section</Button
          ><Button variant="outline" size="sm" @click="show('variable')"
            ><Braces />Variable</Button
          >
        </div>
        <Textarea
          aria-label="Prompt editor"
          v-model="source"
          ref="editor"
          placeholder="What would you like help with? For example, “Plan a dinner for four using what’s in my fridge.”"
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
            Your words will appear here. Try adding a limit like “under 30 minutes” or an answer format like “a shopping list”.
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
          ><span class="legend limit">Limit words</span
          ><span class="legend amount">Numbers &amp; costs</span>
        </footer>
      </section>
    </div>
    <div class="inputs" v-if="parsed.names.length">
      <h2><Braces />Variables</h2>
      <label v-for="key in parsed.names" :key="key"
        >{{ key
        }}<Input
          :ref="(el) => register(key, el)"
          :model-value="values.get(key) ?? ''"
          @update:model-value="values.set(key, String($event))"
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
  <Dialog v-model:open="dialogOpen">
    <DialogContent class="sm:max-w-lg max-h-[90dvh] overflow-y-auto" @close-auto-focus="restoreCursor">
      <DialogTitle>{{
        mode === "reset" ? (selected===ownIndex ? "Clear your prompt?" : "Restore the example?") : "Insert a " + mode
      }}</DialogTitle>
      <template v-if="mode === 'reset'">
        <DialogDescription v-if="selected===ownIndex">This clears your own text and values. Your example drafts stay as they are.</DialogDescription><DialogDescription v-else
          >This restores “{{ prompts[selected].title }}” and its original
          values. Your other drafts stay as they are.</DialogDescription
        >
        <Button @click="reset">{{selected===ownIndex ? 'Clear prompt' : 'Restore example'}}</Button>
      </template>
      <template v-else>
        <DialogDescription>{{
          mode === "section"
            ? "Add one heading at your cursor. Use only the sections that help you."
            : "Reusing a detail? Name it “city” and fill it in once below the editor to update every mention."
        }}</DialogDescription>
        <div class="options" v-if="mode === 'section'">
          <Button
            variant="outline"
            v-for="h in headings"
            :key="h" :aria-label="h"
            @click="insert(h)"
            ><span><component :is="visual(h)" />{{ h }}</span><small>{{guidance[h]}}</small></Button
          >
        </div>
        <form @submit.prevent="insert(name.trim())">
          <label
            >{{ mode === "section" ? "Custom heading" : "Variable name"
            }}<Input
              required
              pattern="[^{}]+"
              v-model="name"
              :placeholder="mode === 'section' ? 'Audience' : 'city'"
          /></label>
          <Button type="submit" :disabled="!name.trim()">Insert</Button>
        </form>
      </template>
    </DialogContent>
  </Dialog>
</template>
