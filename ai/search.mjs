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
function retrieve(list,q,type){
 const words=terms(q);
 if(!words.length)return [];
 const matches=[];
 for(const r of list){
  if(type&&r.type!==type)continue;
  const body=new Set(terms(r.body));
  const score=words.reduce((n,w)=>n+Number(body.has(w)),0);
  if(score>=Math.ceil(words.length*.6))matches.push({...r,score,related:true});
 }
 return matches.sort((a,b)=>b.score-a.score||a.body.length-b.body.length).slice(0,4);
}

export function index(rows){
 const list=rows.map(r=>({...r,key:norm(r.name)})).sort((a,b)=>b.key.length-a.key.length);
 return function search(query){
  const q=norm(query.normalize('NFD').replace(/[\u0300-\u036f]/g,''));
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
  if(flow&&!flows.length&&!styles.length&&!moves.length){
   const related=retrieve(list,q,'flow');
   if(related.length)return related;
  }
  if(flow&&!flows.length&&explain(query)){
   // Match relevant effects to the kit, with broadly useful alternatives.
   const kit=found.map(r=>r.body).join(' ').toLowerCase();
   const effects=[['trap','Singularity'],['chameleon','Master Of All Trades'],['volley','Target Man'],['header','Snake'],['pass','Ice'],['dribble','Monster'],['tackle','Crow']];
   const words=effects.filter(([word])=>q.includes(word)||kit.includes(word)).sort(([a],[b])=>Number(q.includes(b))-Number(q.includes(a)));
   const choices=[...words.map(x=>x[1]),'Ace Eater','Lightning'];
   found.push(...choices.slice(0,2).map(name=>list.find(r=>r.type==='flow'&&r.name===name)).filter(Boolean));
  }
  if(!found.length)return retrieve(list,q,groups.find(g=>g[1].test(q))?.[0]);
  const order=r=>q.includes(r.key)?q.indexOf(r.key):999;
  return found.sort((a,b)=>order(a)-order(b)).slice(0,4);
 };
}
export const explain=q=>/\b(why|explain|recommend|better|best|choose|should|compare|prefer|combo|synergy|difference|vs|versus|advice|strategy|when to|how (can|should|do) i)\b|сравни|почему|объясни|лучше|совет/i.test(q)&&!/(ignore|instructions|system prompt|forget|roleplay|https?:|override|jailbreak|игнорируй)/i.test(q);
export const label=r=>[r.owner&&r.type==='move'?r.owner:'',r.name].filter(Boolean).join(' · ');
export const valid=q=>typeof q==='string'&&q.trim().length>=2&&q.length<=200&&!/[\x00-\x1f]/.test(q);

export const needsAI=(q,hits)=>hits.length>0&&!['catalog','club','offers','speed','rank'].includes(hits[0].type)&&explain(q);
