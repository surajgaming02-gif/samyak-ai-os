const byId = id => document.getElementById(id);
let session = null, cursor = null, generation = 0, busy = false;
const list = byId('messages'), notice = byId('notice');
function controls() {
  byId('older').disabled = busy || !session || !cursor;
  byId('send').disabled = busy || !session;
}
function reset() {
  generation++; session = null; cursor = null; busy = false;
  list.replaceChildren(); byId('token').value = ''; byId('content').value = ''; controls();
}
function render(message) {
  const li = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = message.role + ' — ' + message.createdAt;
  const body = document.createElement('p');
  body.textContent = message.content;
  li.append(title,body);
  return li;
}
async function request(active, options = {}, query = '') {
  const response = await fetch(active.path + query,{...options,headers:{Authorization:'Bearer '+active.token,...options.headers},cache:'no-store',redirect:'error'});
  if (!response.ok) throw new Error('Request failed ('+response.status+')');
  return response.json();
}
async function load(older = false) {
  if (!session || busy) return;
  const active = session, version = generation;
  busy = true; controls();
  try {
    const query = new URLSearchParams({limit:'25',...(older ? cursor : {})});
    const page = await request(active,{},'?'+query);
    if (version !== generation) return;
    if (!older) list.replaceChildren();
    for (const message of page.messages) list.append(render(message));
    cursor = page.next;
    notice.textContent = list.children.length+' messages loaded, newest first.';
  } catch (error) {
    if (version === generation) notice.textContent = error.message;
  } finally {
    if (version === generation) {busy = false; controls();}
  }
}
byId('connect').addEventListener('submit',event => {
  event.preventDefault();
  const token = byId('token').value, workspace = byId('workspace').value.trim(), conversation = byId('conversation').value.trim();
  reset();
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(workspace) || !uuid.test(conversation)) {notice.textContent='Enter valid workspace and conversation UUIDs.';return;}
  session = {token,path:'/v1/workspaces/'+workspace+'/conversations/'+conversation+'/messages'};
  void load();
});
byId('older').addEventListener('click',()=>void load(true));
byId('disconnect').addEventListener('click',()=>{reset();notice.textContent='Disconnected.';});
byId('compose').addEventListener('submit',async event=>{
  event.preventDefault();
  if (!session || busy) return;
  const active = session, version = generation;
  busy = true; controls();
  try {
    const data = await request(active,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:byId('content').value})});
    if (version !== generation) return;
    list.prepend(render(data.message)); byId('content').value='';
    notice.textContent='Message saved. No AI response has been requested.';
  } catch(error) {
    if (version === generation) notice.textContent=error.message+'; reload history before retrying.';
  } finally {
    if (version === generation) {busy=false;controls();}
  }
});
