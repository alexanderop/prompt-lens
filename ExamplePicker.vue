<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import {
  MapPin,
  Mail,
  GraduationCap,
  ClipboardList,
  CookingPot,
  CodeXml,
  Check,
  ChevronDown,
} from "lucide-vue-next";
import { examples } from "./examples";

const props = defineProps<{ selected: number }>();
const emit = defineEmits<{ choose: [index: number] }>();
const icons = [MapPin, Mail, GraduationCap, ClipboardList, CookingPot, CodeXml];
const root = ref<HTMLDivElement>();
const trigger = ref<HTMLButtonElement>();
const list = ref<HTMLDivElement>();
const open = ref(false);

function focusItem(index: number) {
  const items = list.value?.querySelectorAll("button");
  if (items) items[(index + items.length) % items.length].focus();
}
async function show() {
  open.value = true;
  await nextTick();
  focusItem(props.selected);
}
function close() {
  open.value = false;
  trigger.value?.focus();
}
function dismiss(event: Event) {
  if (!root.value?.contains(event.target as Node)) open.value = false;
}
onMounted(() => {
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
});
onUnmounted(() => {
  document.removeEventListener("pointerdown", dismiss);
  document.removeEventListener("focusin", dismiss);
});
</script>

<template>
  <div ref="root" class="picker" @keydown.esc.prevent="close">
    <span id="examples-label">Examples</span>
    <button
      ref="trigger"
      class="trigger"
      aria-labelledby="examples-label example-title"
      aria-haspopup="menu"
      :aria-expanded="open"
      aria-controls="example-menu"
      @click="open ? close() : show()"
      @keydown.down.prevent="show"
      @keydown.up.prevent="show"
    >
      <component :is="icons[selected]" />
      <span id="example-title">{{ examples[selected].title }}</span>
      <ChevronDown class="chevron" />
    </button>
    <div
      v-show="open"
      ref="list"
      id="example-menu"
      role="menu"
      aria-labelledby="examples-label"
      @keydown.home.prevent="focusItem(0)"
      @keydown.end.prevent="focusItem(-1)"
    >
      <button
        v-for="(example, index) in examples"
        :key="example.title"
        role="menuitemradio"
        :aria-checked="selected === index"
        tabindex="-1"
        @click="
          emit('choose', index);
          close();
        "
        @keydown.down.prevent="focusItem(index + 1)"
        @keydown.up.prevent="focusItem(index - 1)"
      >
        <component :is="icons[index]" />
        {{ example.title }}
        <Check v-if="selected === index" class="check" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.picker {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  color: light-dark(#605f72, #c0bfd3);
  font-size: 14px;
  font-weight: 550;
}
.picker button {
  justify-content: flex-start;
  gap: 10px;
  text-align: left;
}
.picker svg {
  display: block;
  width: 17px;
  height: 17px;
}
.trigger {
  width: 238px;
  color: light-dark(#423670, #dfd8ff);
  background: light-dark(#f8f7ff, #292440);
  border-color: light-dark(#ddd7f6, #514477);
}
.trigger:hover,
.trigger[aria-expanded="true"] {
  border-color: var(--purple);
}
.chevron,
.check {
  margin-left: auto;
  color: var(--purple);
}
.trigger[aria-expanded="true"] .chevron {
  transform: rotate(180deg);
}
[role="menu"] {
  position: absolute;
  z-index: 5;
  top: calc(100% + 7px);
  right: 0;
  width: 238px;
  max-height: calc(100dvh - 130px);
  overflow: auto;
  padding: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  border-radius: 13px;
  box-shadow:
    0 12px 36px light-dark(#24204120, #0006),
    0 2px 6px #1511280a;
}
[role="menuitemradio"] {
  border: 0;
  width: 100%;
  padding: 11px 12px;
  color: light-dark(#35344a, #e7e5f6);
  font-weight: 500;
}
[role="menuitemradio"] svg {
  color: light-dark(#74718d, #b3afcd);
}
[role="menuitemradio"]:hover {
  background: light-dark(#f4f4f9, #303145);
}
[aria-checked="true"] {
  background: light-dark(#efeaff, #3c325d);
  color: light-dark(#5932be, #d7c6ff);
  font-weight: 600;
}
[aria-checked="true"] svg {
  color: currentColor;
}
[role="menuitemradio"]:focus-visible {
  outline-offset: -2px;
}
@media (max-width: 800px) {
  .picker {
    order: 1;
    width: 100%;
  }
  .trigger {
    flex: 1;
    width: auto;
  }
  [role="menu"] {
    width: 100%;
  }
}
@media (max-width: 360px) {
  .trigger {
    padding-inline: 8px;
    gap: 5px;
    font-size: 13px;
  }
  .trigger svg:first-child {
    display: none;
  }
}
</style>
