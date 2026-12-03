BEGIN;

-- Runtime connections must use a non-owner, non-superuser, NOBYPASSRLS role.
-- Identity is supplied by the trusted API in a transaction-local setting.
CREATE FUNCTION current_app_user() RETURNS uuid
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog
AS $$
  SELECT NULLIF(current_setting('app.user_id', true), '')::uuid
$$;

ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces FORCE ROW LEVEL SECURITY;

CREATE POLICY membership_self_read ON memberships
  FOR SELECT USING (user_id = current_app_user());

CREATE POLICY workspace_member_read ON workspaces
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM memberships m
    WHERE m.workspace_id = workspaces.id
      AND m.user_id = current_app_user()
  ));

CREATE FUNCTION can_read_workspace(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE workspace_id = target AND user_id = public.current_app_user()
  )
$$;

CREATE FUNCTION can_write_workspace(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE workspace_id = target AND user_id = public.current_app_user()
      AND role IN ('owner', 'admin', 'member')
  )
$$;

CREATE POLICY project_read ON projects
  FOR SELECT USING (can_read_workspace(workspace_id));
CREATE POLICY project_insert ON projects
  FOR INSERT WITH CHECK (can_write_workspace(workspace_id));

CREATE POLICY conversation_read ON conversations
  FOR SELECT USING (can_read_workspace(workspace_id));
CREATE POLICY conversation_insert ON conversations
  FOR INSERT WITH CHECK (can_write_workspace(workspace_id));

CREATE POLICY message_read ON messages
  FOR SELECT USING (can_read_workspace(workspace_id));
CREATE POLICY message_user_insert ON messages
  FOR INSERT WITH CHECK (
    can_write_workspace(workspace_id)
    AND author_id = current_app_user()
    AND role = 'user'
  );

-- Job writes and membership administration remain default-deny.
CREATE POLICY job_read ON jobs
  FOR SELECT USING (can_read_workspace(workspace_id));

CREATE INDEX memberships_user_workspace_idx
  ON memberships(user_id, workspace_id);

COMMIT;
