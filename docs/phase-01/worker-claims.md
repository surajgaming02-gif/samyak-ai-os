# Durable worker claim foundation

Migration 005 introduces a separate trusted worker role and nullable job execution fields.
The worker repository implements the existing executeJob interface with atomic conditional
updates and claim-token guarded completion. It does not hold database locks during inference.

The worker role has cross-workspace job access by design and must never be assigned to
the API login or exposed to untrusted callers. Claim tokens protect against stale completion
by cooperating workers; they are not a security boundary against a compromised worker login.
Existing jobs without execution payloads remain unclaimable.

Outstanding: authorized submission and cancellation, worker startup and polling, lease expiry
and reconciliation, frontend job management, live PostgreSQL concurrency and role-isolation
tests. No automatic retry is enabled because duplicate provider effects are not yet reconciled.
Do not deploy this migration to production before those gates pass.
