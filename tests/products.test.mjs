import test from 'node:test';
import assert from 'node:assert/strict';
import {products,isProduct} from '../packages/contracts/products.mjs';
test('24 unique product routes',()=>{assert.equal(products.length,24);assert.equal(new Set(products).size,24);assert.equal(isProduct('assistant'),true);assert.equal(isProduct('unknown'),false)});
