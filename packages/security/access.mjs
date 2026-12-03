const roles=Object.freeze({owner:['read','write','manage','approve'],admin:['read','write','manage','approve'],member:['read','write'],viewer:['read']});
export function authorize({userId,workspaceId,memberships,action}){
 if(typeof userId!=='string'||!userId||typeof workspaceId!=='string'||!workspaceId||!Array.isArray(memberships))return false;
 const matches=memberships.filter(m=>m&&m.userId===userId&&m.workspaceId===workspaceId);
 if(matches.length!==1)return false;
 const role=matches[0].role;
 return Object.hasOwn(roles,role)&&roles[role].includes(action);
}
