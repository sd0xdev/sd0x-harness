#!/usr/bin/env bash
# SessionStart hook: inject namespace guidance + drift sentinel into Claude context
echo "Plugin sd0x-dev-flow: invoke its skills as /sd0x-dev-flow:<skill>; host commands keep their names"

# Plugin root: the resident contract triggers name contracts as skills/… paths, which exist only
# inside the plugin install — this line is how a session in any project resolves them.
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PLUGIN_ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$SCRIPT_DIR/.." 2>/dev/null && pwd)}"
echo "Plugin root: $PLUGIN_ROOT"
echo "Contract paths (skills/…) named in CLAUDE.md and .claude/rules/ resolve under it"
# Printed here because a project that only loads the plugin has no CLAUDE.md or rules to say it.
echo "Give people a result they can understand and use right away. You choose how, not what it must do"
echo "Look it up. If only the user knows, ask once, early, and keep working. No guess or default will do"
# Here, not in a rule file: it reaches every project and is printed again after a compaction.
echo "If whoever gives you a task says they take it in and accept it, person or model, answer to them:"
echo "  what you saw using the result, the evidence that matters, what they must decide"
echo "  Technical calls and gates stay yours. Only their own words count, not a PM named or quoted"
echo "  It ends with the task, or as soon as the user takes it back"
echo "A page that behaves differently keeps a re-runnable test: main path, one failure, recovery"
# The task contract is for work that goes on to a commit or a PR. A recorded choice sends every task
# there; without one, or with an unreadable one, only a request that says so.
FACT=$(node "$PLUGIN_ROOT/scripts/review-state.js" delivery --format=fact 2>/dev/null) || FACT=""
DELIVERY=$(printf '%s' "$FACT" | sed -n 's/^\[DELIVERY\] delivery=\([a-z-]*\) .*/\1/p')
# A running task the user kept short says nothing about the next one: that starts from the repository's choice.
case "$DELIVERY" in
  verify)
    DELIVERY=$(printf '%s' "$FACT" | sed -n 's/^\[DELIVERY\] .* repo=\([a-z-]*\)(.*/\1, once the running task ends/p') ;;
esac
case "$DELIVERY" in
  commit*|draft-pr*) echo "Delivery: $DELIVERY" ;;
  *) echo "Only if the user asks for a commit, push or Draft PR, names a ticket or limits the task:" ;;
esac
echo "  before the first edit Read skills/smart-commit/references/task-contract.md"

# The runner is printed as a runnable, single-quoted path: a project that installed the plugin has no
# scripts/run-skill.sh of its own, and an install path may hold a space or a quote.
RUNNER=$(printf '%s' "$PLUGIN_ROOT/scripts/run-skill.sh" | sed "s/'/'\\\\''/g")
echo "Plugin scripts: bash '$RUNNER' <skill> <script> [args]"
echo "Where a skill says scripts/run-skill.sh, use that path and keep the interpreter the skill names"

# --- Drift sentinel (< 50ms budget) ---
# Detects plugin version mismatch with installed manifest and warns user.
REPO_ROOT=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0
MANIFEST="$REPO_ROOT/.sd0x/install-state.json"

# Skip if no manifest (first-time user or plugin source repo without local install)
[ -f "$MANIFEST" ] || exit 0

# Extract manifest plugin_version (no jq dependency — use grep+sed)
MANIFEST_VER=$(grep -o '"plugin_version"[[:space:]]*:[[:space:]]*"[^"]*"' "$MANIFEST" 2>/dev/null \
  | sed 's/.*"plugin_version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/')
[ -z "$MANIFEST_VER" ] && exit 0

# Resolve current plugin version from plugin root (not CWD) — PLUGIN_ROOT is set above.
CURRENT_VER=""
PLUGIN_JSON="$PLUGIN_ROOT/.claude-plugin/plugin.json"
PKG_JSON="$PLUGIN_ROOT/package.json"

if [ -f "$PLUGIN_JSON" ]; then
  CURRENT_VER=$(grep -o '"version"[[:space:]]*:[[:space:]]*"[^"]*"' "$PLUGIN_JSON" \
    | head -1 | sed 's/.*"\([0-9][^"]*\)".*/\1/')
elif [ -f "$PKG_JSON" ]; then
  CURRENT_VER=$(grep -o '"version"[[:space:]]*:[[:space:]]*"[^"]*"' "$PKG_JSON" \
    | head -1 | sed 's/.*"\([0-9][^"]*\)".*/\1/')
fi

[ -z "$CURRENT_VER" ] && exit 0
[ "$MANIFEST_VER" = "$CURRENT_VER" ] && exit 0

# Version mismatch — emit warning
echo ""
echo "SessionStart hook additional context: ⚠️ Plugin updated ($MANIFEST_VER → $CURRENT_VER). Installed rules/hooks may be outdated. Run \`/sd0x-dev-flow:claude-health --scope sync\` to check."
