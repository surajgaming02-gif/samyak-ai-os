import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createPostgresRepository } from '../apps/api/postgres-repository.mjs';

// Explicit opt-in: this suite requires a fresh disposable database and cluster.
test('PostgreSQL runtime enforces tenant and role boundaries', {
  skip: !process.env.SAMYAK_TEST_DATABASE_URL,
  timeout: 30000
}, async (t) => {
  const { Pool } = await import('pg');
  const admin = new Pool({ connectionString: process.env.SAMYAK_TEST_DATABASE_URL });
  t.after(() => admin.end());
  const existing = await admin.query("SELECT to_regclass('public.workspaces') AS table_name");
  assert.equal(existing.rows[0].table_name, null, 'Use a fresh disposable database');
  for (const migration of [
    '001_workspaces.sql', '002_conversations.sql',
    '003_workspace_policies.sql', '004_runtime_permissions.sql'
  ]) {
    await admin.query(await readFile(new URL('../database/migrations/' + migration, import.meta.url), 'utf8'));
  }
  const [alice, bob, viewer, wa, wb, pa, pb] = Array.from({ length: 7 }, () => randomUUID());
  await admin.query('INSERT INTO app_users(id) VALUES ($1),($2),($3)', [alice,bob,viewer]);
  await admin.query("INSERT INTO workspaces(id,name) VALUES ($1,'A'),($2,'B')", [wa,wb]);
  await admin.query("INSERT INTO memberships VALUES ($1,$2,'owner'),($3,$4,'owner'),($1,$5,'viewer')", [wa,alice,wb,bob,viewer]);
  await admin.query("INSERT INTO projects(workspace_id,id,title) VALUES ($1,$2,'A'),($3,$4,'B')", [wa,pa,wb,pb]);
  // SET ROLE on every checkout exercises actual grants and RLS without creating credentials.
  const runtime = {
    async connect() {
      const connection = await admin.connect();
      try { await connection.query('SET ROLE samyak_runtime'); }
      catch (error) { connection.release(true); throw error; }
      return {
        query: (...args) => connection.query(...args),
        release: () => connection.release(true)
      };
    }
  };
  const repo = createPostgresRepository(runtime);
  await t.test('concurrent owners see only their own workspaces', async () => {
    const [a,b] = await Promise.all([
      repo.transaction(alice, () => repo.listWorkspaces(alice)),
      repo.transaction(bob, () => repo.listWorkspaces(bob))
    ]);
    assert.deepEqual(a.map(x => x.id), [wa]);
    assert.deepEqual(b.map(x => x.id), [wb]);
  });
  await t.test('foreign projects are invisible and cannot be inserted', async () => {
    assert.deepEqual(await repo.transaction(alice, () => repo.listProjects(wb)), []);
    await assert.rejects(repo.transaction(alice, () => repo.createProject({
      workspaceId: wb, id: randomUUID(), title: 'Denied', actorId: alice
    })), { code: '42501' });
  });
  await t.test('viewer can read but cannot write', async () => {
    assert.equal((await repo.transaction(viewer, () => repo.listProjects(wa))).length, 1);
    await assert.rejects(repo.transaction(viewer, () => repo.createProject({
      workspaceId: wa, id: randomUUID(), title: 'Denied', actorId: viewer
    })), { code: '42501' });
  });
  await t.test('owner can create conversation and append message', async () => {
    const id = randomUUID();
    const conversation = await repo.transaction(alice, () => repo.createConversation({
      workspaceId: wa, projectId: pa, id, title: 'Conversation', actorId: alice
    }));
    assert.equal(conversation.id, id);
    const message = await repo.transaction(alice, () => repo.appendUserMessage({
      workspaceId: wa, conversationId: id, userId: alice, content: 'Integration test'
    }));
    assert.equal(message.role, 'user');
    assert.equal(await repo.transaction(bob, () => repo.appendUserMessage({
      workspaceId: wa, conversationId: id, userId: bob, content: 'Denied'
    })), null);
  });
  await t.test('failed transaction rolls back inserted project', async () => {
    const id = randomUUID();
    await assert.rejects(repo.transaction(alice, async () => {
      await repo.createProject({workspaceId: wa,id,title:'Rollback',actorId:alice});
      throw new Error('abort');
    }), /abort/);
    const projects = await repo.transaction(alice, () => repo.listProjects(wa));
    assert.ok(!projects.some(p => p.id === id));
  });
});
