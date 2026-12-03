BEGIN;
CREATE TABLE app_users (id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE workspaces (id uuid PRIMARY KEY, name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE memberships (workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE, user_id uuid REFERENCES app_users(id) ON DELETE CASCADE, role text NOT NULL CHECK (role IN ('owner','admin','member','viewer')), PRIMARY KEY(workspace_id,user_id));
CREATE TABLE projects (workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE, id uuid NOT NULL, title text NOT NULL CHECK(length(title) BETWEEN 1 AND 200), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(workspace_id,id));
CREATE TABLE jobs (workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, id uuid NOT NULL, product text NOT NULL, status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','running','succeeded','failed','cancelled','awaiting_approval')), idempotency_key text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(workspace_id,id), UNIQUE(workspace_id,idempotency_key));
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs FORCE ROW LEVEL SECURITY;
-- Default deny until authenticated database roles and policies are installed.
COMMIT;
