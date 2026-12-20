import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  build: { outDir: "docs" },
  base: "./",
  plugins: [vue()],
});
