import {isProduct} from './products.mjs';
export function validateJob(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false,code:'INVALID_INPUT'};
 const {product,prompt,idempotencyKey}=input;
 if(!isProduct(product)||typeof prompt!=='string'||!prompt.trim()||prompt.length>32000||typeof idempotencyKey!=='string'||!/^[A-Za-z0-9_-]{16,128}$/.test(idempotencyKey))return {ok:false,code:'INVALID_INPUT'};
 if(Object.keys(input).some(k=>!['product','prompt','idempotencyKey'].includes(k)))return {ok:false,code:'UNKNOWN_FIELD'};
 return {ok:true,value:{product,prompt:prompt.trim(),idempotencyKey}};
}
