#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
source_dir="$root/references/sim/source"
action="${1:-help}"

fail() { printf 'Sim reference: %s\n' "$*" >&2; exit 1; }
require() { command -v "$1" >/dev/null 2>&1 || fail "Install $1 first."; }
usage() {
  cat <<'HELP'
Usage: bash references/sim/local.sh <command>
  fetch   Check out the pinned upstream source
  setup   Install frozen dependencies and run the upstream dev setup wizard
  start   Start the local development servers (foreground)
  status  Report upstream installation status
  doctor  Validate upstream configuration
  config  Report enabled capabilities without printing secrets
  stop    Stop upstream-managed services
  help    Show these commands
HELP
}
case "$action" in
  help|-h|--help) usage; exit 0 ;;
  fetch|setup|start|status|doctor|config|stop) ;;
  *) usage >&2; exit 2 ;;
esac
require git
expected="$(git -C "$root" rev-parse HEAD:references/sim/source)"
if [[ "$action" == fetch || "$action" == setup ]]; then
  git -C "$root" submodule update --init --checkout -- references/sim/source
fi
[[ -f "$source_dir/package.json" && -e "$source_dir/.git" ]] ||
  fail "Run the fetch command first."
actual="$(git -C "$source_dir" rev-parse HEAD)"
[[ "$actual" == "$expected" ]] || fail "Source revision differs from the Samyak Git pin."
[[ "$action" != fetch ]] || { printf 'Checked out Sim %s\n' "$actual"; exit 0; }

require node
require bun
require docker
node -e 'if (+process.versions.node.split(".")[0] < 22) process.exit(1)' ||
  fail "Use Node.js 22 or newer."
[[ "$(bun --version)" == "1.4.4" ]] || fail "Install the pinned Bun 1.4.4 runtime."
docker compose version >/dev/null || fail "Docker Compose is unavailable."
docker info >/dev/null 2>&1 || fail "Start Docker Desktop or Docker Engine."
cd "$source_dir"
# Prevent inherited Samyak database/auth configuration from leaking into the lab.
unset DATABASE_URL REDIS_URL BETTER_AUTH_URL BETTER_AUTH_SECRET NEXT_PUBLIC_APP_URL
unset INTERNAL_API_SECRET ENCRYPTION_KEY API_ENCRYPTION_KEY
unset OPENAI_API_KEY ANTHROPIC_API_KEY
case "$action" in
  setup)
    bun install --frozen-lockfile
    bun run sim-setup --mode dev
    ;;
  start)
    [[ -f apps/sim/.env && -f apps/realtime/.env && -f packages/db/.env ]] ||
      fail "Run setup first."
    exec bun run dev:full
    ;;
  status|doctor|config|stop) exec bun run sim-setup "$action" ;;
esac
