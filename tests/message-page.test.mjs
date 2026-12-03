import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMessagePage,shapeMessagePage} from '../packages/contracts/message-page.mjs';
import {createPostgresRepository} from '../apps/api/postgres-repository.mjs';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const time='2026-12-03T01:00:00.123456Z';
test('page bounds and strict cursor pair',()=>{
  assert.deepEqual(parseMessagePage(new URLSearchParams()),{limit:25,beforeTime:null,beforeId:null});
  for(const query of ['limit=0','limit=101','limit=1&limit=2','beforeId='+id,'unknown=1','limit=1e1']) assert.equal(parseMessagePage(new URLSearchParams(query)),null);
  assert.deepEqual(parseMessagePage(new URLSearchParams({limit:'100',beforeTime:time,beforeId:id})),{limit:100,beforeTime:time,beforeId:id});
});
test('cursor uses last returned row, not lookahead',()=>{
  const rows=[{id,createdAt:time},{id:'b',createdAt:time}];
  assert.deepEqual(shapeMessagePage(rows,1),{messages:[rows[0]],next:{beforeTime:time,beforeId:id}});
  assert.equal(shapeMessagePage(rows,2).next,null);
});
test('repository scopes parent and cursor to workspace with parameterized query',async()=>{
  const calls=[];
  const pool={async connect(){return {async query(sql,values){calls.push({sql,values});return {rows:sql.startsWith('SELECT id FROM conversations')?[{id}]:[]}},release(){}}}};
  const repository=createPostgresRepository(pool);
  await repository.transaction(id,()=>repository.listMessages({workspaceId:id,conversationId:id,limit:25,beforeTime:time,beforeId:id}));
  assert.deepEqual(calls[2].values,[id,id]);
  assert.deepEqual(calls[3].values,[id,id,time,id,26]);
  assert.match(calls[3].sql,/ORDER BY created_at DESC,id DESC/);
});
