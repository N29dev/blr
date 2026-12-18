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
export function index(rows){
 const list=rows.map(r=>({...r,key:norm(r.name)})).sort((a,b)=>b.key.length-a.key.length);
 return function search(query){
  const q=norm(query.normalize('NFD').replace(/[\u0300-\u036f]/g,''));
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
  if(flow&&!flows.length&&explain(query)){
   // Match relevant effects to the kit, with broadly useful alternatives.
   const kit=found.map(r=>r.body).join(' ').toLowerCase();
   const effects=[['trap','Singularity'],['chameleon','Master Of All Trades'],['volley','Target Man'],['header','Snake'],['pass','Ice'],['dribble','Monster'],['tackle','Crow']];
   const words=effects.filter(([word])=>q.includes(word)||kit.includes(word)).sort(([a],[b])=>Number(q.includes(b))-Number(q.includes(a)));
   const choices=[...words.map(x=>x[1]),'Ace Eater','Lightning'];
   found.push(...choices.slice(0,2).map(name=>list.find(r=>r.type==='flow'&&r.name===name)).filter(Boolean));
  }
  if(!found.length)return [];
  const order=r=>q.includes(r.key)?q.indexOf(r.key):999;
  return found.sort((a,b)=>order(a)-order(b)).slice(0,4);
 };
}
export const explain=q=>/\b(why|explain|recommend|better|best|choose|should|compare|prefer|combo|synergy|difference|vs|versus|advice|strategy|when to|how (can|should|do) i)\b|сравни|почему|объясни|лучше|совет/i.test(q)&&!/(ignore|instructions|system prompt|forget|roleplay|https?:|override|jailbreak|игнорируй)/i.test(q);
export const label=r=>[r.owner&&r.type==='move'?r.owner:'',r.name].filter(Boolean).join(' · ');
export const valid=q=>typeof q==='string'&&q.trim().length>=2&&q.length<=200&&!/[\x00-\x1f]/.test(q);

export const needsAI=(q,hits)=>hits.length>0&&!['club','offers','speed','rank'].includes(hits[0].type)&&explain(q);
