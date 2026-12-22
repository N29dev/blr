import {SEARCH_INDEX,normalizeSearch} from '../wiki/content.mjs';
import {makeSearch} from './rank.mjs';

const input=document.querySelector('#kb-search');
const results=document.querySelector('#kb-search-results');
const count=document.querySelector('#kb-search-count');
const examples=document.querySelector('#examples');
const more=document.querySelector('#more');
const filtersHost=document.querySelector('#kb-search-filters');

let find=makeSearch(SEARCH_INDEX),limit=24,status='Loading full index…',activeCat='all';
const build=document.querySelector('meta[name="blr-build"]')?.content;
const element=(tag,value,cls)=>{const el=document.createElement(tag);if(value!=null)el.textContent=value;if(cls)el.className=cls;return el;};

function categoryOf(item){
  const k=item.kind||'';
  if(k==='Style')return 'styles';
  if(k==='Flow')return 'flows';
  if(k==='Mechanics')return 'mechanics';
  if(k==='Tech')return 'tech';
  if(k.startsWith('Guide'))return 'guides';
  if(k.startsWith('NEL'))return 'nel';
  if(k.startsWith('Updates'))return 'updates';
  if(k.startsWith('Codes'))return 'codes';
  if(item.url?.includes('#move-'))return 'moves';
  return 'other';
}

const CATS=[
  ['all','All'],
  ['styles','Styles'],
  ['moves','Moves'],
  ['flows','Flows'],
  ['mechanics','Mechanics'],
  ['guides','Guides'],
  ['nel','NEL'],
  ['updates','Updates'],
  ['codes','Codes'],
  ['tech','Tech']
];

function excerpt(body,query){
  const terms=normalizeSearch(query).split(' ').filter(Boolean).sort((a,b)=>b.length-a.length);
  const text=body.toLowerCase();
  const match=terms.map(t=>text.indexOf(t)).find(i=>i>=0)??0;
  const start=match<115?0:body.lastIndexOf(' ',match-40)+1;
  const end=start+180;
  return (start?'…':'')+body.slice(start,end).trim()+(end<body.length?'…':'');
}

function appendHighlighted(parent,text,query){
  const terms=normalizeSearch(query).split(' ').filter(t=>t.length>=2);
  if(!terms.length){parent.textContent=text;return;}
  const escaped=terms.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const re=new RegExp('('+escaped.join('|')+')','gi');
  let last=0;
  for(const m of text.matchAll(re)){
    if(m.index>last)parent.append(document.createTextNode(text.slice(last,m.index)));
    parent.append(element('mark',m[0]));
    last=m.index+m[0].length;
  }
  if(last<text.length)parent.append(document.createTextNode(text.slice(last)));
}

function renderFilters(hits){
  if(!filtersHost)return;
  if(!hits.length){filtersHost.hidden=true;filtersHost.replaceChildren();return;}
  const counts={all:hits.length};
  for(const h of hits){const c=categoryOf(h);counts[c]=(counts[c]||0)+1;}
  if(activeCat!=='all'&&!counts[activeCat])activeCat='all';
  filtersHost.hidden=false;
  filtersHost.replaceChildren();
  for(const [id,label] of CATS){
    if(id!=='all'&&!counts[id])continue;
    const b=element('button',label+' ('+counts[id]+')','sr-pill');
    b.type='button';
    b.setAttribute('aria-pressed',String(activeCat===id));
    b.onclick=()=>{activeCat=id;limit=24;render();};
    filtersHost.append(b);
  }
}

function render(){
  const query=input.value.trim();
  const allHits=find(query);
  examples.hidden=!!query&&allHits.length>0;
  renderFilters(allHits);
  const hits=activeCat==='all'?allHits:allHits.filter(h=>categoryOf(h)===activeCat);
  if(!query){
    count.textContent=status;
  }else{
    const base=hits.length?hits.length+' result'+(hits.length===1?'':'s'):(status?'':'No matches. Try a move name, style, or fewer words.');
    count.textContent=[base,status].filter(Boolean).join(' · ');
  }
  results.replaceChildren();
  for(const item of hits.slice(0,limit)){
    const a=element('a','');
    a.className='kb-category';
    a.href=item.url;
    const small=element('small',item.kind);
    const strong=element('strong');
    appendHighlighted(strong,item.name,query);
    a.append(small,strong);
    if(item.body){
      const span=element('span');
      appendHighlighted(span,excerpt(item.body,query),query);
      a.append(span);
    }
    results.append(a);
  }
  more.hidden=hits.length<=limit;
}

function restore(){
  input.value=(new URLSearchParams(location.search).get('q')||'').slice(0,160);
  activeCat='all';
  limit=24;
  render();
}
function update(){
  const url=new URL(location.href);
  const q=input.value.trim();
  if(q)url.searchParams.set('q',q);else url.searchParams.delete('q');
  history.replaceState(history.state,'',url);
  activeCat='all';
  limit=24;
  render();
}
input.form.addEventListener('submit',e=>{e.preventDefault();update();});
input.addEventListener('input',update);
input.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'&&results.firstElementChild){e.preventDefault();results.firstElementChild.focus();}
});
results.addEventListener('keydown',e=>{
  const links=[...results.querySelectorAll('a')];
  const idx=links.indexOf(document.activeElement);
  if(idx<0)return;
  if(e.key==='ArrowDown'&&links[idx+1]){e.preventDefault();links[idx+1].focus();}
  if(e.key==='ArrowUp'){e.preventDefault();(links[idx-1]||input).focus();}
});
window.addEventListener('popstate',restore);
more.onclick=()=>{
  const previous=limit;
  limit+=24;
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
  const rows=build?await read('search/articles.json?v='+build):
    await (await import('./catalog.mjs?v=2')).catalog(read,readText);
  find=makeSearch(rows);
  status='';
}catch{
  status='Showing title matches only.';
}
render();
