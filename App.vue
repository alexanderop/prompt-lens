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
  LockKeyhole, Save,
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
import { parsePrompt, headings, fill, matchingValues,replaceValues } from "./prompt";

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
const storageError=ref("");
try { saved.value=localStorage.getItem(storageKey)??""; } catch { storageError.value="Browser storage unavailable. Copy your prompt before leaving."; }
const selected = ref(saved.value ? ownIndex : 0);
const drafts = ref(
  prompts.map((example) => ({
    source: example.text,
    values: new Map(Object.entries(example.defaults)),
  })),
);
if(saved.value) drafts.value[ownIndex].source=saved.value;
function saveTemplate(text:string) {
 try{
   if(text) localStorage.setItem(storageKey,text);
   else localStorage.removeItem(storageKey);
   saved.value=text;
   storageError.value="";
   dialogOpen.value=false;
 }catch{storageError.value="Could not update browser storage. Your draft is still here."}
}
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
const mode = ref<"section" | "variable" | "reset" | "save">("section");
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
const selection=ref({at:0,text:""});
const replaceAll=ref(false);
const matches=computed(()=>matchingValues(source.value,selection.value.text));
const conflict=computed(()=>{
 if(mode.value!=="variable") return "";
 const {text,at}=selection.value;
 if(/[{}\n]/.test(text) || source.value.lastIndexOf("{{",at-1)>source.value.lastIndexOf("}}",at-1) && at>0) return "Select plain text outside an existing variable.";
 const key=name.value.trim();
 if(text && values.value.get(key) && values.value.get(key)!==text) return "That name already has a different value. Choose another name.";
 return "";
});
function show(kind: typeof mode.value) {
  const el:HTMLTextAreaElement=editor.value!.$el;
  const raw=el.value.slice(el.selectionStart,el.selectionEnd);
  selection.value={at:el.selectionStart+raw.length-raw.trimStart().length,text:raw.trim()};
  replaceAll.value=false;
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
  if(!label||conflict.value) return;
  const {at,text}=selection.value;
  if(mode.value==="variable"){
    const positions=replaceAll.value?matches.value:[at];
    source.value=replaceValues(source.value,positions,text.length,label);
    if(text) values.value.set(label,text);
    pendingCursor=at+label.length+4+positions.filter(i=>i<at).length*(label.length+4-text.length);
  } else {
    const before=source.value.slice(0,at);
    const prefix=(before&&!before.endsWith("\n")?"\n\n":"")+(headings.includes(label)?label+":":"# "+label)+"\n";
    source.value=before+prefix+source.value.slice(at);
    pendingCursor=at+prefix.length;
  }
  dialogOpen.value=false;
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
        <p class="hint">Select text, then choose <strong>Variable</strong> to reuse it.</p>
        <Textarea
          aria-label="Prompt editor"
          v-model="source"
          ref="editor"
          placeholder="What would you like help with? For example, “Plan a dinner for four using what’s in my fridge.”"
        />
        <footer>
          {{ source.trim().split(/\s+/).filter(Boolean).length }} words
          <Button size="sm" variant="ghost" class="ml-auto" @click="show('save')" :disabled="!source.trim()&&!saved"><Save/>{{saved && saved===source ? 'Template saved' : 'Save template'}}</Button>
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
      <LockKeyhole />{{saved ? "One template saved in this browser. Other edits and field values clear on reload." : "Save a template or copy before leaving. Edits clear on reload."}}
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
        mode==="save" ? "Save a template on this device" : mode === "reset" ? (selected===ownIndex ? "Clear your prompt?" : "Restore the example?") : "Insert a " + mode
      }}</DialogTitle>
      <template v-if="mode==='save'">
        <DialogDescription>Save one template in this browser. It opens next time. Field values are excluded, but names or other details typed directly into the text below are saved.</DialogDescription>
        <pre class="template-text">{{source}}</pre>
        <p v-if="saved && saved!==source">Saving will replace your previous template.</p>
        <p v-if="storageError" role="alert">{{storageError}}</p>
        <Button v-if="source.trim() && saved!==source" @click="saveTemplate(source)">{{saved?'Replace saved template':'Save on this device'}}</Button>
        <Button v-if="saved" variant="outline" @click="saveTemplate('')">Remove saved template</Button>
      </template>
      <template v-else-if="mode === 'reset'">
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
            : selection.text ? 'Give “'+selection.text+'” a reusable name. We’ll keep the selected text as its current value.' : "Name the detail that changes each time. Fill in its value below the editor."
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
        <label v-if="mode==='variable' && matches.length>1 && matches.includes(selection.at)" class="repeat"><input type="checkbox" v-model="replaceAll"/>Replace all {{matches.length}} matches</label>
        <p v-if="conflict" role="alert">{{conflict}}</p>
        <form @submit.prevent="insert(name.trim())">
          <label
            >{{ mode === "section" ? "Custom heading" : "Variable name"
            }}<Input
              required
              pattern="[^{}]+"
              v-model="name"
              :placeholder="mode === 'section' ? 'Audience' : 'e.g. client or date'"
          /></label>
          <Button type="submit" :disabled="!name.trim() || !!conflict">Insert</Button>
        </form>
      </template>
    </DialogContent>
  </Dialog>
</template>
