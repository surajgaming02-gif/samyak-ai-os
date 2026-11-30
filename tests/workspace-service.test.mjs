import test from 'node:test';
import assert from 'node:assert/strict';
import { issueSession } from '../packages/security/session.mjs';
import { createWorkspaceService } from '../apps/api/workspace-service.mjs';

const workspaceId = '11111111-1111-4111-8111-111111111111';
const projectId = '22222222-2222-4222-8222-222222222222';
const secret = 'test-secret-'.repeat(4);

function fixture(role = 'member') {
  const calls = [];
  const repository = {
    async membershipsFor(userId, requestedWorkspace) {
      return requestedWorkspace === workspaceId
        ? [{ userId, workspaceId, role }]
        : [];
    },
    async listWorkspaces(userId) {
      calls.push(userId);
      return [];
    },
    async listProjects(id) {
      calls.push(id);
      return [];
    },
    async createProject(input) {
      calls.push(input);
      return input;
    },
    async listConversations(input) {
      calls.push(input);
      return [];
    },
    async createConversation(input) {
      calls.push(input);
      return input;
    }
  };
  const headers = { authorization: 'Bearer ' + issueSession('user-1', secret) };
  return { service: createWorkspaceService({ repository, secret }), headers, calls };
}

test('unauthenticated requests do not access project storage', async () => {
  const { service, calls } = fixture();
  const result = await service.listProjects({}, workspaceId);
  assert.equal(result.status, 401);
  assert.equal(calls.length, 0);
});

test('viewer cannot create projects', async () => {
  const { service, headers, calls } = fixture('viewer');
  const result = await service.createProject(headers, workspaceId, { title: 'Project' });
  assert.equal(result.status, 403);
  assert.equal(calls.length, 0);
});

test('project identity and actor are server-controlled', async () => {
  const { service, headers, calls } = fixture();
  const rejected = await service.createProject(headers, workspaceId, {
    title: 'Project', actorId: 'attacker'
  });
  assert.equal(rejected.status, 400);
  const result = await service.createProject(headers, workspaceId, { title: ' Project ' });
  assert.equal(result.status, 201);
  assert.equal(result.item.title, 'Project');
  assert.equal(result.item.actorId, 'user-1');
  assert.equal(calls.length, 1);
});

test('cross-workspace access is denied', async () => {
  const { service, headers, calls } = fixture();
  const result = await service.listProjects(headers, projectId);
  assert.equal(result.status, 403);
  assert.equal(calls.length, 0);
});

test('conversation creation carries authenticated scope', async () => {
  const { service, headers } = fixture();
  const result = await service.createConversation(headers, workspaceId, projectId, {
    title: 'Research'
  });
  assert.equal(result.status, 201);
  assert.equal(result.item.workspaceId, workspaceId);
  assert.equal(result.item.projectId, projectId);
});
