BEGIN;
-- Separate trusted worker login; never grant this role to the public API.
CREATE ROLE samyak_worker NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO samyak_worker;
ALTER TABLE public.jobs ADD COLUMN prompt text CHECK (length(prompt) BETWEEN 1 AND 32000),
  ADD COLUMN provider text,
  ADD COLUMN claim_token uuid,
  ADD COLUMN claimed_at timestamptz,
  ADD COLUMN finished_at timestamptz,
  ADD COLUMN result jsonb,
  ADD COLUMN error_code text;
CREATE POLICY worker_job_read ON public.jobs FOR SELECT TO samyak_worker USING (true);
CREATE POLICY worker_job_update ON public.jobs FOR UPDATE TO samyak_worker
  USING (status IN ('queued','running'))
  WITH CHECK (status IN ('running','succeeded','failed'));
GRANT SELECT ON public.jobs TO samyak_worker;
GRANT UPDATE (status,claim_token,claimed_at,finished_at,result,error_code)
  ON public.jobs TO samyak_worker;
CREATE INDEX jobs_worker_queue_idx ON public.jobs (created_at,workspace_id,id)
  WHERE status='queued' AND prompt IS NOT NULL AND provider IS NOT NULL;
COMMIT;
