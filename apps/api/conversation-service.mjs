import {validateMessage} from '../../packages/contracts/conversations.mjs';
import {workspaceAccess} from './auth.mjs';
export async function appendMessage({headers,secret,workspaceId,conversationId,input,repository}){const access=await workspaceAccess({headers,secret,workspaceId,action:'write',repository});if(!access.ok)return access;const message=validateMessage(input);if(!message)return {ok:false,status:400};const saved=await repository.appendUserMessage({workspaceId,conversationId,userId:access.userId,content:message.content});return saved?{ok:true,status:201,message:saved}:{ok:false,status:404}}

import {parseMessagePage,shapeMessagePage} from '../../packages/contracts/message-page.mjs';
export async function listMessages({headers,secret,workspaceId,conversationId,params,repository}) {
  const access = await workspaceAccess({headers,secret,workspaceId,action:'read',repository});
  if (!access.ok) return access;
  const page = parseMessagePage(params);
  if (!page) return {ok:false,status:400};
  const rows = await repository.listMessages({workspaceId,conversationId,...page});
  if (rows === null) return {ok:false,status:404};
  return {ok:true,status:200,...shapeMessagePage(rows,page.limit)};
}
