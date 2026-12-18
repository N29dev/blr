/* Run node tools/guide/build.mjs from repository root after wiki edits. */
import {readFileSync,writeFileSync} from 'node:fs';
import {STYLES_WIKI,FLOWS} from '../../wiki/content.mjs';
import {TECHS,POLICY} from '../../tech/data.js';
import {DERIVED_KITS} from '../../wiki/derived-kits.mjs';
import {NAGI_CATALOG} from '../../engine/styles/nagi.mjs';
import {DATA} from '../../nel/data.mjs';
import {moveRecord,moveBody} from '../../wiki/move-reference.mjs';
import {RARE_LUA_REVIEW} from '../../wiki/rare-lua-review.mjs';
import {EPIC_REVIEW} from '../../wiki/epic-review.mjs';
import {getAiku,aikuStats} from '../../engine/styles/aiku.mjs';
import {RSZ_NOTES} from '../../engine/styles/raichi-sendou-zantetsu.mjs';
import {LBI_NOTES} from '../../engine/styles/lorenzo-bunny-igaguri.mjs';
import {PHANTOM_NOTES} from '../../engine/styles/phantom-isagi.mjs';
import {DEMON_NOTES} from '../../engine/styles/demon-shidou.mjs';
import {REAPER_NOTES} from '../../engine/styles/reaper-sae.mjs';
import {MASTER_NOTES} from '../../engine/styles/master-trio.mjs';
import {CKK_NOTES} from '../../engine/styles/charles-kurona-kiyora.mjs';
import {YNN_NOTES} from '../../engine/styles/yukimiya-niko-ness.mjs';
import {KSK_NOTES} from '../../engine/styles/king-shidou-kunigami.mjs';
import {HKO_NOTES} from '../../engine/styles/hiori-karasu-otoya.mjs';
import {STYLE_NOTES,FAST_REACTIONS} from '../../engine/styles/gagamaru-reo.mjs';
const notes={...Object.fromEntries(['raichi','sendou','zantetsu'].map(k=>[k,RSZ_NOTES])),...Object.fromEntries(['don-lorenzo','bunny','igaguri'].map(k=>[k,LBI_NOTES])),...Object.fromEntries(['loki','snuffy','lavinho'].map(k=>[k,MASTER_NOTES])),...Object.fromEntries(['charles','kurona','kiyora'].map(k=>[k,CKK_NOTES])),...Object.fromEntries(['yukimiya','niko','ness'].map(k=>[k,YNN_NOTES])),...Object.fromEntries(['king','shidou','kunigami'].map(k=>[k,KSK_NOTES])),...Object.fromEntries(['hiori','karasu','otoya'].map(k=>[k,HKO_NOTES])),...Object.fromEntries(['gagamaru','reo'].map(k=>[k,STYLE_NOTES])),'phantom-isagi':PHANTOM_NOTES,'demon-shidou':DEMON_NOTES,'reaper-sae':REAPER_NOTES};
function enrich(e,id){
 const lookup=RARE_LUA_REVIEW[id]?.moves;
 const reviewed=lookup?.[[e.name,e.variant,e.kit].join('|')]||lookup?.[e.name]||EPIC_REVIEW[id]?.moves[e.name];
 const description=e.description||notes[id]?.[e.name]||reviewed?.summary||'';
 if(id==='aiku'&&getAiku(e.name)){
  const d=getAiku(e.name);
  return {...e,description:d.note,implementations:e.implementations.map((i,n)=>({...i,stats:n?[]:aikuStats(e.name),checks:[],phases:[]}))};
 }
 if(id==='loki'&&e.name==='Explosive Acceleration')return {...e,description,selection:['Grounded C, with or without the ball.'],implementations:e.implementations.map(i=>({...i,checks:i.checks.filter(c=>c!=='Possession').concat('Grounded')}))};
 if(id==='gagamaru'&&e.name==='Fast Reactions')return {...e,description,implementations:e.implementations.map(i=>({...i,stats:i.stats.filter(s=>!['Cooldown','Normal client cooldown'].includes(s.label)).concat({label:'Cooldown',value:FAST_REACTIONS.cooldown,unit:'s',kind:'Client-derived · reviewed'})}))};
 return {...e,description};
}

const rows=[];
const add=(type,name,url,body,owner='')=>rows.push({type,name,url,body,owner});
const kits={...DERIVED_KITS,...NAGI_CATALOG};
for(const {id,name,groupLabel} of STYLES_WIKI){
 const url='/styles/'+id+'/', parent=id==='easter-kaiser'?'Kaiser':'', kit=kits[id]||(parent?kits.kaiser:null), entries=kit?.entries||[];
 add('style',name,url,(id==='nagi'?'Nagi and NEL Nagi share a kit. Mastery moves are NEL quest upgrades. ':'' )+groupLabel+' · Wiki snapshot\n'+[...new Set(entries.map(e=>e.kit))].map(k=>k+': '+entries.filter(e=>e.kit===k).map(e=>e.name+' ('+e.input+(id==='nagi'&&e.variant?.startsWith('Mastery')?' NEL':'')+')').join(', ')).join('\n'));
 rows.at(-1).rarity=groupLabel;
 for(const [index,e] of entries.entries()){
  const move=moveRecord(enrich(e,parent?'kaiser':id),{index,parent});
  add('move',e.name,url,moveBody(move),name);
  Object.assign(rows.at(-1),{move,anchor:move.id});
 }
 const tech=TECHS.filter(t=>t.styles.includes(name));
 if(tech.length)add('tech',name+' tech','/tech/',POLICY.asOf+' snapshot. Check current rules.\n'+tech.map(t=>t.name+' · '+t.status).join('\n'),name);
}
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#(?:39|x27);/g,"'").replace(/\s+/g,' ').trim();
for(const {id,name,rarity,unobtainable} of FLOWS){
 const html=readFileSync('flows/'+id+'/index.html','utf8');
 const summary=clean(html.match(/class="flow-summary">([\s\S]*?)<\/p>/)?.[1]||'');
 const kpis=[...html.matchAll(/<div class="flow-kpi"><small>(.*?)<\/small><strong>(.*?)<\/strong><span>(.*?)<\/span><\/div>/gs)].map(m=>clean(m[1])+': '+clean(m[2])+' · '+clean(m[3]));
 const parts=[name+' · Rarity: '+rarity+' · '+(unobtainable?'Flagged unobtainable':'Not flagged unobtainable'),summary,...kpis];
 let measurement=null;
 for(const panel of html.matchAll(/<section class="flow-panel">([\s\S]*?)<\/section>/g)){
  const h=clean(panel[1].match(/<h2>(.*?)<\/h2>/)?.[1]||'');
  if(/^(Verified client-path effects|Configured buffs)$/.test(h)){
   for(const m of panel[1].matchAll(/<div class="flow-other-item">([\s\S]*?)<\/div>/g)){
    const title=clean(m[1].match(/<h3>(.*?)<\/h3>/)?.[1]||'');
    const effect=clean(m[1].match(/<p>(.*?)<\/p>/)?.[1]||'');
    if(title&&effect)parts.push(h+' · '+title+': '+effect);
   }
  }
  if(h==='Measured M1 shot power'){
   const m=panel[1].match(/<strong>Fully charged grounded M1([^<]*)<\/strong>[\s\S]*?([\d.]+)\s*→\s*<em>([\d.]+)<\/em>/);
   const note=clean(panel[1].match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1]||'');
   if(m){measurement={base:Number(m[2]),value:Number(m[3]),conditional:!!m[1].trim(),context:'v483 · fully charged grounded M1 · Kaiser, awakening inactive'};parts.push('Measured M1 shot power: '+m[2]+' → '+m[3]+'; '+measurement.context+(measurement.conditional?' · conditional random outcome':'')+'. '+note);}
  }
 }
 add('flow',name,'/flows/'+id+'/',[...new Set(parts.filter(Boolean))].join('\n'));
 Object.assign(rows.at(-1),{rarity,unobtainable,...(measurement?{measurement}:{})});

}
const note='NEL v'+DATA.version+' · Config only. Server calculation unverified.';
for(const [stat,s,a,b,c] of DATA.rubrics)add('nel',stat,'/nel/', 'S ≥ '+s+'   A ≥ '+a+'   B ≥ '+b+'   C ≥ '+c+'   D < '+c+' per match.\n'+note);
add('nel','Salary','/nel/',Object.entries(DATA.salary).map(([k,v])=>k+' · '+v.toLocaleString('en-US')).join('\n')+'\nBase values. '+note);
add('nel','Grades','/nel/',DATA.rubrics.map(([k,...v])=>k+' · '+v.map((n,i)=>DATA.grades[i]+' ≥ '+n).join(', ')).join('\n')+'\n'+note);
const grades=req=>req?Array.from(req).join(' + ')+' or better':'No grade requirement';
const offer='Offers come every 5 games. Academy selection is separate.';
const terms='Contracts last 5, 10 or 15 matches. Base amounts are not guaranteed payouts.';
for(const [team,req,total,base] of DATA.teams){
 add('club',team,'/nel/#teams',[
  req?'Aim for '+grades(req)+' across three stats and an in-game total of at least '+total+'.':'No minimum grades or total required.',
  offer,'Base contract: ¥'+base+'M. '+terms,
  'NEL v'+DATA.version+' planner estimate. Meeting these thresholds does not guarantee an offer.'
 ].join('\n'));
}
add('offers','NEL club offers','/nel/#teams',[offer,...DATA.teams.map(([team,req,total,base])=>team+' · '+grades(req)+' · total ≥ '+total+' · ¥'+base+'M'),terms,note].join('\n'));
for(const [rank,req,yen,spins] of DATA.ranks)
 add('rank',rank,'/nel/#planner',grades(req)+'\nSeason reward: ¥'+yen+'M and '+spins+' lucky spins.\n'+note);
for(const [grade,names] of Object.entries(DATA.speed))
 for(const name of names)add('speed',name,'/nel/#speed','NEL speed grade: '+grade+'. Configured grade, not measured running speed.\n'+note);
writeFileSync('ai/guide.json',JSON.stringify(rows));
console.log(rows.length,rows.find(r=>r.name==='Lightning'),rows.find(r=>r.name==='Blackhole Trap'));
