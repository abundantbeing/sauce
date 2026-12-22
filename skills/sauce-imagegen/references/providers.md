# Providers

`sauce_gen.py` uses whatever is set up, in this order, and `check` says which: the Codex CLI's built-in tool, then an `OPENAI_API_KEY`, `GEMINI_API_KEY` (or `GOOGLE_API_KEY`), `REPLICATE_API_TOKEN` or `FAL_KEY`. `--provider` (or `SAUCE_IMAGE_PROVIDER`) picks one; `SAUCE_OPENAI_MODEL`, `SAUCE_GEMINI_MODEL`, `SAUCE_REPLICATE_MODEL` and `SAUCE_FAL_MODEL` change the model. Codex, OpenAI and Gemini take reference images; Replicate and fal leave them out and say so. The post-processing is the same for all of them.

- **An image tool of the agent's own** (a built-in tool or a connected server): `--provider prompt` writes each job's prompt to `_prompts/<name>.txt`. Give it to the tool, save the result as the printed name, then run `sauce_art.py`.
- **Codex as the agent:** call the built-in image tool directly with the same prompts, then copy the file out of `~/.codex/generated_images/` and run `sauce_art.py`.
- **Nothing at all:** the run exits 4 and says what to do. Tell the person, then use their pictures and public-domain pictures of the subject's world (`sourcing.md`), draw what is left (`drawn.md`), and code the directions instead of generating them (`directions.md`). The dealer deals a hero that needs no art (`deal.mjs --no-art`).
