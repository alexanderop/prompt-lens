<script setup lang="ts">
import { t, prompts } from "@/locale";
import {
  PenLine,
  MapPin,
  Mail,
  GraduationCap,
  ClipboardList,
  CookingPot,
  CodeXml,
} from "lucide-vue-next";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { ownIndex } from "./examples";

defineProps<{ selected: number; edited: boolean }>();
const emit = defineEmits<{ choose: [index: number] }>();
const icons = [
  MapPin,
  Mail,
  GraduationCap,
  ClipboardList,
  CookingPot,
  CodeXml,
  PenLine,
];
</script>
<template>
  <div class="picker flex items-center gap-2.5 text-sm font-medium">
    <span id="examples-label">{{ t("Examples", "Beispiele") }}</span>
    <Select
      :model-value="String(selected)"
      @update:model-value="(value) => emit('choose', Number(value))"
    >
      <SelectTrigger
        aria-labelledby="examples-label example-title"
        class="w-[240px] max-[800px]:flex-1 rounded-lg bg-accent/50"
      >
        <SelectValue id="example-title"
          ><component :is="icons[selected]" />{{
            edited && selected !== ownIndex
              ? t("Edited draft", "Bearbeiteter Entwurf")
              : prompts[selected].title
          }}</SelectValue
        >
      </SelectTrigger>
      <SelectContent align="end" class="rounded-xl shadow-lg" :side-offset="4">
        <SelectItem
          v-for="(example, index) in prompts"
          :key="example.title"
          :value="String(index)"
          class="cursor-pointer rounded-md py-2.5 data-[state=checked]:bg-accent data-[state=checked]:text-accent-foreground"
        >
          <component :is="icons[index]" />{{ example.title }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>
