# Conversation history slice
GET /v1/workspaces/:workspace/conversations/:conversation/messages accepts limit (1–100), and an optional paired beforeTime/beforeId cursor. Results are newest first; the cursor preserves microsecond precision. Existing workspace authorization and transaction-scoped row-level security apply. POST remains user-message-only.
The /conversations page uses an existing bearer session in memory and renders text without HTML injection. Deploy behind a same-origin reverse proxy forwarding /v1 to the API; the standalone web server does not proxy requests. No login issuance, AI response generation, or live database verification is included.
Run npm test and exercise the page against an isolated migrated database before release.
