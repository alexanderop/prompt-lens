# Prompt Lens

[Open the editor](https://alexanderop.github.io/prompt-lens/)

Choose one of six examples or select **Start blank**. Drafts stay separate as you switch. Use **Add section** to insert a heading at the cursor. Short drafts can show optional questions in the preview. Click one to add a heading and type your own answer.

Select a changing detail and choose **Variable** to give it a name. The field starts with the selected value. **Copy prompt** fills in values and keeps empty placeholders intact. Paste the result into your AI chat.

For long prompts, choose **Sections** or click a heading in the preview. Select **Rules** and choose **Lock others** to edit only those instructions. **Editable** allows wording changes. **Variables only** keeps the wording fixed. **Locked** also protects the section’s variables everywhere they occur. **Fill in** shows the remaining fields and editable sections. **Copy prompt** always includes the full text.

Section settings prevent accidental edits. Anyone using the editor can select **Unlock all** in **Sections** to restore full editing, reset and JSON tools. Settings apply to the current draft. Locked variables reopen blank because field values are never saved.

**Save template** stores one template locally in this browser. Check the preview before saving. Text typed directly into the template is saved, including any personal details. Field values are excluded. Reloading opens the saved template with blank fields and clears other edits. Select **Template saved** or **Save template** to remove the saved copy.

Use the sun or moon button in the header to change themes. The first visit follows your device setting. Your browser remembers the theme you choose.

The page runs locally in the browser. A small parser groups headings and a custom Shiki grammar highlights variables, English and German constraint words and quantities. It does not evaluate the prompt or call a model.

See the [three simulated usability sessions](USABILITY.md) for design decisions and limitations.

## Development

Use Node 22.23.4 and pnpm 10.23.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Run `pnpm test` and `pnpm build` before publishing. GitHub Pages serves the generated docs folder on main.

The shared controls use [shadcn-vue](https://www.shadcn-vue.com/) with Reka UI and Tailwind CSS. Components live in `components/ui`, with the theme in `style.css`.

## Build with AI

Open **Build with AI**, describe the desired result and paste optional notes. The builder keeps these fields in memory until you clear it, apply the result or reload. Review the generated facts before applying. Applying replaces **My prompt** and its variable values. The saved template stays unchanged until you explicitly save again.

- **Copy to agent** works without a connection to Ollama. Preview the instructions, copy them into your agent, then paste the reply back into Prompt Lens. Check your agent’s data settings before sharing private material. The page checks that Role, Context, Task, Rules and Output are present in order and contain text. It cannot verify accuracy.
- **Local Ollama** connects only when requested. It lists models at `127.0.0.1:11434/api/tags` and sends the goal and notes to `/api/chat` on Generate. Use a downloaded model with structured output support. The combined input limit is 6,000 characters. For a strict local-only setup disable cloud models. Browser local-network permissions may be required.

For GitHub Pages, quit any running Ollama server first, then run this in a macOS or Linux terminal with a local model installed.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_ORIGINS=https://alexanderop.github.io ollama serve
```

This grants the whole GitHub Pages origin access to the loopback server, including other pages on that origin. Stop the process with Ctrl+C when finished. To avoid granting this access, use Copy to agent or run Prompt Lens locally. See [Ollama configuration](https://docs.ollama.com/faq) and [structured outputs](https://docs.ollama.com/capabilities/structured-outputs).

## Prompt targets

In **Build with AI**, choose **Optimize for**. Select **Use current prompt** to bring in the editor text with its placeholders. The builder excludes separately entered field values. You can also start with a new goal and notes. Review the instructions before copying or generate through Ollama. Applying a result replaces My prompt and clears its field values.

The target changes writing guidance for the agent drafting the prompt. It does not call Claude, change the generator, set reasoning effort or select a model in Claude Code. Choose the [runtime model separately](https://code.claude.com/docs/en/model-config). **Any model** is the default.

The profiles are editorial interpretations of Anthropic’s [Claude Code best practices](https://code.claude.com/docs/en/best-practices) and the [Haiku](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5), [Sonnet](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5) and [Opus](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5) guides. The five sections are Prompt Lens’s format. No quality gain is guaranteed.

Profiles are manually reviewed. When guidance changes, update the versioned labels, source links, instructions and review date together in [targets.ts](targets.ts). Run the tests and compare drafts for the same coding and everyday requests. Check the original constraints, placeholders and final deliverable. Evaluate on the actual target before making performance claims.

## Compare example wording

Choose an example and switch between **Any model**, **Haiku**, **Sonnet** and **Opus** above the editor. **Compare wording** shows the sections that differ from the original example using your current variable values. The model versions are hand-written teaching examples. Switching runs locally without a model call.

Each version keeps its own edits during the session. Variable values are shared across versions of the same example until a version is protected. Unlocking all sections shares its values again. Copy uses the current wording and values. Save template keeps the active wording, placeholders and section settings. For personal or saved drafts, choose the target and use **Build with AI** → **Use current prompt** to request a rewrite.

## Request JSON output

Choose **JSON output** in the Preview toolbar. Start with the suggested fields, change their names and types, and choose one object or a list of objects. **Paste JSON** accepts an example object or array, including nested data. Use fictional sample values because the example becomes part of the copied prompt.

**Add to prompt** keeps the existing output instructions and gives JSON priority for formatting. **Edit JSON** updates or removes the format in the current draft. The instructions travel with saved templates. This is a request to the receiving model. Prompt Lens does not enforce a response schema or validate the model’s eventual answer.
