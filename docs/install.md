# Installing

Sauce installs with the skills CLI, as a Claude Code plugin or from a clone: the commands are in the [README](../README.md#install), and this page is the detail.

## With the skills CLI

`npx skills add abundantbeing/sauce --skill '*' -g` installs all eighteen skills for every agent it finds. Add `-a claude-code`, `-a codex` or `-a hermes-agent` to choose agents.

## With the installers

```bash
git clone https://github.com/abundantbeing/sauce.git
cd sauce
./install.sh            # macOS and Linux
./install.ps1           # Windows PowerShell
```

They link the skills into `~/.claude/skills`, `~/.codex/skills` and `~/.hermes/skills` (whichever exist, and following `CLAUDE_CONFIG_DIR`, `CODEX_HOME` and `HERMES_HOME` when they are set). `--targets agents` adds the shared `~/.agents/skills`, which Gemini CLI and others read. Options: `--targets` (`claude`, `codex`, `hermes`, `agents`), `--only` (a comma list of skills), `--dest` (any folder), `--list`, `--uninstall`, `--help`; on Windows the same names with one dash (`-Targets`, `-Help`). They never overwrite a folder that is already there. They say what they linked and where, make the folder of an agent you name with `--targets`, and end with an error when nothing was linked.

## What each part needs

| For | Needs |
|---|---|
| Image generation | Any one of: the Codex CLI with image generation on, or a key for OpenAI, Gemini, Replicate or fal (`python3 skills/sauce-imagegen/scripts/sauce_gen.py check` lists what it found). With none, the prompts are written to files for any tool, and Sauce says which pictures are stand-ins. Python 3.9+ with Pillow and NumPy for post-processing. On Windows the command is `python`, not `python3`. |
| The dealer, the finish gate, the source scan | Node 20+. Nothing to install from npm. |
| The responsive sweep, the speed measure, the tells check, 3D posters | Node 22+ and Chrome, Edge or Chromium. Nothing to install from npm. |
| The reduction film | ffmpeg (the stills and the strip need nothing more). |
| Recolour, contrast, style index | Python 3.9+ (Pillow for the index). |
| Showcase reel | Node 22+, Chrome for Testing and Remotion 4 (`npm i remotion @remotion/cli`); Python 3.9+ with Pillow and ffmpeg for the frames. |
| Everything else | A browser. |
