import {SEARCH_INDEX,normalizeSearch} from '../wiki/content.mjs';
import {makeSearch} from './rank.mjs';

const input=document.querySelector('#kb-search');
const results=document.querySelector('#kb-search-results');
const count=document.querySelector('#kb-search-count');
const examples=document.querySelector('#examples');
const more=document.querySelector('#more');
let find=makeSearch(SEARCH_INDEX),limit=20,status='Searching articles…';
const build=document.querySelector('meta[name="blr-build"]')?.content;
const element=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el};

function excerpt(body,query){
  const terms=normalizeSearch(query).split(' ').sort((a,b)=>b.length-a.length);
  const text=body.toLowerCase();
  const match=terms.map(t=>text.indexOf(t)).find(i=>i>=0)??0;
  const start=match<115?0:body.lastIndexOf(' ',match-40)+1;
  const end=start+175;
  return (start?'…':'')+body.slice(start,end).trim()+(end<body.length?'…':'');
}
function render(){
  const query=input.value.trim();
  const hits=find(query);
  examples.hidden=!!query&&hits.length>0;
  count.textContent=!query?'':(hits.length?hits.length+' result'+(hits.length===1?'':'s'):
    status?'':'No matches. Try a move name or fewer words.')+' '+status;
  results.replaceChildren();
  for(const item of hits.slice(0,limit)){
    const a=element('a','');
    a.className='kb-category';
    a.href=item.url;
    a.append(element('small',item.kind),element('strong',item.name));
    if(item.body)a.append(element('span',excerpt(item.body,query)));
    results.append(a);
  }
  more.hidden=hits.length<=limit;
}
function restore(){
  input.value=(new URLSearchParams(location.search).get('q')||'').slice(0,160);
  limit=20;
  render();
}
function update(){
  const url=new URL(location.href);
  const q=input.value.trim();
  if(q)url.searchParams.set('q',q);else url.searchParams.delete('q');
  history.replaceState(history.state,'',url);
  limit=20;
  render();
}
input.form.addEventListener('submit',e=>{e.preventDefault();update()});
input.addEventListener('input',update);
window.addEventListener('popstate',restore);
more.onclick=()=>{
  const previous=limit;
  limit+=20;
  render();
  results.children[previous]?.focus();
};
restore();
async function readText(path){
  const response=await fetch('/'+path);
  if(!response.ok)throw Error('Unavailable wiki index');
  return response.text();
}
const read=async path=>JSON.parse(await readText(path));
try{
  // Pages generates a single versioned file. Local source previews use the same builder.
  const rows=build?await read('search/articles.json?v='+build):
    await (await import('./catalog.mjs')).catalog(read,readText);
  find=makeSearch(rows);
  status='';
}catch{
  status='Article text unavailable. Showing title matches only.';
}
render();
