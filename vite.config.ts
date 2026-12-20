import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  build: { outDir: "docs" },
  base: "./",
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  plugins: [vue(), tailwindcss()],
});
