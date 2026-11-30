import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('preview has HTML document and responsive viewport',()=>{assert.match(html,/<!doctype html>/i);assert.match(html,/name=["']viewport["']/i);assert.match(html,/<\/html>/i)});
test('preview does not call a backend via fetch',()=>assert.doesNotMatch(html,/\bfetch\s*\(/));
test('preview uses browser-local persistence',()=>assert.match(html,/localStorage/));
test('preview does not embed obvious provider secrets',()=>assert.doesNotMatch(html,/sk-(?:proj-)?[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,}/));
