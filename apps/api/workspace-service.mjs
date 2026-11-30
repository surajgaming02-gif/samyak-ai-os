import { randomUUID } from 'node:crypto';
import { workspaceAccess, authenticate } from './auth.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function titleFrom(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (Object.keys(input).some(key => key !== 'title')) return null;
  if (typeof input.title !== 'string') return null;
  const title = input.title.trim();
  return title.length > 0 && title.length <= 200 ? title : null;
}

export function createWorkspaceService({ repository, secret }) {
  async function access(headers, workspaceId, action) {
    if (!UUID.test(workspaceId)) return { ok: false, status: 400 };
    return workspaceAccess({ headers, secret, workspaceId, action, repository });
  }

  return {
    async listWorkspaces(headers) {
      const identity = authenticate(headers, secret);
      if (!identity) return { ok: false, status: 401 };
      const items = await repository.listWorkspaces(identity.userId);
      return { ok: true, status: 200, items };
    },

    async listProjects(headers, workspaceId) {
      const permission = await access(headers, workspaceId, 'read');
      if (!permission.ok) return permission;
      const items = await repository.listProjects(workspaceId);
      return { ok: true, status: 200, items };
    },

    async createProject(headers, workspaceId, input) {
      const permission = await access(headers, workspaceId, 'write');
      if (!permission.ok) return permission;
      const title = titleFrom(input);
      if (!title) return { ok: false, status: 400 };
      const item = await repository.createProject({
        workspaceId,
        id: randomUUID(),
        title,
        actorId: permission.userId
      });
      return { ok: true, status: 201, item };
    },

    async listConversations(headers, workspaceId, projectId) {
      const permission = await access(headers, workspaceId, 'read');
      if (!permission.ok) return permission;
      if (!UUID.test(projectId)) return { ok: false, status: 400 };
      const items = await repository.listConversations({ workspaceId, projectId });
      return items === null
        ? { ok: false, status: 404 }
        : { ok: true, status: 200, items };
    },

    async createConversation(headers, workspaceId, projectId, input) {
      const permission = await access(headers, workspaceId, 'write');
      if (!permission.ok) return permission;
      const title = titleFrom(input);
      if (!title || !UUID.test(projectId)) return { ok: false, status: 400 };
      const item = await repository.createConversation({
        workspaceId,
        projectId,
        id: randomUUID(),
        title,
        actorId: permission.userId
      });
      return item
        ? { ok: true, status: 201, item }
        : { ok: false, status: 404 };
    }
  };
}
