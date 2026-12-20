<script setup lang="ts">
import {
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
import { examples } from "./examples";

defineProps<{ selected: number }>();
const emit = defineEmits<{ choose: [index: number] }>();
const icons = [MapPin, Mail, GraduationCap, ClipboardList, CookingPot, CodeXml];
</script>
<template>
  <div class="picker flex items-center gap-2.5 text-sm font-medium">
    <span id="examples-label">Examples</span>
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
            examples[selected].title
          }}</SelectValue
        >
      </SelectTrigger>
      <SelectContent align="end" class="rounded-xl shadow-lg" :side-offset="4">
        <SelectItem
          v-for="(example, index) in examples"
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
