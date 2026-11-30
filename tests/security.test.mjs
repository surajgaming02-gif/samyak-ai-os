import test from 'node:test';
import assert from 'node:assert/strict';
import {authorize} from '../packages/security/access.mjs';
import {validateJob} from '../packages/contracts/jobs.mjs';
const membership={userId:'u1',workspaceId:'w1',role:'member'};
const request={userId:'u1',workspaceId:'w1',memberships:[membership],action:'write'};
test('member can write only in own workspace',()=>{assert.equal(authorize(request),true);assert.equal(authorize({...request,workspaceId:'w2'}),false);assert.equal(authorize({...request,userId:'u2'}),false)});
test('approval and malformed roles fail closed',()=>{assert.equal(authorize({...request,action:'approve'}),false);assert.equal(authorize({...request,memberships:[{...membership,role:'__proto__'}]}),false);assert.equal(authorize({...request,memberships:[membership,membership]}),false)});
test('job validation rejects client privilege claims',()=>{const input={product:'assistant',prompt:'hello',idempotencyKey:'abcdefghijklmnop'};assert.equal(validateJob(input).ok,true);assert.equal(validateJob({...input,workspaceId:'w2'}).ok,false);assert.equal(validateJob({...input,product:'fake'}).ok,false);assert.equal(validateJob({...input,prompt:' '}).ok,false)});
