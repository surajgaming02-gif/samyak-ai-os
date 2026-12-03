import {searchCatalog,catalog} from './product-catalog.mjs';
const root=document.querySelector('#catalog'),status=document.querySelector('#status'),search=document.querySelector('#search');
function render(){const items=searchCatalog(search.value);root.replaceChildren();for(const p of items){const a=document.createElement('a');a.className='panel product-card';a.href='/products/'+p.key;const group=document.createElement('span');group.className='eyebrow';group.textContent=p.group;const title=document.createElement('strong');title.textContent=p.title;const note=document.createElement('span');note.className='muted';note.textContent='Integration pending';a.append(group,title,note);root.append(a)}status.textContent=items.length+' products';}
const selected=catalog.find(p=>p.href===location.pathname);
if(selected){document.querySelector('h1').textContent=selected.title;document.querySelector('#directory').textContent='Explore other products';}
search.addEventListener('input',render);document.querySelector('#theme').addEventListener('click',()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark'});render();
