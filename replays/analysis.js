/* AI keepers remain in some recordings when the game parks their models outside the pitch.
 * Filter their samples, not human keepers or the entire NPC identity.
 * The generous bounds are a display/analysis heuristic, not an official game rule.
 */
function replayNpc(p,roster={}){return p?.kind==='npc'||roster[String(p?.id)]?.kind==='npc'}
function replayActiveActor(p,geometry,roster={}){
 if(!p)return false;
 if(!replayNpc(p,roster))return true;
 const cf=p.cf,b=geometry.bounds,y=geometry.characterRestYApprox??geometry.illustrativeGroundY??7;
 if(!Array.isArray(cf)||cf.length<3||!cf.slice(0,3).every(Number.isFinite))return false;
 return cf[1]>=y-35&&cf[1]<=y+80&&cf[0]>=b.minX-60&&cf[0]<=b.maxX+60&&cf[2]>=b.minZ-60&&cf[2]<=b.maxZ+60;
}
function replayActiveFrames(frames,geometry,roster={}){
 return frames.map(f=>{const ps=f.players||[];const players=ps.filter(p=>replayActiveActor(p,geometry,roster));return players.length===ps.length?f:{...f,players};});
}
function replayActiveRosterIds(frames,roster={}){
 const observed=new Set();for(const f of frames)for(const p of f.players||[])observed.add(String(p.id));
 return [...new Set([...Object.keys(roster).filter(id=>roster[id]?.kind!=='npc'||observed.has(id)),...observed])].sort((a,b)=>Number(a)-Number(b));
}
/* Offline, time-weighted match analytics. Never imputes unobserved possession or movement. */
function analyzeReplay(frames,geometry,options={}){
 const nx=36,nz=27,b=geometry.bounds,dx=b.maxX-b.minX,dz=b.maxZ-b.minZ,actors=new Map(),ballHeat=new Float64Array(nx*nz),teams={Home:0,Away:0,free:0,unknown:0};
 const start=Number.isFinite(options.start)?options.start:frames[0]?.t??0,end=Number.isFinite(options.end)?options.end:frames.at(-1)?.t??start;
 const onField=cf=>Array.isArray(cf)&&Number.isFinite(cf[0])&&Number.isFinite(cf[2])&&cf[0]>=b.minX&&cf[0]<=b.maxX&&cf[2]>=b.minZ&&cf[2]<=b.maxZ;
 const bin=cf=>Math.min(nz-1,Math.floor((cf[2]-b.minZ)/dz*nz))*nx+Math.min(nx-1,Math.floor((cf[0]-b.minX)/dx*nx));
 const restY=geometry.characterRestYApprox??geometry.illustrativeGroundY??7;
 const active=p=>p&&(p.team==='Home'||p.team==='Away')&&replayActiveActor(p,geometry,options.roster||{})&&onField(p.cf)&&Number.isFinite(p.cf[1])&&p.cf[1]>=restY-35&&p.cf[1]<=restY+80;
 const localId=options.localId==null?null:String(options.localId);const cut=f=>f?.localStats?.InCutscene===true||(localId!==null&&f.players?.some(p=>String(p.id)===localId&&p.states?.InCutscene===true));
 const idFor=p=>String(p.id);
 function get(p){const id=idFor(p);if(!actors.has(id)&&actors.size>=128){actorLimit=true;return null}if(!actors.has(id))actors.set(id,{id,team:p.team,kind:p.kind,seconds:0,held:0,distance:0,moveSeconds:0,excluded:0,maxSpeed:0,x:0,z:0,heat:new Float64Array(nx*nz),heldHeat:new Float64Array(nx*nz),withoutHeat:new Float64Array(nx*nz),teamSeconds:{Home:0,Away:0},counters:Object.create(null),styles:new Set(),flows:new Set()});return actors.get(id)}
 const statKeys=['Goals','Assists','Saves','Steals','AnkleBreakers','FilteredPasses','Points'];
 const baselines=new Map();let covered=0,gapSeconds=0,celebrationSeconds=0,ballSeconds=0,actorLimit=false,goalIndex=0;
 const goalWindows=replayGoalWindows(frames,options.goalPause??'clock');
 for(let i=0;i<frames.length-1;i++){
  const f=frames[i],next=frames[i+1],raw=next.t-f.t,dt=Math.min(end,next.t)-Math.max(start,f.t);
  if(!(dt>0))continue;
  while(goalIndex<goalWindows.length&&goalWindows[goalIndex][1]<=f.t)goalIndex++;if(goalIndex<goalWindows.length&&goalWindows[goalIndex][0]<next.t){celebrationSeconds+=dt;continue}
  if(raw>.25||cut(f)||cut(next)){gapSeconds+=dt;continue}
  covered+=dt;
  const present=new Map((f.players||[]).filter(active).map(p=>[idFor(p),p])),after=new Map((next.players||[]).filter(active).map(p=>[idFor(p),p]));
  const holders=[...present.values()].filter(p=>p.hasBall===true),owner=f.ball?.state==='held'&&f.ball.owner!=null?present.get(String(f.ball.owner)):null;
  const possessor=owner||(f.ball?.state==='held'&&holders.length===1?holders[0]:null);
  const phase=possessor?possessor.team:f.ball?.state==='free'?'free':'unknown';teams[phase]+=dt;
  if(onField(f.ball?.cf)){ballHeat[bin(f.ball.cf)]+=dt;ballSeconds+=dt}
  for(const p of present.values()){
   const a=get(p);if(!a)continue;const k=options.alignAttack&&p.team===(options.flipTeam||'Home')?nx*nz-1-bin(p.cf):bin(p.cf);a.seconds+=dt;a.teamSeconds[p.team]+=dt;a.x+=p.cf[0]*dt;a.z+=p.cf[2]*dt;a.heat[k]+=dt;
   if(possessor&&idFor(possessor)===a.id){a.held+=dt;a.heldHeat[k]+=dt}else if(phase!=='unknown')a.withoutHeat[k]+=dt;
   const q=after.get(a.id);if(!q||q.team!==p.team||q.replaySessionId!==p.replaySessionId){a.excluded+=dt;continue}
   const distance=Math.hypot(q.cf[0]-p.cf[0],q.cf[2]-p.cf[2]),speed=distance/raw;
   if(!Number.isFinite(speed)||speed>160){a.excluded+=dt;continue}
   a.distance+=speed*dt;a.moveSeconds+=dt;a.maxSpeed=Math.max(a.maxSpeed,speed);
  }
 }
 // Counter deltas are scoped to the selected period; missing fields are not zero.
 const identity=new Map();
 for(const f of frames){
  if(f.t>end)break;
  const rows=[];
  for(const p of f.players||[])if(typeof p.style==='string'&&p.style.length>0&&p.style.length<=128)rows.push([String(p.id),{Style:p.style}]);
  if(localId!==null&&f.localStats&&typeof f.localStats==='object')rows.push([localId,f.localStats]);
  for(const [id,v] of rows){
   const a=actors.get(id);if(!a)continue;
   if(!identity.has(id))identity.set(id,{});const info=identity.get(id);if(typeof v.Style==='string'&&v.Style)info.style=v.Style.slice(0,100);if(typeof v.Flow==='string'&&v.Flow)info.flow=v.Flow.slice(0,100);if(f.t>=start){if(info.style)a.styles.add(info.style);if(info.flow)a.flows.add(info.flow)}
   if(!baselines.has(id))baselines.set(id,Object.create(null));const previous=baselines.get(id);
   for(const k of statKeys){const n=v[k];if(typeof n!=='number'||!Number.isFinite(n)||n<0)continue;
    if(f.t>=start&&previous[k]!=null&&n>=previous[k])a.counters[k]=(a.counters[k]??0)+n-previous[k];
    else if(f.t>=start&&previous[k]!=null&&n<previous[k]){if(a.counters[k]==null)a.counters[k]=0}
    previous[k]=n;
   }
  }
 }
 // Remote-player counter credits are stored as sparse events, not per-frame snapshots.
 // Keep local snapshot-based counts for legacy and new recordings; never count them twice.
 const remoteCounters={goal_credit:'Goals',assist:'Assists',save:'Saves',steal:'Steals',ankle_break:'AnkleBreakers',pass_count:'FilteredPasses'};
 for(const f of frames){
  if(f.t>end+.1)break;
  if(!Array.isArray(f.events))continue;
  for(const e of f.events){
   if(!e||e.source!=='counter'||!Object.hasOwn(remoteCounters,e.type)||!Number.isFinite(e.t)||e.t<start||e.t>end||Math.abs(e.t-f.t)>.1||!Number.isSafeInteger(e.delta)||e.delta<=0)continue;
   const id=String(e.playerId);if(id===localId)continue;
   const a=actors.get(id);if(!a||replayNpc(a,options.roster||{}))continue;
   const key=remoteCounters[e.type];a.counters[key]=(a.counters[key]??0)+e.delta;
  }
 }
 // Scoreboard snapshots record remote Points as well as common match counters.
 // Keep sources separate: a scoreboard increase and a sparse credit may describe the same action.
 const board=replayBoardCounterDeltas(frames,start,end,options.roster||{});
 for(const [id,counters] of board){
  const actor=actors.get(id);if(!actor)continue;
  for(const [k,v] of Object.entries(counters))actor.counters[k]=Math.max(actor.counters[k]??0,v);
 }
 for(const a of actors.values()){if(!a.styles.size&&identity.get(a.id)?.style)a.styles.add(identity.get(a.id).style);if(!a.flows.size&&identity.get(a.id)?.flow)a.flows.add(identity.get(a.id).flow);a.average=a.seconds?[a.x/a.seconds,a.z/a.seconds]:null;a.team=a.teamSeconds.Home&&a.teamSeconds.Away?'Mixed':a.teamSeconds.Home?'Home':'Away'}
 return {actors,teams,covered,gapSeconds,celebrationSeconds,goalFallbackCount:goalWindows.fallbackCount||0,ballHeat,ballSeconds,nx,nz,start,end,actorLimit};
}

/* Offline import repair: merge only non-overlapping sessions with the same recorded username.
 * Keep session IDs on samples so movement and state never bridge a reconnect. */
function replayReconcileIdentities(frames,roster){
 const spans=new Map(),groups=new Map(),map=new Map();
 for(const f of frames)for(const p of f.players||[]){
  const id=String(p.id),v=spans.get(id);
  if(v)v.end=f.t;else spans.set(id,{start:f.t,end:f.t});
 }
 const uid=p=>[p.userId,p.UserId,p.robloxUserId].map(v=>String(v??'')).find(v=>/^[1-9][0-9]{0,15}$/.test(v));
 const usernames=new Map();
 for(const p of Object.values(roster)){
  const name=typeof p.username==='string'?p.username.trim().toLowerCase():'',id=uid(p);if(p.kind==='npc'||!name||!id)continue;
  if(!usernames.has(name))usernames.set(name,new Set());usernames.get(name).add(id);
 }
 for(const [id,p] of Object.entries(roster)){
  if(p.kind==='npc'||!spans.has(id))continue;
  const name=typeof p.username==='string'?p.username.trim().toLowerCase():'',account=uid(p),known=usernames.get(name);
  const key=account?'id:'+account:!name||known?.size>1?null:known?.size===1?'id:'+ [...known][0]:'name:'+name;
  if(!key)continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(id);
 }
 for(const ids of groups.values()){
  ids.sort((a,b)=>spans.get(a).start-spans.get(b).start);
  if(ids.length<2||ids.some((id,i)=>i>0&&spans.get(id).start<=spans.get(ids[i-1]).end))continue;
  for(const id of ids.slice(1))map.set(id,ids[0]);
 }
 if(!map.size)return {frames,roster,merged:0};
 const remap=id=>map.get(String(id))??id;
 const session=p=>p&&p.id!=null?({...p,id:remap(p.id),replaySessionId:String(p.id)}):p;
 const result=frames.map(f=>({...f,players:(f.players||[]).map(session),
  ...(f.ball?.owner!=null?{ball:{...f.ball,owner:remap(f.ball.owner)}}:{}),
  ...(Array.isArray(f.playerScoreboard)?{playerScoreboard:f.playerScoreboard.map(session)}:{}),
  ...(Array.isArray(f.events)?{events:f.events.map(e=>e?.playerId!=null?{...e,playerId:remap(e.playerId)}:e)}:{})
 }));
 const next=Object.assign(Object.create(null),roster);for(const [id,canonical] of map){if(!uid(next[canonical])&&uid(roster[id]))next[canonical]={...next[canonical],userId:uid(roster[id])};delete next[id];}
 return {frames:result,roster:next,merged:map.size,idMap:map};
}
function replayPositionHistory(frames){
 const known=new Map(),out=[];
 for(const f of frames){
  if(!Array.isArray(f.playerScoreboard))continue;
  const rows=f.playerScoreboard.map(p=>{
   if(!p)return p;
   const key=String(p.replaySessionId??p.id)+'|'+p.team;
   if(typeof p.position==='string'&&/^[A-Z][A-Z0-9]{0,11}$/.test(p.position)){
    known.set(key,{position:p.position,t:f.t});return p;
   }
   const last=known.get(key);
   // Only short gaps; no backwards filling or guesses from geometry.
   return last&&f.t-last.t<=10?{...p,position:last.position,positionCarried:true}:p;
  });
  out.push({t:f.t,rows});
 }
 return out;
}


/* Match-clock-aware celebration filter. Resume only at an observed countdown
 * tick after the goal. Never bridge the position interval crossing the restart. */
function replayClockSeconds(value){
 if(typeof value==='number')return Number.isFinite(value)&&value>=0?value:null;
 if(typeof value!=='string')return null;
 const s=value.trim(),m=/^(\d+):([0-5]\d(?:\.\d+)?)$/.exec(s);
 if(m){const n=Number(m[1])*60+Number(m[2]);return Number.isFinite(n)?n:null}
 if(/^\d+(?:\.\d+)?$/.test(s)){const n=Number(s);return Number.isFinite(n)?n:null}
 return null;
}
function replayGoalWindows(frames,pause='clock'){
 if(pause!=='clock'&&!(pause>0))return [];
 const windows=[];let prev=null,pending=null,fallbackCount=0;
 const score=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:typeof v==='string'&&/^\d+$/.test(v.trim())?Number(v):null;
 const push=(start,end)=>{
  if(!(end>start))return;
  const last=windows.at(-1);
  if(last&&start<=last[1])last[1]=Math.max(last[1],end);else windows.push([start,end]);
 };
 function closePending(end){
  if(!pending)return;
  if(pending.clock===null){end=Math.min(end,pending.goal+5);fallbackCount++}
  push(pending.start,end);pending=null;
 }
 for(const f of frames){
  if(!Number.isFinite(f.t))continue;
  const h=score(f.scoreboard?.home),a=score(f.scoreboard?.away),clock=replayClockSeconds(f.scoreboard?.timer);
  const goal=h!==null&&a!==null&&prev&&h>=prev[0]&&a>=prev[1]&&(h>prev[0]||a>prev[1]);
  if(goal){
   if(pause==='clock'){
    if(!pending)pending={start:f.t,goal:f.t,clock};
    else{pending.goal=f.t;if(clock!==null)pending.clock=clock}
   }else push(f.t-.25,f.t+Number(pause));
  }else if(pending&&clock!==null){
   if(pending.clock!==null&&clock<pending.clock)closePending(f.t);
   else if(pending.clock===null||clock>pending.clock)pending.clock=clock;
  }
  if(h!==null&&a!==null)prev=[h,a];
 }
 if(pending)closePending(frames.at(-1)?.t??pending.goal);
 windows.fallbackCount=fallbackCount;
 return windows;
}
/* Never merge unrelated anonymous replay-local IDs or nonunique display names. */
function replayOverallGroups(matches){
 const names=new Map();
 const account=p=>/^[1-9][0-9]{0,15}$/.test(String(p?.userId??''))?String(p.userId):null;
 const username=p=>typeof p?.username==='string'&&p.username.trim()?p.username.trim().toLowerCase():null;
 for(const m of matches)for(const p of Object.values(m.roster)){
  const u=username(p),id=account(p);if(p.kind==='npc'||!u||!id)continue;
  if(!names.has(u))names.set(u,new Set());names.get(u).add(id);
 }
 const groups=new Map();
 for(const m of matches)for(const a of m.analysis.actors.values()){
  const p=m.roster[a.id]||{};if(a.kind==='npc'||p.kind==='npc')continue;
  const u=username(p),id=account(p),known=names.get(u);
  const key=id?'id:'+id:u&&known?.size===1?'id:'+([...known][0]):u&&!(known?.size>1)?'name:'+u:'match:'+m.index+':'+a.id;
  const label=p.username||p.displayName||p.label||p.name||'Player '+a.id;
  if(!groups.has(key))groups.set(key,{key,label:key.startsWith('match:')?label+' · '+m.name:label,rows:new Map()});
  const group=groups.get(key);if(p.username&&!key.startsWith('match:'))group.label=p.username;
  const old=group.rows.get(m.index);if(!old||old.seconds<a.seconds)group.rows.set(m.index,a);
 }
 return groups;
}
function replayOverallAggregate(group,mode='all',weight='time'){
 const rows=[...(group?.rows.values()||[])],heat=new Float64Array(36*27),stats=Object.create(null);
 const out={matches:rows.length,seconds:0,held:0,distance:0,moveSeconds:0,excluded:0,maxSpeed:0,heat,stats,heatMatches:0,styles:new Set()};
 for(const a of rows){
  for(const k of ['seconds','held','distance','moveSeconds','excluded'])out[k]+=a[k];
  out.maxSpeed=Math.max(out.maxSpeed,a.maxSpeed);
  for(const s of a.styles)out.styles.add(s);
  const bins=mode==='held'?a.heldHeat:mode==='without'?a.withoutHeat:a.heat;
  const duration=bins.reduce((sum,n)=>sum+n,0);
  if(duration>0){out.heatMatches++;const scale=weight==='match'?1/duration:1;for(let i=0;i<heat.length;i++)heat[i]+=bins[i]*scale}
  for(const [k,v] of Object.entries(a.counters)){if(!Number.isFinite(v))continue;const c=stats[k]??(stats[k]={total:0,observed:0});c.total+=v;c.observed++}
 }
 return out;
}


/* Player highlight index, based on observed event credits and legacy local snapshots.
 * State activations are deliberately separate from credited outcomes. */
const replayMomentTypes=Object.freeze({
 goal_credit:{label:'Goal',category:'attack',source:'counter'},
 assist:{label:'Assist',category:'attack',source:'counter'},
 save:{label:'Save',category:'defense',source:'counter'},
 steal:{label:'Steal',category:'defense',source:'counter'},
 ankle_break:{label:'Ankle break',category:'attack',source:'counter'},
 pass_count:{label:'Pass credit',category:'passing',source:'counter'},
 dive:{label:'Dive state',category:'attempt',source:'state'},
 slide:{label:'Slide state',category:'attempt',source:'state'},
 steal_attempt:{label:'Steal attempt',category:'attempt',source:'state'},
 shot:{label:'Shot state',category:'attempt',source:'state'},
 dribble:{label:'Dribble state',category:'attempt',source:'state'},
 bicycle:{label:'Bicycle state',category:'attempt',source:'state'},
 stunned:{label:'Stunned',category:'other',source:'state'}
});
function replayPlayerMoments(frames,options={}){
 const byPlayer=new Map(),last=new Map(),explicit=new Set(),baseline=Object.create(null),fallback=[];
 const local=options.localId==null?null:String(options.localId),roster=options.roster||{};
 const keys={Goals:'goal_credit',Assists:'assist',Saves:'save',Steals:'steal',AnkleBreakers:'ankle_break',FilteredPasses:'pass_count'};
 function add(e){
  if(!byPlayer.has(e.id))byPlayer.set(e.id,[]);
  byPlayer.get(e.id).push(e);
 }
 for(const f of frames){
  if(!Number.isFinite(f.t))continue;
  if(local!==null&&f.localStats&&roster[local]?.kind!=='npc'){
   for(const [k,type] of Object.entries(keys)){
    const n=f.localStats[k];if(!Number.isSafeInteger(n)||n<0)continue;
    if(baseline[k]!=null&&n>baseline[k])fallback.push({id:local,t:f.t,type,delta:n-baseline[k],source:'snapshot'});
    baseline[k]=n;
   }
  }
  if(!Array.isArray(f.events))continue;
  for(const e of f.events.slice(0,64)){
   if(!e||!Object.hasOwn(replayMomentTypes,e.type)||e.playerId==null||!Number.isFinite(e.t)||Math.abs(e.t-f.t)>.1)continue;
   const spec=replayMomentTypes[e.type],id=String(e.playerId);
   if(e.source!==spec.source||roster[id]?.kind==='npc'||(f.players||[]).some(p=>String(p.id)===id&&p.kind==='npc'))continue;
   const delta=e.source==='counter'?e.delta:1;
   if(!Number.isSafeInteger(delta)||delta<1)continue;
   const key=id+'|'+e.type,signature=e.t+'|'+delta;
   if(last.get(key)===signature)continue;last.set(key,signature);
   if(e.source==='counter'&&id===local)explicit.add(e.type);
   add({id,t:e.t,type:e.type,delta,source:e.source});
  }
 }
 // Legacy recordings may only have local snapshots. Prefer explicit credits for a counter
 // whenever that counter has an event stream, avoiding double-counted highlights.
 for(const e of fallback)if(!explicit.has(e.type))add(e);
 for(const rows of byPlayer.values())rows.sort((a,b)=>a.t-b.t);
 return byPlayer;
}
function replayFilterMoments(rows,filter='all',start=-Infinity,end=Infinity){
 return rows.filter(e=>e.t>=start&&e.t<=end&&(filter==='all'||e.type===filter||replayMomentTypes[e.type]?.category===filter));
}


/* Roblox subplaces may share the same pitch. A different place ID is a warning,
 * not proof of different geometry; never silently discard an imported replay. */
function replayOverallEligibility(recording,geometry){
 const m=recording.meta||{},demo=m.id==='public-synthetic-demo-v1';
 if(m.personalLive||m.kind==='network-synthetic')return {eligible:false,reason:'Live recording',demo};
 if(!(recording.frames?.length>1))return {eligible:false,reason:'Not enough frames',demo};
 const mismatch=m.placeId!=null&&geometry.placeId!=null&&String(m.placeId)!==String(geometry.placeId);
 return {eligible:true,mismatch,reason:mismatch?'Different place ID — shared pitch calibration assumed':'',demo};
}


/* Ranking uses the same observed data and identity grouping as Overall Stats.
 * Missing counter coverage is not a zero and cannot receive a rank. */
const replayLeaderboardCounters=['Goals','Assists','Saves','Steals','AnkleBreakers','FilteredPasses','Points'];
function replayLeaderboardRows(groups,mode='total',sort='Goals',minMatches=1,search=''){
 const rows=[],query=search.trim().toLowerCase();
 for(const g of groups.values()){
  if(g.rows.size<minMatches||query&&!g.label.toLowerCase().includes(query))continue;
  const stats=replayOverallAggregate(g),n=stats.matches,metrics=Object.create(null),coverage=Object.create(null);
  metrics.matches=n;metrics.seconds=mode==='average'?stats.seconds/n:stats.seconds;
  metrics.distance=mode==='average'?stats.distance/n:stats.distance;
  metrics.held=mode==='average'?stats.held/n:stats.held;
  metrics.possession=stats.seconds>0?100*stats.held/stats.seconds:null;
  metrics.speed=stats.moveSeconds>0?stats.distance/stats.moveSeconds:null;
  for(const k of replayLeaderboardCounters){
   const c=stats.stats[k];metrics[k]=c?(mode==='average'?c.total/c.observed:c.total):null;coverage[k]=c?.observed||0;
  }
  rows.push({key:g.key,label:g.label,metrics,coverage,matches:n});
 }
 const valid=v=>Number.isFinite(v);
 rows.sort((a,b)=>{
  const x=a.metrics[sort],y=b.metrics[sort];
  return Number(valid(y))-Number(valid(x))||(valid(x)&&valid(y)?y-x:0)||b.matches-a.matches||a.label.localeCompare(b.label)||a.key.localeCompare(b.key);
 });
 let rank=0,last=null;
 for(let i=0;i<rows.length;i++){
  const row=rows[i],v=row.metrics[sort];
  if(!valid(v)){row.rank=null;continue}
  if(last===null||v!==last)rank=i+1;
  row.rank=rank;last=v;
 }
 return rows;
}


/* Sparse scoreboard changes: accumulate increases within a session and range,
 * never treat a nonzero first observation or a reset as newly earned points. */
function replayBoardCounterDeltas(frames,start,end,roster={}){
 const totals=new Map(),baselines=new Map(),keys=['Points','Goals','Assists','Saves','Steals'];
 for(const f of frames){
  if(f.t>end)break;
  if(!Number.isFinite(f.t)||!Array.isArray(f.playerScoreboard)||f.playerScoreboard.length>64)continue;
  const seen=new Set();
  for(const row of f.playerScoreboard){
   if(!row||row.id==null||!['Home','Away'].includes(row.team))continue;
   const id=String(row.id),session=JSON.stringify([id,String(row.replaySessionId??id)]);
   if(seen.has(id)||roster[id]?.kind==='npc')continue;seen.add(id);
   if(!baselines.has(session))baselines.set(session,Object.create(null));
   const prev=baselines.get(session);
   for(const k of keys){
    const v=row[k];if(!Number.isSafeInteger(v)||v<0||v>=1e12)continue;
    const old=prev[k];prev[k]=v;
    if(f.t<start)continue;
    // A recorded zero is evidence; an initial positive value alone is not a delta.
    if(old==null&&v!==0)continue;
    if(!totals.has(id))totals.set(id,Object.create(null));
    const total=totals.get(id);
    total[k]=(total[k]??0)+(old!=null&&v>=old?v-old:0);
   }
  }
 }
 return totals;
}
