BEGIN;

CREATE TABLE conversations (
  workspace_id uuid NOT NULL,
  project_id uuid NOT NULL,
  id uuid NOT NULL,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, project_id)
    REFERENCES projects(workspace_id, id) ON DELETE CASCADE
);

CREATE TABLE messages (
  workspace_id uuid NOT NULL,
  conversation_id uuid NOT NULL,
  id uuid NOT NULL,
  author_id uuid REFERENCES app_users(id),
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (length(content) BETWEEN 1 AND 32000),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, conversation_id)
    REFERENCES conversations(workspace_id, id) ON DELETE CASCADE,
  CHECK (role <> 'user' OR author_id IS NOT NULL)
);

CREATE INDEX conversations_project_idx
  ON conversations(workspace_id, project_id, created_at, id);

CREATE INDEX messages_conversation_idx
  ON messages(workspace_id, conversation_id, created_at, id);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations FORCE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages FORCE ROW LEVEL SECURITY;

COMMIT;
