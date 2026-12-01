-- Run as a migration administrator, never as the API login.
-- Provision the login separately and grant it samyak_runtime membership.
BEGIN;
CREATE ROLE samyak_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO samyak_runtime;
REVOKE ALL ON TABLE public.app_users, public.workspaces, public.memberships,
  public.projects, public.jobs, public.conversations, public.messages FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_app_user(), public.can_read_workspace(uuid),
  public.can_write_workspace(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_app_user(), public.can_read_workspace(uuid),
  public.can_write_workspace(uuid) TO samyak_runtime;
GRANT SELECT ON public.workspaces, public.memberships, public.projects,
  public.conversations, public.messages, public.jobs TO samyak_runtime;
GRANT INSERT (workspace_id,id,title) ON public.projects TO samyak_runtime;
GRANT INSERT (workspace_id,project_id,id,title) ON public.conversations TO samyak_runtime;
GRANT INSERT (workspace_id,conversation_id,id,author_id,role,content)
  ON public.messages TO samyak_runtime;
COMMIT;
