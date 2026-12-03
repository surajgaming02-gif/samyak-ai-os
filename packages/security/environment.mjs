export function validateEnvironment(env){
 const mode=env.NODE_ENV??'development';
 if(!['development','test','production'].includes(mode))throw new Error('Invalid NODE_ENV');
 const port=Number(env.PORT??3000);
 if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid PORT');
 if(mode==='production'){
  let db;try{db=new URL(env.DATABASE_URL)}catch{throw new Error('DATABASE_URL required')}
  if(!['postgres:','postgresql:'].includes(db.protocol))throw new Error('Invalid database protocol');
  if(typeof env.SESSION_SECRET!=='string'||env.SESSION_SECRET.length<32)throw new Error('SESSION_SECRET must contain at least 32 characters');
 }
 return Object.freeze({mode,port});
}
