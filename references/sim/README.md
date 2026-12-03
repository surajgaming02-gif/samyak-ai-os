# Sim reference lab

This is an opt-in, local-only research environment. It does not replace Samyak AI OS, participate in the root npm workspace, share its PostgreSQL database, or run on the main preview. The upstream project is pinned as a Git submodule at `source/` (commit `716d49c675fc25df2a012d487ac6e5b4c134e54f`). Upstream code and dependencies must not be counted toward Samyak's original source-line milestone. Preserve upstream copyright and license notices; review component and service terms before commercial reuse.

## Windows (WSL2) / Linux

Install Git, Node.js 22+, Bun 1.4.4 and Docker with Compose in the environment where the commands will run. On Windows enable Docker Desktop's WSL integration and use a WSL terminal, ideally with the checkout on the Linux filesystem. Reserve 12 GB system RAM, 20 GB disk space and 8 GB for Docker. Keep ports 3000, 3002, 5432 and 6379 available for this lab; stop conflicting local services rather than repointing Sim to a Samyak database.

From the Samyak repository root:

```bash
bash references/sim/local.sh fetch
bash references/sim/local.sh setup
```

Review the upstream wizard prompts. Choose local development, skip optional paid/provider services, and use dedicated local database and Redis resources. Setup generates local environment files and manages migrations. If the wizard has not already started the development servers, run:

```bash
bash references/sim/local.sh start
```

Open http://localhost:3000 and create a local account. Realtime uses port 3002. Do not expose this development installation to the public internet.

## Manual commands (same pinned source)

```bash
git submodule update --init --checkout -- references/sim/source
cd references/sim/source
bun install --frozen-lockfile
bun run sim-setup --mode dev
# Only if not already running:
bun run dev:full
```

The wizard is the authoritative setup path; do not replace its generated configuration with generic credentials. If manually managing the database, use the upstream examples under apps/sim, apps/realtime and packages/db. PostgreSQL must include the extensions required by upstream migrations. Run migrations from packages/db using bun run db:migrate. Do not use db:push against existing data.

## Environment map

| Variable | Where / purpose |
| --- | --- |
| DATABASE_URL | All three env files; dedicated Sim PostgreSQL |
| REDIS_URL | App and realtime; dedicated Redis |
| BETTER_AUTH_URL | App and realtime; http://localhost:3000 |
| BETTER_AUTH_SECRET | App and realtime; same generated value |
| NEXT_PUBLIC_APP_URL | App and realtime; http://localhost:3000 |
| INTERNAL_API_SECRET | App and realtime; same generated value |
| ENCRYPTION_KEY | App; generated secret |
| API_ENCRYPTION_KEY | App; separate generated secret |
| PORT | Realtime; 3002 |
| OLLAMA_URL | App; optional local model endpoint |
| OPENAI_API_KEY / ANTHROPIC_API_KEY | Optional app provider credentials; leave unset for no paid API access |

Never commit generated .env files, credentials or local database contents. Keep upstream env examples intact. For manual secret generation use `openssl rand -hex 32` separately for each independent secret. Do not paste secret values into logs. The wizard may generate other required variables; retain them.

## Optional local model

Install Ollama from https://ollama.com/download and run `ollama pull gemma3:4b`. For native development, configure OLLAMA_URL=http://localhost:11434 in the app environment if Ollama is reachable there (WSL may require its host address). Select a supported local model in an agent block. For a Docker-based deployment the host address is typically http://host.docker.internal:11434. Local inference does not replace the optional managed Sim Chat service.

## Verification and shutdown

```bash
bash references/sim/local.sh status
bash references/sim/local.sh doctor
bash references/sim/local.sh config
curl -I http://localhost:3000
git submodule status -- references/sim/source
```

Create a test workspace, save a simple workflow, run a local-model block only if configured, and confirm persistence after a restart. Stop foreground servers with Ctrl+C; use `bash references/sim/local.sh stop` for managed infrastructure. Avoid reset or volume removal unless you intend to delete lab data.

No paid provisioning, provider keys, real customer data or production integration is included. These steps do not certify production readiness.

Upstream setup: https://github.com/simstudioai/sim/tree/716d49c675fc25df2a012d487ac6e5b4c134e54f/packages/sim-setup
Development: https://github.com/simstudioai/sim/blob/716d49c675fc25df2a012d487ac6e5b4c134e54f/.github/CONTRIBUTING.md
