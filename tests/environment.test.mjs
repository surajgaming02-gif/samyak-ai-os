import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEnvironment} from '../packages/security/environment.mjs';
test('development defaults',()=>assert.deepEqual(validateEnvironment({}),{mode:'development',port:3000}));
test('invalid ports fail',()=>assert.throws(()=>validateEnvironment({PORT:'65536'})));
test('production requires configuration',()=>assert.throws(()=>validateEnvironment({NODE_ENV:'production'})));
test('production validates without exposing secrets',()=>assert.deepEqual(validateEnvironment({NODE_ENV:'production',DATABASE_URL:'postgresql://localhost/test',SESSION_SECRET:'x'.repeat(32)}),{mode:'production',port:3000}));
