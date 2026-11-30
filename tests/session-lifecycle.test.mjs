import test from 'node:test';
import assert from 'node:assert/strict';
import {issueSession,verifySession} from '../packages/security/session.mjs';
import {transitionJob,canTransition} from '../packages/contracts/job-lifecycle.mjs';
const secret='a'.repeat(40);
test('signed session expires and rejects tampering',()=>{const token=issueSession('user1',secret,1000);assert.deepEqual(verifySession(token,secret,2000),{userId:'user1'});assert.equal(verifySession(token,secret,3601000),null);assert.equal(verifySession(token+'x',secret,2000),null);assert.equal(verifySession(token,'b'.repeat(40),2000),null)});
test('job transitions enforce terminal states',()=>{assert.equal(transitionJob({status:'queued'},'running').status,'running');assert.equal(canTransition('succeeded','running'),false);assert.throws(()=>transitionJob({status:'queued'},'succeeded'));assert.equal(canTransition('__proto__','running'),false)});
