import {products} from '../../packages/contracts/products.mjs';
const groups={Intelligence:['assistant','mission-control','research','knowledge','translate'],Creative:['design','video','audio','office'],Engineering:['developer','browser','automation','cloud','api'],Business:['marketing','business','commerce','finance','seo','marketplace','enterprise'],Learning:['academy','education','career']};
export const catalog=Object.freeze(products.map(key=>Object.freeze({key,title:key.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join(' '),group:Object.keys(groups).find(g=>groups[g].includes(key)),href:'/products/'+key})));
export function searchCatalog(query=''){const q=query.trim().toLowerCase();return catalog.filter(p=>[p.key,p.title,p.group].some(s=>s.toLowerCase().includes(q)))}
