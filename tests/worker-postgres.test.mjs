import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorkerJobRepository} from '../apps/worker/postgres-job-repository.mjs';
const workspaceId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const jobId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const claimToken='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
function fixture(response) {
  const calls=[];
  const repository=createWorkerJobRepository({async query(sql,values){
    calls.push({sql,values}); return response;
  }});
  return {repository,calls};
}
test('claim is scoped and conditional on queued state',async()=>{
  const {repository,calls}=fixture({rows:[{claimToken}]});
  assert.deepEqual(await repository.claimQueued({workspaceId,jobId}),{claimToken});
  assert.match(calls[0].sql,/workspace_id=\$1 AND id=\$2 AND status='queued'/);
  assert.deepEqual(calls[0].values.slice(0,2),[workspaceId,jobId]);
  assert.match(calls[0].values[2],/^[a-f0-9-]{36}$/);
});
test('missing or already claimed job returns null',async()=>{
  const {repository}=fixture({rows:[]});
  assert.equal(await repository.claimQueued({workspaceId,jobId}),null);
});
test('completion requires matching running claim',async()=>{
  const {repository,calls}=fixture({rowCount:0});
  assert.equal(await repository.finishRunning({workspaceId,jobId,claimToken,status:'succeeded',result:{text:'test'}}),false);
  assert.match(calls[0].sql,/claim_token=\$3 AND status='running'/);
  assert.deepEqual(calls[0].values,[workspaceId,jobId,claimToken,'succeeded','{"text":"test"}',null]);
});
test('invalid status, token and oversized result never reach database',async()=>{
  const {repository,calls}=fixture({});
  const base={workspaceId,jobId,claimToken,status:'succeeded',result:{}};
  await assert.rejects(repository.finishRunning({...base,status:'queued'}),/INVALID_STATUS/);
  await assert.rejects(repository.finishRunning({...base,claimToken:'bad'}),/INVALID_CLAIM/);
  await assert.rejects(repository.finishRunning({...base,result:'x'.repeat(262145)}),/INVALID_RESULT/);
  assert.equal(calls.length,0);
});
