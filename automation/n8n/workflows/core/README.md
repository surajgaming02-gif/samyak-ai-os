# Core workflow export

These are unpublished draft snapshots from the Payoda Academia n8n Cloud project. Never import them over an existing instance without reviewing workflow IDs, sub-workflow references and credential bindings. No credentials or execution data are exported. The master currently disables public/chat/schedule triggers; only development manual intake is intended. The model gateway rejects unconfigured endpoints, approval decisions are disabled, and dependent plans are held. PostgreSQL migrations and verified identity still need independent live testing. This is not production-ready.

Original workflow identifiers and versions are recorded in `manifest.json`. The snapshots preserve credential references if present, not secret values. Rebind all credentials and sub-workflow IDs when importing to a different instance.
