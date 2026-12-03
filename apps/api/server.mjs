import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { products } from '../../packages/contracts/products.mjs';
import { createWorkspaceService } from './workspace-service.mjs';
import { authenticate } from './auth.mjs';
import { appendMessage, listMessages } from './conversation-service.mjs';

const errors = {
  400: 'INVALID_INPUT',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  405: 'METHOD_NOT_ALLOWED',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  500: 'INTERNAL_ERROR',
  503: 'AUTH_NOT_CONFIGURED'
};

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw Object.assign(new Error('Unsupported media type'), { status: 415 });
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > 131072) {
      req.resume();
      throw Object.assign(new Error('Payload too large'), { status: 413 });
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

export function createApi({ repository, secret } = {}) {
  const service = repository && secret ? createWorkspaceService({ repository, secret }) : null;
  return createServer(async (req, res) => {
    const requestId = randomUUID();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Request-Id', requestId);
    const send = (status, data) => {
      res.statusCode = status;
      res.end(JSON.stringify(data));
    };
    const fail = status => send(status, {
      error: { code: errors[status] ?? 'INTERNAL_ERROR', requestId }
    });
    const path = (req.url ?? '').split('?')[0];
    const method = req.method;
    try {
      if (method === 'GET' && path === '/health') return send(200, { status: 'ok' });
      if (method === 'GET' && path === '/v1/products') {
        return send(200, { products: products.map(key => ({ key, available: false })) });
      }
      if (!/^\/v1\/workspaces(?:\/|$)/.test(path)) return fail(404);
      if (!service) return fail(503);
      const parts = path.split('/').slice(3);
      const [workspaceId, resource, projectId, nested] = parts;
      const identity = authenticate(req.headers, secret);
      if (!identity) return fail(401);
      const transactional = typeof repository.transaction === 'function';
      if (transactional && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identity.userId)) return fail(401);
      const dispatch = async () => {
      let result;
      if (parts.length === 0 && method === 'GET') {
        result = await service.listWorkspaces(req.headers);
      } else if (parts.length === 2 && resource === 'projects') {
        if (method === 'GET') result = await service.listProjects(req.headers, workspaceId);
        else if (method === 'POST') result = await service.createProject(req.headers, workspaceId, await readJson(req));
        else return { ok: false, status: 405 };
      } else if (parts.length === 4 && resource === 'projects' && nested === 'conversations') {
        if (method === 'GET') result = await service.listConversations(req.headers, workspaceId, projectId);
        else if (method === 'POST') result = await service.createConversation(req.headers, workspaceId, projectId, await readJson(req));
        else return { ok: false, status: 405 };
      } else if (parts.length === 4 && resource === 'conversations' && nested === 'messages') {
        if (method === 'GET') result = await listMessages({headers:req.headers,secret,repository,workspaceId,conversationId:projectId,params:new URLSearchParams((req.url ?? '').split('?').slice(1).join('?'))});
        else if (method === 'POST') result = await appendMessage({ headers: req.headers, secret, repository, workspaceId, conversationId: projectId, input: await readJson(req) });
        else return {ok:false,status:405};
      } else return { ok: false, status: 404 };
      return result;
      };
      const result = transactional
        ? await repository.transaction(identity.userId, dispatch)
        : await dispatch();
      if (!result.ok) return fail(result.status);
      const { ok, status, ...body } = result;
      return send(status, body);
    } catch (error) {
      if (!res.headersSent) return fail([400,413,415].includes(error.status) ? error.status : 500);
      res.destroy();
    }
  });
}
