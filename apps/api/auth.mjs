import {verifySession} from '../../packages/security/session.mjs';
import {authorize} from '../../packages/security/access.mjs';
export function authenticate(headers,secret){const value=headers?.authorization;if(typeof value!=='string')return null;const match=/^Bearer ([A-Za-z0-9_.-]+)$/.exec(value);return match?verifySession(match[1],secret):null}
export async function workspaceAccess({headers,secret,workspaceId,action,repository}){const session=authenticate(headers,secret);if(!session)return {ok:false,status:401};const memberships=await repository.membershipsFor(session.userId,workspaceId);return authorize({userId:session.userId,workspaceId,action,memberships})?{ok:true,userId:session.userId}:{ok:false,status:403}}
