import test from 'node:test';
import assert from 'node:assert/strict';
import {createApi} from '../apps/api/server.mjs';
test('HTTP API baseline',async()=>{const server=createApi();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));try{const base='http://127.0.0.1:'+server.address().port;const health=await fetch(base+'/health');assert.equal(health.status,200);assert.equal((await health.json()).status,'ok');const catalog=await fetch(base+'/v1/products');const data=await catalog.json();assert.equal(data.products.length,24);assert.ok(data.products.every(p=>!p.available));assert.equal((await fetch(base+'/v1/workspaces')).status,503);assert.equal((await fetch(base+'/unknown')).status,404);}finally{await new Promise(resolve=>server.close(resolve))}});
