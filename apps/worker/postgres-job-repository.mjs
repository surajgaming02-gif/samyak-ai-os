import {randomUUID} from 'node:crypto';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function requireIds(workspaceId, jobId) {
  if (!uuid.test(workspaceId) || !uuid.test(jobId)) throw new Error('INVALID_JOB_ID');
}

// Supply a dedicated pool authenticated as samyak_worker, never the API pool.
// Each claim and completion is a single atomic statement. No transaction is
// held open while inference runs.
export function createWorkerJobRepository(pool) {
  return {
    async claimQueued({workspaceId,jobId}) {
      requireIds(workspaceId,jobId);
      const token = randomUUID();
      const {rows} = await pool.query(
        `UPDATE public.jobs SET status='running',claim_token=$3,claimed_at=now()
          WHERE workspace_id=$1 AND id=$2 AND status='queued'
            AND prompt IS NOT NULL AND provider IS NOT NULL
          RETURNING product,prompt,provider,idempotency_key AS "idempotencyKey",
            claim_token AS "claimToken"`,
        [workspaceId,jobId,token]);
      return rows[0] ?? null;
    },
    async finishRunning({workspaceId,jobId,claimToken,status,result,errorCode}) {
      requireIds(workspaceId,jobId);
      if (!uuid.test(claimToken)) throw new Error('INVALID_CLAIM');
      if (!['succeeded','failed'].includes(status)) throw new Error('INVALID_STATUS');
      let payload = null;
      if (status === 'succeeded') {
        payload = JSON.stringify(result);
        if (typeof payload !== 'string' || Buffer.byteLength(payload)>262144)
          throw new Error('INVALID_RESULT');
      } else if (typeof errorCode !== 'string' || !/^[A-Z_]{1,64}$/.test(errorCode)) {
        throw new Error('INVALID_ERROR_CODE');
      }
      const {rowCount} = await pool.query(
        `UPDATE public.jobs SET status=$4,result=$5::jsonb,error_code=$6,
          finished_at=now(),claim_token=NULL
          WHERE workspace_id=$1 AND id=$2 AND claim_token=$3 AND status='running'`,
        [workspaceId,jobId,claimToken,status,payload,status==='failed'?errorCode:null]);
      return rowCount === 1;
    }
  };
}
