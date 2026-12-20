# Prompt Lens

[Open the editor](https://alexanderop.github.io/prompt-lens/)

Choose one of six examples or select **Start blank**. Drafts stay separate as you switch. Use **Add section** to insert a heading at the cursor. Short drafts can show optional questions in the preview. Click one to add a heading and type your own answer.

Select a changing detail and choose **Variable** to give it a name. The field starts with the selected value. **Copy prompt** fills in values and keeps empty placeholders intact. Paste the result into your AI chat.

**Save template** stores one template locally in this browser. Check the preview before saving. Text typed directly into the template is saved, including any personal details. Field values are excluded. Reloading opens the saved template with blank fields and clears other edits. Select **Template saved** or **Save template** to remove the saved copy.

Use the sun or moon button in the header to change themes. The first visit follows your device setting. Your browser remembers the theme you choose.

The page runs locally in the browser. A small parser groups headings and a custom Shiki grammar highlights variables, English constraint words and quantities. It does not evaluate the prompt or call a model.

See the [three simulated usability sessions](USABILITY.md) for design decisions and limitations.

## Development

Use Node 22.23.4 and pnpm 10.23.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Run `pnpm test` and `pnpm build` before publishing. GitHub Pages serves the generated docs folder on main.

The shared controls use [shadcn-vue](https://www.shadcn-vue.com/) with Reka UI and Tailwind CSS. Components live in `components/ui`, with the theme in `style.css`.
