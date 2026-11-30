import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {products} from '../../packages/contracts/products.mjs';
export function createApi(){
 return createServer((req,res)=>{
  const requestId=randomUUID();
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Request-Id',requestId);
  const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))};
  const path=(req.url??'').split('?')[0];
  if(req.method==='GET'&&path==='/health')return send(200,{status:'ok'});
  if(req.method==='GET'&&path==='/v1/products')return send(200,{products:products.map(key=>({key,available:false}))});
  if(path.startsWith('/v1/workspaces'))return send(503,{error:{code:'AUTH_NOT_CONFIGURED',message:'Workspace API unavailable',requestId}});
  return send(404,{error:{code:'NOT_FOUND',message:'Route not found',requestId}});
 });
}
