import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';

// A request-scoped adapter. Never share a transaction between identities.
export function createPostgresRepository(pool) {
  const scope = new AsyncLocalStorage();
  function client() {
    const current = scope.getStore();
    if (!current || !current.active) throw new Error('TRANSACTION_REQUIRED');
    return current;
  }

  async function transaction(userId, operation) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      throw new Error('INVALID_IDENTITY');
    }
    if (scope.getStore()) throw new Error('NESTED_TRANSACTION');
    const connection = await pool.connect();
    const state = { connection, userId, active: true };
    try {
      await connection.query('BEGIN');
      await connection.query("SELECT set_config('app.user_id', $1, true)", [userId]);
      const result = await scope.run(state, operation);
      state.active = false;
      await connection.query('COMMIT');
      return result;
    } catch (error) {
      state.active = false;
      try {
        await connection.query('ROLLBACK');
      } catch {
        connection.release(true);
        state.discarded = true;
      }
      throw error;
    } finally {
      if (!state.discarded) connection.release();
    }
  }

  async function query(sql, values) {
    return (await client().connection.query(sql, values)).rows;
  }

  function assertIdentity(userId) {
    if (client().userId !== userId) throw new Error('IDENTITY_MISMATCH');
  }

  return {
    transaction,
    async membershipsFor(userId, workspaceId) {
      assertIdentity(userId);
      return query(
        'SELECT user_id AS "userId", workspace_id AS "workspaceId", role FROM memberships WHERE user_id=$1 AND workspace_id=$2',
        [userId, workspaceId]
      );
    },
    async listWorkspaces(userId) {
      assertIdentity(userId);
      return query(
        'SELECT w.id, w.name, m.role FROM workspaces w JOIN memberships m ON m.workspace_id=w.id WHERE m.user_id=$1 ORDER BY w.name,w.id LIMIT 200',
        [userId]
      );
    },
    async listProjects(workspaceId) {
      return query(
        'SELECT id, workspace_id AS "workspaceId", title, created_at AS "createdAt" FROM projects WHERE workspace_id=$1 ORDER BY created_at DESC,id LIMIT 200',
        [workspaceId]
      );
    },
    async createProject({workspaceId,id,title,actorId}) {
      assertIdentity(actorId);
      const rows = await query(
        'INSERT INTO projects(workspace_id,id,title) VALUES($1,$2,$3) RETURNING id,workspace_id AS "workspaceId",title,created_at AS "createdAt"',
        [workspaceId,id,title]
      );
      return rows[0];
    },
    async listConversations({workspaceId,projectId}) {
      const parent = await query('SELECT id FROM projects WHERE workspace_id=$1 AND id=$2', [workspaceId,projectId]);
      if (!parent.length) return null;
      return query(
        'SELECT id,project_id AS "projectId",workspace_id AS "workspaceId",title,created_at AS "createdAt" FROM conversations WHERE workspace_id=$1 AND project_id=$2 ORDER BY created_at DESC,id LIMIT 200',
        [workspaceId,projectId]
      );
    },
    async createConversation({workspaceId,projectId,id,title,actorId}) {
      assertIdentity(actorId);
      const rows = await query(
        'INSERT INTO conversations(workspace_id,project_id,id,title) SELECT workspace_id,id,$3,$4 FROM projects WHERE workspace_id=$1 AND id=$2 RETURNING id,workspace_id AS "workspaceId",project_id AS "projectId",title',
        [workspaceId,projectId,id,title]
      );
      return rows[0] ?? null;
    },
    async listMessages({workspaceId,conversationId,limit,beforeTime,beforeId}) {
      const parent = await query('SELECT id FROM conversations WHERE workspace_id=$1 AND id=$2',[workspaceId,conversationId]);
      if (!parent.length) return null;
      // Preserve PostgreSQL microseconds: JS Date truncation can skip cursor rows.
      return query(`SELECT id,role,content,to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt"
        FROM messages WHERE workspace_id=$1 AND conversation_id=$2
        AND ($3::timestamptz IS NULL OR (created_at,id) < ($3::timestamptz,$4::uuid))
        ORDER BY created_at DESC,id DESC LIMIT $5`,
        [workspaceId,conversationId,beforeTime,beforeId,limit+1]);
    },
    async appendUserMessage({workspaceId,conversationId,userId,content}) {
      assertIdentity(userId);
      const rows = await query(
        "INSERT INTO messages(workspace_id,conversation_id,id,author_id,role,content) SELECT workspace_id,id,$3,$4,'user',$5 FROM conversations WHERE workspace_id=$1 AND id=$2 RETURNING id,role,content,created_at AS \"createdAt\"",
        [workspaceId,conversationId,randomUUID(),userId,content]
      );
      return rows[0] ?? null;
    }
  };
}
