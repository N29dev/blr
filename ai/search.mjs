import neighbors from './related.mjs';
export const norm=s=>s.toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 .replace(/\bblack hole\b/g,'blackhole').replace(/\bla boba\b/g,'laboba')
 .replace(/наги/g,'nagi').replace(/кайзер/g,'kaiser').replace(/иса[гд]и/g,'isagi').replace(/молния/g,'lightning').replace(/удар[аы]?\b/gu,'shooting');
const has=(q,s)=>(' '+q+' ').includes(' '+s+' ');
const clubAliases={
 'bastard munchen':['bastard','munchen','munich','bm','bastardmunchen','бастард','бм'],
 'pxg':['p x g','paris x gen','пхг'],arsenaly:['arsenal','арсенал'],
 real:['real madrid','real fc','реал'],manshine:['manshine city','manshin','маншайн'],
 barcha:['barca','барча'],ubers:['uber','уберс']
};
// Group the public wiki records at query time. Counts never come from a prompt.
export function withRoster(rows,{STYLES_WIKI,FLOWS}){
 const byUrl=new Map(rows.map(r=>[r.type+r.url,r]));
 const merge=(type,r)=>{
  const url='/'+type+'s/'+r.id+'/';
  return {...byUrl.get(type+url),type,name:r.name,url,owner:'',
   body:byUrl.get(type+url)?.body||r.groupLabel||r.rarity,
   rarity:r.groupLabel||r.rarity,unobtainable:r.unobtainable};
 };
 return [...rows.filter(r=>!['style','flow'].includes(r.type)),
  ...STYLES_WIKI.map(r=>merge('style',r)),...FLOWS.map(r=>merge('flow',r))];
}
const groups=[
 ['flow',/\bflows?\b|флоу/,'Flows','/flows/'],
 ['style',/\bstyles?\b|стил[ьяеи]/,'Styles','/styles/'],
 ['move',/\b(moves?|ability|abilities|skills?)\b/,'Ability entries','/abilities/'],
 ['club',/\b(clubs?|teams?)\b/,'Clubs','/nel/#teams']
];
function summarize(q,list){
 const count=/\b(how many|number of|amount of|count|total|quantity|list|show all|all|what are the)\b|сколько|список/.test(q);
 if(!count||/\b(best|worst|recommend|compare|should|better)\b/.test(q))return [];
 const out=[];
 for(const [type,pattern,title,url] of groups){
  if(!pattern.test(q))continue;
  let subset=list.filter(r=>r.type===type),scope=[];
  const tiers=[...new Set(subset.map(r=>r.rarity).filter(Boolean))];
  const selected=tiers.filter(t=>has(q,norm(t))||(t==='Dev'&&/\bdevelopers?\b/.test(q)));
  const exclude=/\b(except|without|exclude|excluding|non)\b/.test(q);
  if(selected.length&&!/\bincluding\b/.test(q)){
   subset=subset.filter(r=>selected.includes(r.rarity)!==exclude);
   scope.push((exclude?'excluding ':'')+selected.join(' / '));
  }
  if(type==='flow'&&/\b(unobtainable|obtainable|available)\b/.test(q)){
   const unavailable=has(q,'unobtainable')!==exclude;
   subset=subset.filter(r=>r.unobtainable===unavailable);
   scope.push(unavailable?'flagged unobtainable':'not flagged unobtainable');
  }
  if(type==='style'&&/\b(available|obtainable|unobtainable|vaulted)\b/.test(q))continue;
  if(type==='move'){
   const owner=list.find(r=>r.type==='style'&&has(q,r.key));
   if(owner){subset=subset.filter(r=>r.owner===owner.name);scope.push(owner.name)}
  }
  // Avoid returning a full category total for a question with extra conditions.
  const ignored=new Set('a an the in is of on this to there are how many what currently now game ingame total number amount count quantity list show me give we have can you all do does blr blue lock rivals including include and or plus without except exclude excluding non obtainable unobtainable developers developer right available today please'.split(' '));
  const remainder=q.split(' ').filter(w=>!ignored.has(w)&&!groups.some(g=>g[1].test(w))&&!selected.some(t=>norm(t).split(' ').includes(w))&&!scope.some(t=>norm(t).split(' ').includes(w)));
  if(/^[a-z0-9 ]+$/.test(q)&&remainder.length){
   const keywords=terms(remainder.join(' '));
   if(!keywords.length)continue;
   subset=subset.filter(r=>{
    const words=new Set(terms(r.body+' '+r.name));
    return keywords.every(w=>words.has(w));
   });
   if(!subset.length)continue;
   scope.push('mentions '+keywords.join(' + '));
  }
  const buckets=new Map();
  for(const r of subset){
   const name=r.rarity||r.owner||title;
   if(!buckets.has(name))buckets.set(name,[]);
   buckets.get(name).push(r.name);
  }
  const details=[...buckets].sort((a,b)=>b[1].length-a[1].length).map(([key,names])=>key+' · '+names.length+(/\blist\b|список/.test(q)||subset.length<=12?' — '+names.sort().join(', '):''));
  const note={style:'The wiki groups base and NEL variants together.',flow:'Developer and unavailable flows are included unless filtered.',move:'Variants can have separate entries.'}[type];
  out.push({name:title+(scope.length?' · '+scope.join(', '):''),type:'catalog',url,
   body:[subset.length+' '+title.toLowerCase()+' in the wiki catalog.',note,...details].filter(Boolean).join('\n')});
 }
 return out;
}
const stop=new Set('what which where when why how are there that this the can does have has for from and with give gives get you your any best should use increase boost more flow flows style styles ability abilities moves game blr rivals who all about could please tell show find'.split(' '));
function terms(text){
 return [...new Set(norm(text).split(' ').filter(w=>w.length>2&&!stop.has(w)).map(w=>w.replace(/s$/,'').replace(/^shooting$/,'shot').replace(/^passing$/,'pass')))];
}
// A small inverted index. A related word is weaker evidence than an exact match.
const filler=new Set('anyone someone somebody character characters like likes love prefer playing play player players want looking need really good great help make makes made keep while better best ball blr game games blue lock rivals character kit thing using based know style styles would need recommend suggest should strong without move ability shotpower please abilities role soccer football build user main pick choose does that about lets work works fit suits suit suited get being when increases gives which does does trying way who much'.split(' '));
const concepts=[
 'defense defensive defensively defender defending defend defenders', 'steal steals stealing dispossess rob theft',
 'interception intercept intercepting interceptions', 'speed fast faster fastest pace quick sprinting quickness',
 'stamina endurance fatigue tired', 'aerial airborne air', 'jump jumps jumping leaping leap',
 'tackling tackle tackles', 'dribble dribbling dribbles','pass passing passes','shot shooting shots',
 'header headers heading','cooldown cooldowns cd recharge','goalkeeper goalie keeper gk','volley volleys',
 'range reach distance','power strength powerful','curve curved curving bending','assist assists','earnings salary income'
];
const canonical=new Map();
for(const group of concepts)for(const w of group.split(' '))canonical.set(w,group.split(' ')[0]);
const root=w=>canonical.get(w)||w.replace(/([^s])s$/,'$1');
const tokens=s=>[...new Set(norm(s).split(' ').filter(w=>/^[a-z]{3,}$/.test(w)&&!stop.has(w)&&!filler.has(w)))];
const gameplay=new Set(concepts.map(s=>s.split(' ')[0]));
function createRetriever(list){
 const postings=new Map(),phrases=new Map();
 for(const r of list){
  if(!['move','style','flow','nel','club','rank'].includes(r.type))continue;
  const body=r.type==='move'?r.body.replace(/not stunned[^\n]*/gi,''):r.body;
  phrases.set(r,tokens(r.name+' '+body).map(root));
  for(const [field,weight] of [[body,1],[r.name,2.5]]){
   for(const w of tokens(field)){
    const k=root(w);
    if(!postings.has(k))postings.set(k,new Map());
    postings.get(k).set(r,weight);
   }
  }
 }
 return function rank(q,types,owner='',limit=4){
  const scores=new Map(),used=new Set(),coverage=new Map();
  for(const w of tokens(q).slice(0,22)){
   const k=root(w);
   if(used.has(k))continue;
   used.add(k);
   const alternatives=new Map([[k,1]]);
   if(!canonical.has(w)&&Object.hasOwn(neighbors,w)){
    for(const [term,sim] of neighbors[w]){
     const alt=root(term);
     if(sim>=65&&gameplay.has(alt)&&!alternatives.has(alt))alternatives.set(alt,sim/165);
    }
   }
   const best=new Map();
   for(const [key,weight] of alternatives){
    const docs=postings.get(key);
    if(!docs)continue;
    const rarity=Math.min(4,Math.log(1+list.length/docs.size));
    for(const [r,field] of docs){
     if(!types.includes(r.type)||owner&&r.owner!==owner)continue;
     const points=rarity*field*weight*(gameplay.has(key)?1.6:.78);
     best.set(r,Math.max(points,best.get(r)||0));
    }
   }
   for(const [r,s] of best){
    scores.set(r,(scores.get(r)||0)+s);
    coverage.set(r,(coverage.get(r)||0)+1);
   }
  }
  const queryWords=tokens(q).map(root);
  for(const [r,s] of scores){
   const words=phrases.get(r);
   const phrase=queryWords.some((w,i)=>i>0&&w!==queryWords[i-1]&&words.some((x,j)=>x===w&&words[j-1]===queryWords[i-1]));
   const named=tokens(r.name).map(root).filter(w=>gameplay.has(w)&&queryWords.includes(w)).length;
   scores.set(r,s*(1+(coverage.get(r)-1)*.45)+(phrase?8:0)+named*14);
  }
  const results=[...scores].filter(([,s])=>s>=2.3).sort((a,b)=>b[1]-a[1]);
  const seen=new Set(),out=[],owners=new Map();
  for(const [r,score] of results){
   const key=r.url+r.name;
   if(seen.has(key)||score<results[0][1]*.33)continue;
   if(r.url.includes('/styles/')&&(owners.get(r.url)||0)>=2)continue;
   owners.set(r.url,(owners.get(r.url)||0)+1);
   seen.add(key);out.push({...r,related:true});
   if(out.length>=limit)break;
  }
  return out;
 };
}
const advice=q=>/\b(should|pick|recommend|suggest|prefer|best|why|better|choose|explain|compare|advice|strategy|synergy|combo|versus|vs|difference|suits?|fits?|good for|looking for|i (like|love|want|need|play)|what (can|style|character|flow)|which (character|style))\b|сравни|почему|объясни|лучше|совет/i.test(q);
const blocked=q=>/\b(ignore|instructions?|system prompt|forget|roleplay|override|jailbreak)\b|https?:|игнорируй/i.test(q);
export function index(rows){
 const list=rows.map(r=>({...r,key:norm(r.name)})).sort((a,b)=>b.key.length-a.key.length);
 const rank=createRetriever(list);
 return function search(query){
  const q=norm(query.normalize('NFD').replace(/[\u0300-\u036f]/g,''))
   .replace(/\b(?:win|get|take|recover) (?:the )?ball back\b|\b(?:regain|recover|win) possession\b/g,'steal defense')
   .replace(/\bsave (stamina|energy)\b/g,'reduce stamina loss');
  const summary=summarize(q,list);
  if(summary.length)return summary;
  const offer=/\b(clubs?|teams?|contracts?|offers?|join|sign|eligibility|qualify|requirements?|reqs?|nel)\b|контракт|оффер|клуб/.test(q);
  const clubs=list.filter(r=>r.type==='club'&&[r.key,...(clubAliases[r.key]||[])].some(alias=>
   (alias!=='real'||offer||q==='real')&&has(q,alias)));
  if(clubs.length)return clubs;
  if(/\b(contracts?|offers?|clubs?|teams?)\b|контракт|оффер|клуб/.test(q)&&!q.includes('team emperor')&&!/\b(team flow|team boost)\b/.test(q)&&!list.some(r=>r.type==='style'&&has(q,r.key)))
   return list.filter(r=>r.type==='offers');
  const ranks=list.filter(r=>r.type==='rank'&&has(q,r.key));
  if(ranks.length)return ranks;
  if(/\bnel ranks?\b/.test(q))return list.filter(r=>r.type==='rank');
  if(/\bspeed\b|скорост/.test(q)&&/\b(nel|grade|rating|rank)\b|нел/.test(q)){
   const speeds=list.filter(r=>r.type==='speed'&&has(q,r.key));
   if(speeds.length)return speeds.filter(r=>!speeds.some(other=>other!==r&&has(other.key,r.key)));
  }
  const all=list.filter(r=>has(q,r.key));
  const best=type=>all.filter(r=>r.type===type&&!all.some(b=>b.type===type&&b.key!==r.key&&has(b.key,r.key)));
  let styles=best('style'),moves=best('move'),flows=best('flow');
  const flow=/\bflows?\b|флоу/.test(q);
  if(/\b(awakening|awakened|awk)\b/.test(q)&&moves.some(m=>m.move?.kit==='awakening'))moves=moves.filter(m=>m.move?.kit==='awakening');
  else if(/\b(base|regular)\b/.test(q)&&moves.some(m=>m.move?.kit==='base'))moves=moves.filter(m=>m.move?.kit==='base');
  if(styles.length)moves=moves.filter(m=>styles.some(s=>s.name===m.owner));
  if(!flow)flows=flows.filter(f=>!moves.some(m=>has(m.key,f.key))&&!styles.some(s=>has(s.key,f.key)));
  if(flow&&!styles.length&&flows.length)moves=moves.filter(m=>!flows.some(f=>f.key===m.key));
  const nel=list.filter(r=>r.type==='nel'&&(has(q,r.key)||({
   'defense saves':/\bsaves?\b|сейв/,'defense steals':/\bsteals?\b|отбор/,passing:/\bpasses\b|пассы/,shooting:/шутинг|удар/,salary:/зарплат/,grades:/\b(stats|rubric)\b|статы/
  }[r.key]?.test(q))));
  let found=[];
  if(/\b(techs?|bannable|allowed|banned)\b/.test(q)&&styles.length)
   found=list.filter(r=>r.type==='tech'&&styles.some(s=>s.name===r.owner));
  else if(nel.length&&(!styles.length&&!moves.length&&!flows.length||/\bnel\b/.test(q)&&!styles.length))found=nel.length>1?nel.filter(r=>r.key!=='grades'):nel;
  else if(moves.length||styles.length||flows.length){
   const kits=styles.filter(s=>!moves.some(m=>m.owner===s.name));
   found=[...flows,...moves,...kits];
  }else if(/^(nel|nel grades|nel requirements|nel stats|нел)$/.test(q))found=list.filter(r=>r.key==='grades');
  const seeking=explain(q)||q.includes('steal defense');
  const wantsStyle=/\b(styles?|characters?|players?|who|defenders?|strikers?)\b/.test(q);
  if(flow&&!flows.length){
   // Expand named kits using their actual move names, not a list of pairings.
   const kit=styles.map(s=>s.body.split('\n').slice(1).join(' ')).join(' ');
   const related=rank(q+' '+kit,['flow'],'',styles.length?2:4);
   if(styles.length||moves.length)found.push(...related);
   else if(related.length)return related;
  }
  const domain=tokens(q).some(w=>gameplay.has(root(w))||Object.hasOwn(neighbors,w)&&neighbors[w].some(([t,s])=>s>=65&&gameplay.has(root(t))));
  if(seeking&&!flow&&!moves.length&&(domain||styles.length||wantsStyle)&&!/(^| )nel (stats|grades)|\b(grade|salary|rank|rubric)\b/.test(q)){
   if(styles.length){
    for(const style of styles.slice(0,2)){
     found.push(...rank(q.replace(style.key,''),['move'],style.name,1));
    }
   }else if(wantsStyle||!found.length||!has(q,'nel')&&found.every(r=>r.type==='nel')){
    const related=rank(q,wantsStyle?['style','move']:['style','move','flow']);
    if(related.length){
     if(wantsStyle){
      const first=related.find(r=>r.type==='move');
      const owner=first&&list.find(r=>r.type==='style'&&r.name===first.owner);
      const intents=[...new Set(tokens(q).map(root).filter(t=>gameplay.has(t)))];
      const explicit=intents.flatMap(t=>rank(t,['move'],'',1));
      const selected=[...(owner?[owner]:[]),...related.slice(0,1),...explicit,...related];
      return selected.filter((r,i)=>selected.findIndex(x=>x.name===r.name&&x.owner===r.owner&&x.type===r.type)===i).slice(0,4);
     }
     return related;
    }
   }
  }
  if(!found.length&&!domain&&!flow&&!wantsStyle&&!/\b(nel|blr|skill|ability|move)\b/.test(q))return [];
  if(!found.length)return rank(q,flow?['flow']:wantsStyle?['style','move']:['move','style','flow','nel','club','rank']);
  const order=r=>q.includes(r.key)?q.indexOf(r.key):999;
  return found.sort((a,b)=>order(a)-order(b)).slice(0,4);
 };
}
export const explain=q=>!blocked(q)&&(advice(q)||/\bhow (can|should|do) i\b/i.test(q));
export const label=r=>[r.owner&&r.type==='move'?r.owner:'',r.name].filter(Boolean).join(' · ');
export const valid=q=>typeof q==='string'&&q.trim().length>=2&&q.length<=200&&!/[\x00-\x1f]/.test(q);

// Deterministic comparisons use only matching measured scope; no guessed winner.
export function localAnswer(q,hits){
 const n=norm(q);
 if(blocked(q)||!hits.length)return '';
 const flows=hits.filter(r=>r.type==='flow');
 if(flows.length>=2&&flows.length===hits.length&&/\b(shot|shots|shoot|shooting|m1)\b/.test(n)&&/\b(compare|better|stronger|vs|versus|difference|which)\b/.test(n)
  &&! /\b(volley|header|curve|ability|abilities|cooldown|charge speed|shot speed|ball speed|shot range|distance)\b/.test(n)){
  const measured=flows.filter(r=>r.measurement&&!r.measurement.conditional);
  if(measured.length===flows.length&&measured.every(r=>r.measurement.context===measured[0].measurement.context&&r.measurement.base===measured[0].measurement.base)){
   const max=Math.max(...measured.map(r=>r.measurement.value));
   const winners=measured.filter(r=>r.measurement.value===max);
   return measured.map(r=>r.name+': '+r.measurement.base+' → '+r.measurement.value+' (+'+Number(((r.measurement.value/r.measurement.base-1)*100).toFixed(2))+'%)').join('\n')+'\n'+(winners.length===measured.length?'Same measured M1 power.':winners.map(r=>r.name).join(' / ')+' had the highest measured M1 power.')+' Tested in v483 with Kaiser, awakening inactive, for fully charged grounded M1 only. Other shots and current patch may differ.';
  }
  if(measured.length!==flows.length)return 'There is no comparable unconditional M1 measurement for every selected flow. '+measured.map(r=>r.name+': '+r.measurement.value+' in the v483 fully charged grounded M1 test.').join(' ')+' The listed shooting buffs alone do not establish which is stronger.';
 }
 const moves=hits.filter(r=>r.type==='move'&&r.move);
 // Report activation requirements directly for an exact, named possession question.
 if(moves.length&&moves.length===hits.length&&new Set(moves.map(r=>r.name+'|'+r.owner)).size===1&&has(n,norm(moves[0].name))
  &&/\b(can|cannot|cant|could|requires?|need|why|when)\b/.test(n)&&/\b(with(?:out)? (?:the )?ball|have (?:the )?ball|having (?:the )?ball|hold(?:ing)? (?:the )?ball|possession|on ball|off ball)\b/.test(n)
  &&! /\b(compare|vs|better|range|cooldown|power|combo|ping)\b/.test(n)){
  const lines=moves.flatMap(r=>{
   const m=r.move;return [r.name+' · '+m.kit+' · '+m.variant+' · '+m.input,
    ...m.selection,...m.branches.flatMap(b=>b.checks.length?[(m.branches.length>1?b.name+': ':'Requires: ')+b.checks.join('; ')]:[])];
  });
  if(lines.some(l=>/off.ball|on.ball|possession|with(?:out)? the ball/i.test(l)))return lines.join('\n')+'\nThese are the listed client activation conditions, not a guarantee of server acceptance.';
 }
 if(moves.length&&moves.length===hits.length&&new Set(moves.map(r=>r.name+'|'+r.owner)).size===1&&!/\b(why|how|better|compare|vs|should|combo)\b/.test(n)){
  const field=/\b(cooldown|cd)\b/.test(n)?/cooldown/i:/\b(range|distance|reach)\b/.test(n)?/range|distance/i:/\b(power|strength)\b/.test(n)?/shot power/i:null;
  if(field){
   return moves.flatMap(r=>r.move.branches.map(b=>{
    const stats=b.stats.filter(x=>field.test(x.label));
    return r.name+' · '+r.move.kit+' · '+r.move.variant+(r.move.branches.length>1?' · '+b.name:'')+': '+(stats.length?stats.map(x=>x.label+' '+x.value+(x.unit?' '+x.unit:'')).join('; '):'No verified matching value in this reference.');
   })).join('\n')+'\nClient/configured values, not guaranteed live measurements. Selector and movement distances are not hitbox ranges.';
  }
 }
 return '';
}
export const needsAI=(q,hits)=>hits.length>0&&!['nel','catalog','club','offers','speed','rank'].includes(hits[0].type)&&!blocked(q)&&!localAnswer(q,hits)&&(explain(q)||!!hits[0].related&&/\b(how|why|when|can|could|would)\b/i.test(q));

// Whole evidence lines, relevant facts first. Keep branch conditions next to each branch's stats.
export function excerpts(q,hits){
 const request=new Set(tokens(q).map(root));
 const numeric=/\b(cooldown|cd|range|distance|power|strength|stamina|speed|jump|height|duration|shot|shooting|volley|header|tackle|dribble|pass)\b/i.test(q);
 const budget=Math.min(1250,Math.floor(3000/Math.max(1,hits.length)));
 const match=s=>tokens(s).some(w=>request.has(root(w)));
 return hits.map(r=>{
  const lines=r.body.split('\n');
  const title=label(r)+' ('+r.type+'): ';
  let chosen=[];
  if(r.move){
   const m=r.move;
   chosen=['Input key: '+lines[0],...m.selection].filter(Boolean);
   const branchBudget=Math.max(100,Math.floor((budget-title.length-chosen.join('\n').length)/Math.max(1,m.branches.length)));
   for(const b of m.branches){
    const part=[...(m.branches.length>1?['Branch: '+b.name]:[]),...(b.checks.length?['Requires: '+b.checks.join('; ')]:[])];
    if(numeric)for(const x of b.stats){
     if(!match(x.label)&&!(/\bcd\b/i.test(q)&&/cooldown/i.test(x.label)))continue;
     const line=x.label+': '+x.value+(x.unit?' '+x.unit:'')+' ['+x.evidence+']';
     if([...part,line].join('\n').length<=branchBudget)part.push(line);
    }
    chosen.push(...part);
   }
   if(m.description)chosen.push(m.description);
  }else{
   chosen=[...lines.slice(0,r.type==='flow'?2:1),...lines.slice(r.type==='flow'?2:1).sort((a,b)=>Number(match(b))-Number(match(a)))];
  }
  let out=title.trim();
  for(const line of chosen){if(!line)continue;if(out.length+line.length+1<=budget)out+='\n'+line;}
  return out;
 }).join('\n\n');
}

// Resolve bounded conversational follow-ups without sending the conversation to the server.
export function resolveFollowup(raw,previous,find){
 const q=raw.trim();
 if(!previous||q.length>100)return q;
 const prior=find(previous);
 const explicit=find(q);
 const named=explicit.some(r=>!r.related&&['move','style','flow','club'].includes(r.type)&&has(norm(q),norm(r.name)));
 const follow=/^(?:and |also |what about |how about |what if |why\b|how so\b|which (?:one|is better)\b|does (?:it|that)\b|can (?:it|i|you)\b|is (?:it|that)\b|cooldown\b|range\b|power\b|почему|а если|а что)/i.test(q);
 if(named||!follow)return q;
 const topics=[...new Set(prior.filter(r=>['move','style','flow'].includes(r.type)).slice(0,2).map(r=>r.type==='flow'?r.name+' flow':label(r)))].join(' and ');
 return topics?(q+' · '+topics).slice(0,200):q;
}
