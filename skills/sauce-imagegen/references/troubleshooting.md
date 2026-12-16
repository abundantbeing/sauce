# Troubleshooting Codex image generation

| Symptom | Cause | Fix |
|---|---|---|
| `codex exec` hangs with no output | Codex waits on an open stdin | The generator sends the prompt on stdin and closes it. If you run Codex by hand, add `< /dev/null` or pass `-` and pipe the prompt. |
| Codex says "done" and no file appears in the project | Its sandbox refuses to copy out of `~/.codex/generated_images` | Never ask Codex to save. The generator reads the thread id from `--json` and copies `~/.codex/generated_images/<thread-id>/*.png` itself. |
| `The '<model>' model is not supported when using Codex with a ChatGPT account` | The user's config pins a model the login cannot use | The generator runs `--ignore-user-config -m gpt-5.6-sol`. Override with `SAUCE_CODEX_MODEL`; current slugs are in `~/.codex/models_cache.json`. |
| `You've hit your usage limit ... try again at 2:34 PM` | ChatGPT plan quota | The generator stops the batch and prints the time (exit code 3). Build everything else with honest fallbacks, then rerun the same manifest later: finished images are skipped. |
| Prompt arrives mangled on Windows | A `.cmd` shim passes arguments through cmd.exe | The generator runs `node .../@openai/codex/bin/codex.js` directly and sends the prompt on stdin. |
| Each image takes several minutes | High reasoning effort from the user config | The generator uses `model_reasoning_effort="low"`. About one minute per image. |
| `Exceeded skills context budget` in the log | Codex loads every installed Codex skill | Harmless; the image is still made. |
| The image has text or letters in it | The style block or subject invited it | Keep "no text, letters, numbers, logos or watermarks" in the style block; remove words like "sign", "poster", "label" from the subject or say "blank". |
| The set drifts in colour | Paraphrased style blocks, no reference | Same block word for word; attach the hero as `refs`. |
| The plate runs to the edges | The scene filled the frame | Say "the scene ends before the edges, with empty paper on all four sides" (the `plate` kind does), or use it full-bleed on purpose. |
| A dark twin looks muddy | The default invert filter does not suit the inks | Try `--dark same`, or a gentler filter such as `invert(1) hue-rotate(180deg) brightness(.85)`. |
| Parallel jobs grab each other's images | Collecting "the newest file" | The generator collects by thread id, which is safe in parallel. Keep `--jobs` at 2 to 3 to stay under rate limits. |

To see exactly what happened, read `<out>/_logs/<name>.jsonl` (Codex's events and errors) and `<out>/_logs/<name>.json` (the prompt, thread, model and time for every finished image).
