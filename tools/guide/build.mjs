/* Run node tools/guide/build.mjs from repository root after wiki edits. */
import {readFileSync,writeFileSync} from 'node:fs';
import {STYLES_WIKI,FLOWS} from '../../wiki/content.mjs';
import {TECHS,POLICY} from '../../tech/data.js';
import {DERIVED_KITS} from '../../wiki/derived-kits.mjs';
import {NAGI_CATALOG} from '../../engine/styles/nagi.mjs';
import {DATA} from '../../nel/data.mjs';
const rows=[];
const add=(type,name,url,body,owner='')=>rows.push({type,name,url,body,owner});
const kits={...DERIVED_KITS,...NAGI_CATALOG};
for(const {id,name,groupLabel} of STYLES_WIKI){
 const url='/styles/'+id+'/', kit=kits[id], entries=kit?.entries||[];
 add('style',name,url,(id==='nagi'?'Nagi and NEL Nagi share a kit. Mastery moves are NEL quest upgrades. ':'' )+groupLabel+' · Wiki snapshot\n'+[...new Set(entries.map(e=>e.kit))].map(k=>k+': '+entries.filter(e=>e.kit===k).map(e=>e.name+' ('+e.input+(id==='nagi'&&e.variant?.startsWith('Mastery')?' NEL':'')+')').join(', ')).join('\n'));
 rows.at(-1).rarity=groupLabel;
 for(const e of entries){
  const impl=e.implementations?.[0];
  const stats=(e.stats||impl?.stats||[]).filter(x=>!/^Scheduled callback/.test(x.label)).slice(0,6);
  const lines=[e.input+' · '+e.kit+' · '+(e.variant||name),e.condition||e.selection?.join(' '),impl?.checks?.slice(0,2).join(', '),...stats.map(x=>x.label+': '+x.value+(x.unit?' '+x.unit:''))];
  add('move',e.name,url,lines.filter(Boolean).join('\n').slice(0,540),name);
 }
 const tech=TECHS.filter(t=>t.styles.includes(name));
 if(tech.length)add('tech',name+' tech','/tech/',POLICY.asOf+' snapshot. Check current rules.\n'+tech.map(t=>t.name+' · '+t.status).join('\n'),name);
}
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#(?:39|x27);/g,"'").replace(/\s+/g,' ').trim();
for(const {id,name,rarity,unobtainable} of FLOWS){
 const html=readFileSync('flows/'+id+'/index.html','utf8');
 const parts=['flow-kicker','flow-summary','flow-meta','flow-kpis'].map(c=>clean(html.split('class="'+c+'"')[1]?.split(/<\/p>|<\/header>|<\/section>/)[0].replace(/^[^>]*>/,'')||''));
 add('flow',name,'/flows/'+id+'/',parts.filter(Boolean).join('\n'));
 Object.assign(rows.at(-1),{rarity,unobtainable});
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
