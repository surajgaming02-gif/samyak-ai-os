import {createHmac,timingSafeEqual} from 'node:crypto';
function key(secret){if(typeof secret!=='string'||Buffer.byteLength(secret)<32)throw new Error('Invalid session secret');return secret}
function sign(body,secret){return createHmac('sha256',key(secret)).update(body).digest('base64url')}
export function issueSession(userId,secret,now=Date.now()){
 if(typeof userId!=='string'||!userId||userId.length>128)throw new Error('Invalid user');
 const body=Buffer.from(JSON.stringify({sub:userId,iat:now,exp:now+3600000})).toString('base64url');
 return body+'.'+sign(body,secret);
}
export function verifySession(token,secret,now=Date.now()){
 try{
 if(typeof token!=='string'||token.length>2048)return null;
 const parts=token.split('.');if(parts.length!==2)return null;
 const [body,sig]=parts;const a=Buffer.from(sig),b=Buffer.from(sign(body,secret));
 if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 const p=JSON.parse(Buffer.from(body,'base64url').toString());
 if(typeof p.sub!=='string'||!p.sub||!Number.isFinite(p.iat)||!Number.isFinite(p.exp)||p.iat>now||p.exp<=now||p.exp-p.iat!==3600000)return null;
 return {userId:p.sub};
 }catch{return null}
}
