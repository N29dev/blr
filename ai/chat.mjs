import {index,withRoster,label,valid,needsAI,localAnswer,resolveFollowup} from './search.mjs?v=6';
const $=s=>document.querySelector(s), log=$('#log'), form=$('form'), input=$('input'), hint=$('#hint'), clear=$('#clear');
const storage='blr-guide-1';
let history=[],find,busy=false;
function el(parent,tag,text,cls){
 const n=document.createElement(tag);n.textContent=text||'';if(cls)n.className=cls;parent.append(n);return n;
}
function state(){
 $('#welcome').hidden=!!log.children.length;
 clear.hidden=!log.children.length;
 clear.disabled=busy;
 input.disabled=$('form button').disabled=busy||!find;
 for(const b of document.querySelectorAll('.ideas button'))b.disabled=input.disabled;
 hint.textContent=busy?'Checking the wiki and asking AI…':'Unlimited wiki lookups · No personal daily AI limit · AI can make mistakes';
}
function save(){try{localStorage.setItem(storage,JSON.stringify(history.slice(-12)))}catch{}}
function render({q,display,answer,note,local},hits){
 el(log,'div',display||q,'question');
 const box=el(log,'article','','reply');
 if(answer){el(box,'small',local?'Wiki answer':'AI explanation',local?'':'ai');el(box,'p',answer)}
 if(note)el(box,'p',note);
 if(!hits.length){
  el(box,'p','I couldn’t match that to a wiki entry. Try a move, flow or club name like “Trap Shot”, “Lightning flow” or “Bastard offer”.');
 }else{
  el(box,'small',answer?'Sources used · expand for details':hits[0].related?'Related wiki entries':hits[0].type==='catalog'?'Wiki count':hits.some(r=>r.type==='move'||r.type==='flow')?'Wiki · Client data, live values may differ':'Wiki reference');
  for(const r of hits){
   const details=el(box,'details');details.open=!answer;
   el(details,'summary',r.type==='catalog'?label(r):label(r)+' · '+r.type);
   el(details,'p',r.body);
  }
 }
 const sources=el(box,'div','','sources');
 const links=hits.length?new Map(hits.map(r=>[r.url+(r.anchor?'#'+r.anchor:''),r.type==='move'?label(r):r.name])):new Map([['/styles/','Styles'],['/flows/','Flows'],['/nel/','NEL']]);
 for(const [url,title] of links)el(sources,'a',title+' ↗').href=url;
}
async function ask(raw){
 if(busy||!find||!valid(raw))return;
 const display=raw.trim(),q=resolveFollowup(display,history.at(-1)?.q,find);
 const hits=find(q),entry={q,display};
 const direct=localAnswer(q,hits);
 if(direct){entry.answer=direct;entry.local=true;}
 input.value='';
 if(needsAI(q,hits)){
  busy=true;
  const pending=el(log,'div',display,'question');state();window.scrollTo(0,document.body.scrollHeight);
  try{
   const resp=await fetch('https://blr-guide.scp343hey.workers.dev/ask',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({q}),signal:AbortSignal.timeout(22000)});
   if(resp.ok){entry.answer=(await resp.json()).answer;if(!entry.answer)entry.note='No generated answer. Here are the matching wiki entries.';}
   else if(resp.status===429)entry.note='AI is temporarily rate-limited or the shared daily budget is reached. Wiki lookups still work.';
   else throw Error();
  }catch{entry.note='AI is unavailable right now. Here are the matching wiki entries.'}
  pending.remove();busy=false;
 }
 history.push(entry);save();render(entry,hits);state();
 log.lastElementChild.previousElementSibling.scrollIntoView({block:'center'});
}
form.onsubmit=e=>{e.preventDefault();ask(input.value)};
for(const b of document.querySelectorAll('.ideas button'))b.onclick=()=>ask(b.lastChild.textContent);
clear.onclick=()=>{history=[];log.replaceChildren();save();state();input.focus()};
try{
 const rows=await (await fetch('./guide.json?v=5')).json();
 const wiki=await import('../wiki/content.mjs?v=5').catch(()=>null);
 find=index(wiki?withRoster(rows,wiki):rows);
 try{history=JSON.parse(localStorage.getItem(storage)||'[]').filter(t=>valid(t.q)).slice(-12)}catch{}
 for(const entry of history)render(entry,find(entry.q));
 state();
 if(history.length)window.scrollTo(0,document.body.scrollHeight);
}catch{hint.textContent='Wiki unavailable. Reload to try again.'}
