import {SEARCH_INDEX,STYLES_WIKI} from '../wiki/content.mjs';
import {getStyleMeta} from '../wiki/style-meta.mjs';
import {playerRecords} from '../wiki/player-catalog.mjs';
import {kitLabel} from '../wiki/move-reference.mjs';
import {playerView,isTechnicalStat,readableStat} from '../wiki/player-moves.mjs';

function cleanBody(text=''){
  return String(text)
    .replace(/NEL v48\d\s*·\s*Config only\.\s*Server calculation unverified\./gi,'')
    .replace(/Configured grade,\s*not measured running speed\./gi,'NEL speed grade.')
    .replace(/\s{2,}/g,' ')
    .trim();
}

// Use the same curated names, requirements and stats as the visible move cards.
export async function catalog(read,readText){
  const sections=['mechanics','progression','evolutions','cosmetics','updates','codes'];
  const [records,{flows},...archives]=await Promise.all([
    'ai/guide.json','wiki/flow-data.json',...sections.map(s=>'wiki/records/'+s+'.json')
  ].map(read));
  const styleByUrl=new Map(STYLES_WIKI.map(s=>['/styles/'+s.id+'/',s]));
  const rows=SEARCH_INDEX.filter(x=>x.kind!=='Flow').map(x=>{
    const st=styleByUrl.get(x.url);
    if(!st)return {...x};
    const meta=getStyleMeta(st.id);
    const body=[st.groupLabel,meta.role,meta.availability,meta.summary].filter(Boolean).join(' · ');
    return {...x,body,aliases:[x.aliases||'',st.groupLabel,meta.role].filter(Boolean).join(' ')};
  });
  function add(name,kind,url,parts,aliases=''){
    const body=cleanBody(parts.filter(Boolean).join(' · ').replace(/\s+/g,' '));
    rows.push({name,kind,url,body,aliases});
  }
  for(const style of STYLES_WIKI){
    const url='/styles/'+style.id+'/';
    const moves=playerRecords(records.filter(r=>r.type==='move'&&r.move&&r.url===url));
    for(const r of moves){
      const m=r.move, view=playerView(r);
      const kind=[style.name,kitLabel(m.kit),m.input,r.playerLabel||m.variant].filter(Boolean).join(' · ');
      add(r.name,kind,url+'#'+m.id,[view.description,...view.selection,...m.branches.flatMap(b=>[
        m.branches.length>1&&b.name,...view.checks(b),
        ...b.stats.filter(s=>!isTechnicalStat(s)).map(readableStat).map(s=>[s.label,s.value,s.unit].join(' '))
      ])],'move ability '+style.groupLabel);
    }
  }
  for(const f of flows){
    add(f.name,'Flow','/flows/'+f.id+'/',[f.rarity,f.description,
      ...f.effects.map(x=>x.effect+' '+x.formula),
      ...f.compatibility.styleInteractions.map(x=>x.style+' '+x.effect)]);
  }
  for(const r of records){
    if(['nel','club','offers','rank','speed','tech'].includes(r.type))
      add(r.name,r.type==='tech'?'Tech':'NEL · '+r.type,r.url,[r.body]);
  }
  archives.forEach((entries,i)=>{
    const slug=sections[i], kind=slug[0].toUpperCase()+slug.slice(1);
    for(const r of entries){
      const title=r.title||r.code;
      if(!title) continue;
      const filter=slug==='codes'||slug==='updates'?'?q='+encodeURIComponent(title):'';
      add(title,kind+' · '+r.date,'/'+slug+'/'+filter,[r.text||r.reward]);
    }
  });
  // These articles live in HTML rather than the structured wiki records.
  const [mechanics,guides]=await Promise.all(['mechanics','guides'].map(slug=>readText(slug+'/index.html')));
  const plain=html=>html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
  for(const block of mechanics.matchAll(/<section class="kb-block"(?: id="([\w-]+)")?>([\s\S]*?)<\/section>/g)){
    if(block[1]==='calculator')continue;
    for(const [,name,body] of block[2].matchAll(/<h2>(.*?)<\/h2>([\s\S]*?)(?=<h2>|$)/g)){
      add(plain(name),'Mechanics','/mechanics/'+(block[1]?'#'+block[1]:''),[plain(body)],block[1]==='protection'?'iframes':'');
    }
  }
  // Extract lesson text without executing inline scripts or exposing answer keys.
  for(const [,id,topic,title,body] of guides.matchAll(/^\['([\w-]+)','([^']+)','([^']+)',([\s\S]*?)(?=^\['[\w-]+',|^\];)/gm)){
    const paragraphs=Array.from(body.matchAll(/^'(.+?)',/gm),m=>m[1]);
    add(title,'Guide · '+topic,'/guides/#'+id,paragraphs);
  }
  return rows;
}
