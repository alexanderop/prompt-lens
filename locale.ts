import { ref, computed } from "vue";
import { prompts as english } from "./examples";
import { germanPrompts } from "./german";
const key = "prompt-lens-language";
function initialLanguage(): "de" | "en" {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "de" || saved === "en") return saved;
  } catch {
    /* Storage is optional. */
  }
  return navigator.language.split("-")[0] === "de" ? "de" : "en";
}
export const language = ref(initialLanguage());
document.documentElement.lang = language.value;
export function toggleLanguage() {
  language.value = language.value === "de" ? "en" : "de";
  document.documentElement.lang = language.value;
  try {
    localStorage.setItem(key, language.value);
  } catch {
    /* Keep the choice for this tab. */
  }
}
export function t(en: string, de: string) {
  return language.value === "de" ? de : en;
}
export const prompts = computed(() =>
  language.value === "de" ? germanPrompts : english,
);
