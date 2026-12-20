# Prompt Lens

[Open the editor](https://alexanderop.github.io/prompt-lens/)

Choose from six examples in the header. Each keeps its own edits and sample values until refresh. Reset restores only the selected example. Write a prompt on the left. Use the Section button to append a heading, or write your own Markdown heading. Click a heading in the preview to jump back to the editor. Insert a variable like `{{city}}` and fill it in below. Copy prompt uses those values and leaves unfilled placeholders intact.

Use the sun or moon button in the header to change themes. The first visit follows your device setting. Your browser remembers the theme you choose.

The page runs locally in the browser. Refreshing clears edits. A small parser groups headings and a custom Shiki grammar highlights variables, English constraint words and quantities. It does not evaluate the prompt or call a model.

## Development

Use Node 22.23.4 and pnpm 10.23.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Run `pnpm test` and `pnpm build` before publishing. GitHub Pages serves the generated docs folder on main.

The shared controls use [shadcn-vue](https://www.shadcn-vue.com/) with Reka UI and Tailwind CSS. Components live in `components/ui`, with the theme in `style.css`.
