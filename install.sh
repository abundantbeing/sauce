#!/usr/bin/env bash
set -euo pipefail
usage() {
  cat <<'EOT'
Link the Sauce skills into your agents' skill folders (macOS, Linux). Links, not copies:
a `git pull` here updates every installed skill in place. On Windows use install.ps1.

  ./install.sh                          Claude Code, Codex and Hermes (the ones that exist)
  ./install.sh --targets claude         only Claude Code (claude, codex, hermes, agents);
                                        a folder you name is made if it is missing
  ./install.sh --only sauce,sauce-styles
  ./install.sh --dest /tmp/skills       any folder
  ./install.sh --list
  ./install.sh --uninstall

It says what it linked and where. It ends with an error when nothing was linked.
EOT
}
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILLS="$REPO/skills"
KNOWN_TARGETS="claude codex hermes agents"
targets="claude,codex,hermes"; chosen=""; only=""; dest=""; mode=install

fail() { printf '%s\n' "$@" >&2; exit 2; }
need_value() { [[ $# -ge 2 && -n $2 && $2 != --* ]] || fail "$1 needs a value. Try ./install.sh --help"; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --targets) need_value "$@"; targets="$2"; chosen=yes; shift ;;
    --only) need_value "$@"; only="$2"; shift ;;
    --dest) need_value "$@"; dest="$2"; shift ;;
    --list) mode=list ;;
    --uninstall) mode=uninstall ;;
    -h|--help) usage; exit 0 ;;
    *) fail "unknown option: $1. Try ./install.sh --help" ;;
  esac
  shift
done

folder_for() {
  case "$1" in
    claude) echo "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills" ;;
    codex) echo "${CODEX_HOME:-$HOME/.codex}/skills" ;;
    hermes) echo "${HERMES_HOME:-$HOME/.hermes}/skills" ;;
    agents) echo "$HOME/.agents/skills" ;;
  esac
}

all_skills() { for dir in "$SKILLS"/*/; do if [[ -f $dir/SKILL.md ]]; then basename "$dir"; fi; done; }

closest_skill() {
  all_skills | awk -v typed="$1" '
    function least(a, b, c) { a = a < b ? a : b; return a < c ? a : c }
    function steps(a, b,   i, j, row, m, n) {
      m = length(a); n = length(b)
      for (j = 0; j <= n; j++) row[0, j] = j
      for (i = 1; i <= m; i++) {
        row[i, 0] = i
        for (j = 1; j <= n; j++) row[i, j] = least(row[i - 1, j] + 1, row[i, j - 1] + 1, row[i - 1, j - 1] + (substr(a, i, 1) != substr(b, j, 1)))
      }
      return row[m, n]
    }
    {
      short = $0; sub(/^sauce-/, "", short)
      far = least(steps(typed, $0), steps(typed, short), 99)
      if (NR == 1 || far < best) { best = far; name = $0 }
    }
    END { print name }'
}

wanted=()
if [[ -n $only ]]; then
  IFS=',' read -ra typed <<<"$only"
  for name in "${typed[@]}"; do
    name="${name//[[:space:]]/}"
    [[ -n $name ]] || continue
    [[ -f $SKILLS/$name/SKILL.md ]] || fail "There is no skill called \"$name\". Did you mean $(closest_skill "$name")?" "Nothing was linked. ./install.sh --list shows all of them."
    wanted+=("$name")
  done
  [[ ${#wanted[@]} -gt 0 ]] || fail "--only needs the name of a skill. ./install.sh --list shows all of them."
else
  while IFS= read -r name; do wanted+=("$name"); done < <(all_skills)
fi

if [[ $mode == list ]]; then
  for name in "${wanted[@]}"; do
    printf '%-18s %s\n' "$name" "$(sed -n 's/^description:[[:space:]]*//p' "$SKILLS/$name/SKILL.md" | awk 'NR == 1 { print substr($0, 1, 90) }')"
  done
  exit 0
fi

folders=()
looked=()
if [[ -n $dest ]]; then
  folders=("$dest")
else
  IFS=',' read -ra picked <<<"$targets"
  for target in "${picked[@]}"; do
    target="${target//[[:space:]]/}"
    [[ -n $target ]] || continue
    [[ " $KNOWN_TARGETS " == *" $target "* ]] || fail "There is no target called \"$target\". Use ${KNOWN_TARGETS// /, }, or --dest <folder>."
    folder="$(folder_for "$target")"
    if [[ $mode == install && -z $chosen && ! -d $(dirname "$folder") ]]; then looked+=("$(dirname "$folder")"); else folders+=("$folder"); fi
  done
fi

if [[ ${#folders[@]} -eq 0 ]]; then
  {
    echo "Nothing was linked: no agent folder was found."
    printf '  looked for %s\n' "${looked[@]}"
    echo "Choose one:"
    echo "  ./install.sh --targets claude         makes the folder for that agent (claude, codex, hermes, agents)"
    echo "  ./install.sh --dest <folder>          any skills folder"
  } >&2
  exit 1
fi

total=0
for folder in "${folders[@]}"; do
  count=0
  for name in "${wanted[@]}"; do
    link="$folder/$name"
    ours=""
    [[ -L $link && "$(readlink "$link")" == "$SKILLS"/* ]] && ours=yes
    if [[ $mode == uninstall ]]; then
      if [[ -n $ours ]]; then rm "$link"; echo "removed  $link"; count=$((count + 1)); fi
      continue
    fi
    if [[ -n $ours ]]; then rm "$link"
    elif [[ -L $link ]]; then echo "skip     $link (links somewhere else; remove it first)"; continue
    elif [[ -e $link ]]; then echo "skip     $link (a real folder is there; move it aside first)"; continue
    fi
    mkdir -p "$folder"
    ln -s "$SKILLS/$name" "$link"
    echo "linked   $link"
    count=$((count + 1))
  done
  total=$((total + count))
  if [[ $mode == install && $count -gt 0 ]]; then echo "$count of ${#wanted[@]} skills are linked in $folder"; fi
done

if [[ $mode == uninstall ]]; then
  if [[ $total -eq 0 ]]; then echo "Nothing to remove: no link here points at this copy of Sauce."; else echo "Removed $total links. The skills themselves are still in $SKILLS"; fi
  exit 0
fi
if [[ $total -eq 0 ]]; then
  echo "Nothing was linked: every place was taken (see the lines above). Move those aside and run this again, or choose another folder with --dest <folder>." >&2
  exit 1
fi
echo "Done. Start a new agent session to load the skills."
