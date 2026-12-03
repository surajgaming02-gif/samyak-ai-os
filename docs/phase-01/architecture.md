# Phase 01 — Architecture baseline
Status: proposed, pending validation. Existing main is a static HTML preview with browser-local state; no server API calls were found in the inspected index.html. This is not an audit of the separate Samyak Guru production system.
## Decisions
Use a modular TypeScript monorepo: apps/web (Next.js), apps/api (server-side API), apps/worker (queued jobs), packages/contracts, packages/ui, packages/security. Start with a modular monolith, split services only on measured need. PostgreSQL is authoritative; Redis is optional for queues/cache; private object storage for files. AI provider keys remain server-side. No cross-product database access without explicit authorization.
## Product boundaries
Assistant, Mission Control, Research, Developer, Design, Video, Audio, Marketing, Office, Business, Academy, Education, Browser, Automation, Commerce, Career, Finance, Translate, Knowledge, SEO, Cloud, Marketplace, API, Enterprise. Each has its own route, permission and entitlement; unavailable functionality is explicitly disabled.
## Environments
Local uses disposable data; staging uses separate credentials and synthetic fixtures; production uses separate databases and secrets. Existing Render main deployment remains unchanged. Promote reviewed commits only; retain rollback SHA. No production education data imported until owner-approved interface and backup plan.
## Security
Tenant identity derived from authenticated session, never request body. Enforce membership on every query and object access. Provider calls use quotas and timeouts. External side effects require approval. Workers use idempotency, bounded retries and isolated execution. Audit events exclude secrets and raw sensitive prompts.
## Release gates
Typecheck, lint, unit tests, contract tests, tenant isolation tests, accessibility, dependency/license review, migration rehearsal, rollback and staging smoke tests. No production promotion with critical findings.
