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
 const matchBounds=replayMatchClockBounds(frames);
 const requestedStart=Number.isFinite(options.start)?options.start:frames[0]?.t??0,requestedEnd=Number.isFinite(options.end)?options.end:frames.at(-1)?.t??requestedStart;
 const start=Math.max(requestedStart,matchBounds.start),end=Math.max(start,Math.min(requestedEnd,matchBounds.end));
 const onField=cf=>Array.isArray(cf)&&Number.isFinite(cf[0])&&Number.isFinite(cf[2])&&cf[0]>=b.minX&&cf[0]<=b.maxX&&cf[2]>=b.minZ&&cf[2]<=b.maxZ;
 const bin=cf=>Math.min(nz-1,Math.floor((cf[2]-b.minZ)/dz*nz))*nx+Math.min(nx-1,Math.floor((cf[0]-b.minX)/dx*nx));
 const restY=geometry.characterRestYApprox??geometry.illustrativeGroundY??7;
 const active=p=>p&&(p.team==='Home'||p.team==='Away')&&replayActiveActor(p,geometry,options.roster||{})&&onField(p.cf)&&Number.isFinite(p.cf[1])&&p.cf[1]>=restY-35&&p.cf[1]<=restY+80;
 const localId=options.localId==null?null:String(options.localId);const cut=f=>f?.cutscene===true||f?.localStats?.InCutscene===true||(localId!==null&&f.players?.some(p=>String(p.id)===localId&&p.states?.InCutscene===true));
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
 const tactical=replayTacticalEvents(frames,geometry,{...options,start,end,goalWindows,actors});
 return {tactical,actors,teams,covered,gapSeconds,celebrationSeconds,matchBounds,goalFallbackCount:goalWindows.fallbackCount||0,ballHeat,ballSeconds,nx,nz,start,end,actorLimit};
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
  ...(Array.isArray(f.events)?{events:f.events.map(e=>e?.playerId!=null?{...e,playerId:remap(e.playerId)}:e)}:{}),
  ...(Array.isArray(f.animationEvents)?{animationEvents:f.animationEvents.map(e=>e?.actorId!=null?{...e,actorId:String(remap(e.actorId))}:e)}:{})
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
/* Recorder sessions can include a lobby countdown and the post-match 0:30
 * reset. Keep actual overtime at 0:00; never infer a match end merely from zero. */
function replayMatchClockBounds(frames){
 let start=frames[0]?.t??0,end=frames.at(-1)?.t??start,previous=null,first=null,lastScore=null,lastGoal=null;
 const score=f=>{const v=[f.scoreboard?.home,f.scoreboard?.away];return v.every(x=>x!=null&&String(x).trim()!==''&&Number.isFinite(Number(x)))?v.map(Number):null};
 for(const f of frames){
  if(!Number.isFinite(f.t))continue;
  const clock=replayClockSeconds(f.scoreboard?.timer),s=score(f);
  if(s&&lastScore&&s.every((v,i)=>v>=lastScore[i])&&s.some((v,i)=>v>lastScore[i]))lastGoal=f.t;
  if(clock!==null){
   if(first===null)first={clock,score:s};
   if(previous!==null&&clock!==previous){
    if(first.clock<=30&&first.score?.every(x=>x===0)&&previous<=30&&clock>=120&&s?.every(x=>x===0)&&lastGoal===null)start=f.t;
    else if(clock===30&&previous!==31&&f.t>start+30&&(previous<30&&lastScore&&lastScore[0]!==lastScore[1]||previous>34&&lastGoal!==null&&f.t-lastGoal>.25&&f.t-lastGoal<30&&s&&Math.abs(s[0]-s[1])>=5)){
     end=f.t;break;
    }
   }
   previous=clock;
  }
  if(s&&lastScore&&lastScore.some(x=>x>0)&&s.every(x=>x===0)&&clock!==null&&clock<=30&&f.t>start+30){end=f.t;break}
  if(s)lastScore=s;
 }
 return {start,end};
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
  if(pending.clock===null||pending.tiedAtZero){end=Math.min(end,pending.goal+5);fallbackCount++}
  push(pending.start,end);pending=null;
 }
 for(const f of frames){
  if(!Number.isFinite(f.t))continue;
  const h=score(f.scoreboard?.home),a=score(f.scoreboard?.away),clock=replayClockSeconds(f.scoreboard?.timer);
  const goal=h!==null&&a!==null&&prev&&h>=prev[0]&&a>=prev[1]&&(h>prev[0]||a>prev[1]);
  if(goal){
   if(pause==='clock'){
    if(!pending)pending={start:f.t,goal:f.t,clock,tiedAtZero:clock===0&&h===a};
    else{pending.goal=f.t;pending.tiedAtZero=clock===0&&h===a;if(clock!==null)pending.clock=clock}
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
  for(const [k,v] of Object.entries(a.counters)){if(!Number.isFinite(v))continue;const c=stats[k]??(stats[k]={total:0,observed:0,seconds:0});c.total+=v;c.observed++;c.seconds+=a.metricSeconds?.[k]??a.seconds}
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
 stunned:{label:'Stunned',category:'other',source:'state'},
 completed_transfer:{label:'Completed pass candidate',category:'passing',source:'inferred'},reception:{label:'Teammate reception',category:'passing',source:'inferred'},interception:{label:'Interception candidate',category:'defense',source:'inferred'},recovery:{label:'Loose-ball recovery',category:'defense',source:'inferred'},acquisition:{label:'Ball acquisition',category:'other',source:'inferred'},pre_assist:{label:'Secondary assist candidate',category:'attack',source:'inferred'},aerial_win:{label:'Aerial win candidate',category:'defense',source:'inferred'},ability_use:{label:'Estimated ability use',category:'other',source:'inferred'}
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
   if(spec.source==='inferred'||e.source!==spec.source||roster[id]?.kind==='npc'||(f.players||[]).some(p=>String(p.id)===id&&p.kind==='npc'))continue;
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



/* Inferred football analytics. Ownership observations are not explicit kick inputs.
 * Only continuous, known ball histories can yield attributed transfers. */
const replayTacticalLabels={
 Receptions:'Teammate receptions',Acquisitions:'Ball acquisitions',CompletedTransfers:'Completed pass candidates',ForwardPasses:'Forward passes',BackwardPasses:'Backward passes',LateralPasses:'Lateral passes',ProgressivePasses:'Progressive passes',Recoveries:'Loose-ball recoveries',Interceptions:'Interception candidates',Turnovers:'Opponent takeovers',PreAssists:'Secondary assist candidates',AbilityUses:'Estimated ability uses',AerialWins:'Aerial win candidates',AerialContests:'Aerial contest candidates'
};
function replayTacticalEvents(frames,geometry,options={}){
 const actors=options.actors||new Map(),roster=options.roster||{},start=options.start??-Infinity,end=options.end??Infinity,windows=options.goalWindows||replayGoalWindows(frames),bounds=geometry.bounds,ground=geometry.characterRestYApprox??geometry.illustrativeGroundY??7;
 const flip=geometry.penaltyAreas?.find(p=>p.x>(bounds.minX+bounds.maxX)/2)?.name||'Home';
 const width=bounds.maxX-bounds.minX,events=[],byPlayer=new Map(),counts=new Map(),coverage=new Map(),roles=new Map(),ability=new Map(),abilityCoverage=new Map(),slots=new Map(),roleState=new Map(),recentPasses=[];
 const coords=cf=>Array.isArray(cf)&&cf.slice(0,3).length===3&&cf.slice(0,3).every(Number.isFinite)&&cf[0]>=bounds.minX&&cf[0]<=bounds.maxX&&cf[2]>=bounds.minZ&&cf[2]<=bounds.maxZ;
 const human=p=>p&&!replayNpc(p,roster)&&(p.team==='Home'||p.team==='Away')&&coords(p.cf)&&Math.abs(p.cf[1]-ground)<80;
 const id=p=>String(p.id);
 const bump=(who,key,n=1)=>{if(!actors.has(who))return;let c=counts.get(who);if(!c){c=Object.create(null);counts.set(who,c)}c[key]=(c[key]||0)+n};
 const add=(who,type,t,extra={})=>{if(!actors.has(who)||t<start||t>end||events.length>=50000)return;const e={id:who,type,t,source:'inferred',delta:1,...extra};events.push(e);if(!byPlayer.has(who))byPlayer.set(who,[]);byPlayer.get(who).push(e)};
 let last=null,flight=null,prevTime=null,prevCut=false,windowIndex=0,aerial=null,prevGoal=null,segment=0,lastAssistCredits=[];
 const reset=()=>{last=null;flight=null;aerial=null;recentPasses.length=0;slots.clear();segment++};
 const pos=cf=>[cf[0],cf[2]];
 for(const f of frames){
  if(!Number.isFinite(f.t)||f.t>end)break;
  const dt=prevTime===null?0:f.t-prevTime;prevTime=f.t;const wasCut=prevCut;prevCut=f.cutscene===true||f.localStats?.InCutscene===true;
  while(windowIndex<windows.length&&windows[windowIndex][1]<=f.t)windowIndex++;
  const paused=windowIndex<windows.length&&windows[windowIndex][0]<=f.t;
  const players=(f.players||[]).filter(human),present=new Map(players.map(p=>[id(p),p]));
  // Roles are recorded by the scoreboard, not inferred from heatmap position.
  if(Array.isArray(f.playerScoreboard))for(const r of f.playerScoreboard){if(r&&typeof r.position==='string'&&r.id!=null)roleState.set(String(r.id),{position:r.position,team:r.team,t:f.t})}
  const score=[f.scoreboard?.home,f.scoreboard?.away].map(v=>v==null||v===''?NaN:Number(v));
  const goal=score.every(Number.isFinite)&&prevGoal&&score.every((v,i)=>v>=prevGoal[i])&&score.some((v,i)=>v>prevGoal[i]);
  if(score.every(Number.isFinite))prevGoal=score;
  // Match a credited assist to the most recent same-team pass into the assister before a goal.
  if(Array.isArray(f.events))for(const e of f.events){
   if(e?.source==='counter'&&e.type==='assist'&&Number.isFinite(e.t)&&Math.abs(e.t-f.t)<=.1&&e.delta===1){
    const who=String(e.playerId),p=recentPasses.findLast(v=>v.to===who&&e.t-v.t>=0&&e.t-v.t<=10);
    if(p&&!p.preAssist&&p.from!==who){p.preAssist=true;if(e.t>=start){bump(p.from,'PreAssists');add(p.from,'pre_assist',e.t,{other:who,segment})}}
   }
  }
  if(paused||dt>.25||dt<0||prevCut||wasCut){reset();continue}
  const inRange=f.t>=start;
  if(inRange&&dt>0)for(const p of players){const who=id(p),role=roleState.get(who);if(role&&role.team===p.team){let rs=roles.get(who);if(!rs){rs=new Map();roles.set(who,rs)}rs.set(role.position,(rs.get(role.position)||0)+dt)}}
  const known=f.ball?.state==='free'||f.ball?.state==='held';
  const holders=players.filter(p=>p.hasBall===true);
  const owner=f.ball?.state==='held'?(present.get(String(f.ball.owner))||(f.ball.owner==null&&holders.length===1?holders[0]:null)):null;
  const validBall=known&&coords(f.ball?.cf)&&(f.ball.state==='free'||owner);
  if(!validBall){last=null;flight=null;aerial=null;recentPasses.length=0}
  else {
   if(inRange&&dt>0)for(const p of players){const who=id(p);coverage.set(who,(coverage.get(who)||0)+dt)}
   if(!owner&&last&&!flight){flight={from:last,t:f.t,point:last.point};}
   if(f.ball.state==='free'&&f.ball.cf[1]>ground+5){
    const contenders=players.filter(p=>Math.hypot(p.cf[0]-f.ball.cf[0],p.cf[2]-f.ball.cf[2])<=12&&Math.abs(p.cf[1]-f.ball.cf[1])<=12);
    if(contenders.some(p=>p.team==='Home')&&contenders.some(p=>p.team==='Away'))aerial={t:f.t,ids:contenders.map(id)};
   }
   if(owner){
    const who=id(owner),current={id:who,team:owner.team,point:pos(f.ball.cf),t:f.t,session:owner.replaySessionId};
    const prior=flight?.from||last,freeDuration=flight?f.t-flight.t:0;
    if(prior&&prior.id!==who&&inRange){
     bump(who,'Acquisitions');
     if(prior.team===owner.team&&freeDuration<=8){
      const delta=(current.point[0]-prior.point[0])*(owner.team===flip?-1:1),threshold=width*.025,direction=delta>threshold?'forward':delta<-threshold?'backward':'lateral';
      const pass={from:prior.id,to:who,team:owner.team,t:f.t,release:flight?.t??prior.t,fromPoint:prior.point,toPoint:current.point,direction,progressive:delta>=width*.15};
      bump(who,'Receptions');bump(prior.id,'CompletedTransfers');bump(prior.id,direction==='forward'?'ForwardPasses':direction==='backward'?'BackwardPasses':'LateralPasses');if(pass.progressive)bump(prior.id,'ProgressivePasses');
      add(prior.id,'completed_transfer',f.t,{...pass,other:who});add(who,'reception',f.t,{other:prior.id});recentPasses.push(pass);if(recentPasses.length>20)recentPasses.shift();
     }else if(prior.team!==owner.team){
      bump(prior.id,'Turnovers');recentPasses.length=0;
      if(flight&&freeDuration<=4){bump(who,'Interceptions');add(who,'interception',f.t,{other:prior.id})}
      else if(flight){bump(who,'Recoveries');add(who,'recovery',f.t,{other:prior.id})}
      else add(who,'acquisition',f.t,{other:prior.id});
     }else{bump(who,'Recoveries');add(who,'recovery',f.t)}
    }else if(!prior&&flight&&inRange){bump(who,'Acquisitions');bump(who,'Recoveries');add(who,'recovery',f.t)}
    if(aerial&&f.t-aerial.t<=.6&&aerial.ids.includes(who)&&inRange){for(const p of aerial.ids)bump(p,'AerialContests');bump(who,'AerialWins');add(who,'aerial_win',f.t)}
    aerial=null;last=current;flight=null;
   }else if(!flight&&!last){flight={from:null,t:f.t,point:pos(f.ball.cf)}}
   if(flight&&f.t-flight.t>12){flight={from:null,t:f.t,point:pos(f.ball.cf)};last=null;recentPasses.length=0}
  }
  // Cooldown-start estimates: known ready baseline -> future expiry, single-slot update.
  for(const p of players){
   const who=id(p);if(Array.isArray(p.abilitySlots))for(const s of p.abilitySlots){
    const slot=Number(s?.slot),until=s?.cdUntil;
    if([1,2,3].includes(slot)&&Number.isFinite(until))slots.set(who+'|'+slot,{until,name:s.name});
   }
   if(inRange&&[1,2,3].some(slot=>slots.has(who+'|'+slot)))abilityCoverage.set(who,(abilityCoverage.get(who)||0)+Math.max(0,dt));
  }
  if(Array.isArray(f.events))for(const e of f.events){
   if(e?.type!=='ability_slot'||e.source!=='replicated'||!Number.isFinite(e.t)||Math.abs(e.t-f.t)>.1||![1,2,3].includes(e.slot)||!Number.isFinite(e.cdUntil))continue;
   const who=String(e.playerId),key=who+'|'+e.slot,old=slots.get(key),name=typeof e.name==='string'&&e.name!=='?'?e.name:null;
   if(inRange&&present.has(who)&&e.cooldownChanged&&e.batchSize===1&&!e.nameChanged&&old&&old.until<=e.t+.15&&e.cdUntil>e.t+.5&&name&&old.name===name){
    bump(who,'AbilityUses');if(!ability.has(who))ability.set(who,new Map());const m=ability.get(who);m.set(name,(m.get(name)||0)+1);add(who,'ability_use',e.t,{abilityName:name});
   }
   slots.set(key,{until:e.cdUntil,name});
  }
 }
 for(const [who,a] of actors){
  const c=counts.get(who)||{},seconds=Math.min(a.seconds,coverage.get(who)||0),abilitySeconds=Math.min(a.seconds,abilityCoverage.get(who)||0);
  a.metricSeconds=Object.create(null);
  for(const k of Object.keys(replayTacticalLabels)){
   const sample=k==='AbilityUses'?abilitySeconds:seconds;
   // No zero for sparse assist/aerial signals without any positive evidence.
   if(sample<=0||(['PreAssists','AerialWins','AerialContests','AbilityUses'].includes(k)&&c[k]==null))continue;
   a.counters[k]=c[k]||0;a.metricSeconds[k]=sample;
  }
  a.role=[...(roles.get(who)||[])].sort((x,y)=>y[1]-x[1])[0]?.[0]||null;
  a.roleSeconds=roles.get(who)?.get(a.role)||0;
  a.roleExposure=Object.fromEntries(roles.get(who)||[]);
  a.abilityCounts=ability.get(who)||new Map();
 }
 return {events,byPlayer};
}
/* Replay Rating v3: first calibration on 13 competitive v0.20 Lite recordings
 * (24 distinct recorded usernames, 170585 frames, one place). Pooled exposure
 * estimates, rounded. GK sample is small; DEF remains provisional. No player
 * identifiers, raw recordings or individual rankings are embedded. */
const replayRatingModel=Object.freeze({
 ST:[['Goals',.55,.40],['Assists',.26,.20],['PassQuality',2.16,.23],['DefenseQuality',.57,.17]],
 WING:[['Goals',.41,.29],['Assists',.14,.23],['PassQuality',1.24,.30],['DefenseQuality',.60,.18]],
 MID:[['Goals',.25,.12],['Assists',.15,.23],['PassQuality',2.35,.33],['DefenseQuality',.96,.32]],
 DEF:[['Goals',.15,.07],['Assists',.15,.13],['PassQuality',2.35,.30],['DefenseQuality',1.10,.50]],
 GK:[['Saves',3.0,.65],['PassQuality',4.4,.25],['Steals',.45,.10]],
 GENERAL:[['Goals',.28,.25],['Assists',.13,.20],['PassQuality',2.48,.28],['DefenseQuality',.93,.27]]
});
const replayStealReference=Object.freeze({ST:.24,WING:.25,MID:.38,DEF:.45,GENERAL:.36});
function replayRatingRoleName(value){
 const role=String(value||'').toUpperCase();
 if(role==='GK')return 'GK';
 if(/^(CB|LB|RB|LWB|RWB|DF|DEF|SW|LCB|RCB|CBL|CBR)$/.test(role))return 'DEF';
 if(/^(CM|CDM|CAM|LM|RM|MF|MID|DM|AM|LCM|RCM|CML|CMR)$/.test(role))return 'MID';
 if(/^(LW|RW)$/.test(role))return 'WING';
 if(/^(ST|CF|CFL|CFR|FW|FWD|SS|LS|RS)$/.test(role))return 'ST';
 return 'GENERAL';
}
function replayRatingRoleInfo(a){
 if(a.roleExposure){
  const exposure=new Map();let known=0;
  for(const [label,seconds] of Object.entries(a.roleExposure)){
   const r=replayRatingRoleName(label);if(r==='GENERAL'||!Number.isFinite(seconds)||seconds<=0)continue;
   exposure.set(r,(exposure.get(r)||0)+seconds);known+=seconds;
  }
  const best=[...exposure].sort((x,y)=>y[1]-x[1])[0];
  if(best&&best[1]>=a.seconds*.35&&best[1]>=known*.8)return {role:best[0],reliability:.8+.2*Math.min(1,best[1]/a.seconds)};
  return {role:'GENERAL',reliability:.70};
 }
 const role=replayRatingRoleName(a.role);
 if(role==='GENERAL'||a.roleSeconds!=null&&a.roleSeconds<a.seconds*.35)return {role:'GENERAL',reliability:.70};
 return {role,reliability:a.roleSeconds==null?1:.8+.2*Math.min(1,a.roleSeconds/a.seconds)};
}
function replayRatingRole(a){return replayRatingRoleInfo(a).role}
function replayRatingMetric(a,key,role,target){
 const c=a.counters||{},observed=k=>Number.isFinite(c[k])&&c[k]>=0;
 const seconds=k=>Math.min(a.seconds,Math.max(0,a.metricSeconds?.[k]??a.seconds));
 if(key==='PassQuality'){
  if(!observed('CompletedTransfers'))return null;
  const duration=seconds('CompletedTransfers');if(!duration)return null;
  const progressive=observed('ProgressivePasses')?Math.min(c.CompletedTransfers,c.ProgressivePasses):0;
  return {count:c.CompletedTransfers+.5*progressive,seconds:duration,reliability:.75};
 }
 if(key==='DefenseQuality'){
  if(!observed('Steals')||!seconds('Steals'))return null;
  const st=seconds('Steals'),sr=c.Steals*300/st;
  const it=observed('Interceptions')?seconds('Interceptions'):0;
  if(it>=a.seconds*.5){
   const duration=Math.min(st,it),ir=Math.min(8,c.Interceptions*300/it);
   // Treat all possible overlap with steals as already credited. Only the
   // excess inferred interception rate receives discounted extra credit.
   return {count:(sr+.35*Math.max(0,ir-sr))*duration/300,seconds:duration,reliability:.85};
  }
  // Comparable reference when old recordings only contain the official counter.
  return {count:c.Steals*target/replayStealReference[role],seconds:st,reliability:.65};
 }
 if(!observed(key))return null;
 const duration=seconds(key);return duration?{count:c[key],seconds:duration,reliability:1}:null;
}
function replayRatingDetails(group){
 const rows=[...(group?.rows.values()||[])],totalSeconds=rows.reduce((s,a)=>s+(Number.isFinite(a.seconds)?Math.max(0,a.seconds):0),0),buckets=new Map();
 for(const a of rows){
  if(!(a.seconds>0))continue;
  const info=replayRatingRoleInfo(a),role=info.role;
  if(!buckets.has(role))buckets.set(role,{role,seconds:0,roleEvidence:0,metrics:new Map()});
  const bucket=buckets.get(role);bucket.seconds+=a.seconds;bucket.roleEvidence+=a.seconds*info.reliability;
  for(const [key,target] of replayRatingModel[role]){
   const sample=replayRatingMetric(a,key,role,target);if(!sample)continue;
   const x=bucket.metrics.get(key)||{count:0,weightedCount:0,seconds:0,effective:0};
   x.count+=sample.count;x.weightedCount+=sample.count*sample.reliability;x.seconds+=sample.seconds;x.effective+=sample.seconds*sample.reliability;bucket.metrics.set(key,x);
  }
 }
 let weightedUtility=0,ratedSeconds=0,evidenceSeconds=0;const roles=[];
 for(const bucket of buckets.values()){
  let utility=0,coverage=0;const metrics=[];
  for(const [key,target,weight] of replayRatingModel[bucket.role]){
   const x=bucket.metrics.get(key);
   if(!x||!x.seconds){metrics.push({key,target,weight,rate:null,adjusted:null,utility:0,coverage:0});continue}
   const reliability=x.effective/x.seconds,rate=x.count*300/x.seconds;
   // Gamma-Poisson-style prior mean with 180 seconds of reference exposure.
   const adjusted=(x.weightedCount*300+target*180)/(x.effective+180);
   const covered=Math.min(1,x.seconds/bucket.seconds);
   const u=Math.tanh(Math.log((adjusted+.15)/(target+.15))/Math.log(2));
   utility+=weight*covered*reliability*u;
   coverage+=weight*covered*reliability;
   metrics.push({key,target,weight,rate,adjusted,utility:u,coverage:covered*reliability});
  }
  const roleReliability=bucket.roleEvidence/bucket.seconds*(bucket.role==='DEF'?.9:bucket.role==='GK'?.95:1);
  const evidence=coverage*roleReliability;
  const eligible=bucket.seconds>=60&&coverage>=.5;
  roles.push({role:bucket.role,seconds:bucket.seconds,evidence,eligible,metrics});
  if(!eligible)continue;
  ratedSeconds+=bucket.seconds;evidenceSeconds+=evidence*bucket.seconds;weightedUtility+=utility*roleReliability*bucket.seconds;
 }
 const eligible=ratedSeconds>=120&&ratedSeconds>=totalSeconds*.5;
 const u=ratedSeconds?weightedUtility/ratedSeconds:0;
 // Reference level remains 6. The positive scale expands meaningful
 // above-reference utility without guaranteeing anyone an 8 or 9.
 const rating=eligible?replayRatingScale(u):null;
 return {rating,totalSeconds,ratedSeconds,evidence:totalSeconds?evidenceSeconds/totalSeconds:0,roles};
}
function replayGroupRating(group){return replayRatingDetails(group).rating}
function replayRatingScale(u){return Math.max(0,Math.min(10,6+(u>=0?4*Math.tanh(4.5*u):6*u)))}
function replayIndividualRatings(group){return [...(group?.rows||[])].map(([index,a])=>({index,...replayRatingDetails({rows:new Map([[index,a]])})})).filter(r=>Number.isFinite(r.rating)).sort((a,b)=>b.rating-a.rating||a.index-b.index)}

/* Ranking uses the same observed data and identity grouping as Overall Stats.
 * Missing counter coverage is not a zero and cannot receive a rank. */
const replayLeaderboardCounters=['Goals','Assists','Saves','Steals','AnkleBreakers','FilteredPasses','Points',...Object.keys(replayTacticalLabels)];
function replayLeaderboardRows(groups,mode='total',sort='Goals',minMatches=1,search='',minSeconds=0){
 const rows=[],query=search.trim().toLowerCase();
 for(const g of groups.values()){
  if(g.rows.size<minMatches||query&&!g.label.toLowerCase().includes(query))continue;
  const stats=replayOverallAggregate(g),n=stats.matches,metrics=Object.create(null),coverage=Object.create(null);
  if(stats.seconds<minSeconds)continue;
  metrics.matches=n;metrics.seconds=mode==='average'?stats.seconds/n:stats.seconds;
  metrics.distance=mode==='average'?stats.distance/n:mode==='rate'?stats.seconds?stats.distance/stats.seconds*300:null:stats.distance;
  metrics.held=mode==='average'?stats.held/n:mode==='rate'?stats.seconds?stats.held/stats.seconds*300:null:stats.held;
  const ratingDetails=replayRatingDetails(g);metrics.rating=ratingDetails.rating;metrics.bestRating=replayIndividualRatings(g)[0]?.rating??null;
  metrics.possession=stats.seconds>0?100*stats.held/stats.seconds:null;
  metrics.speed=stats.moveSeconds>0?stats.distance/stats.moveSeconds:null;
  for(const k of replayLeaderboardCounters){
   const c=stats.stats[k];metrics[k]=c?(mode==='average'?c.total/c.observed:mode==='rate'?c.seconds>0?c.total/c.seconds*300:null:c.total):null;coverage[k]=c?.observed||0;
  }
  rows.push({key:g.key,label:g.label,metrics,coverage,matches:n,ratingDetails});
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


// Decision review uses the release frame for comparisons. Reception data is shown separately.
function replayDecisionOptions(frame,pass,geometry,roster={}){
 const b=geometry.bounds, width=b.maxX-b.minX;
 const right=geometry.penaltyAreas?.find(p=>p.x>(b.minX+b.maxX)/2)?.name||'Home';
 const sign=pass.team===right?-1:1;
 const players=(frame.players||[]).filter(p=>['Home','Away'].includes(p.team)&&!replayNpc(p,roster)&&
   Array.isArray(p.cf)&&p.cf.slice(0,3).every(Number.isFinite)&&p.cf[0]>=b.minX&&p.cf[0]<=b.maxX&&p.cf[2]>=b.minZ&&p.cf[2]<=b.maxZ&&Math.abs(p.cf[1]-(geometry.characterRestYApprox??7))<80);
 const mates=players.filter(p=>p.team===pass.team),opponents=players.filter(p=>p.team!==pass.team);
 const from=mates.find(p=>String(p.id)===pass.from);
 if(!from||!opponents.length)return null;
 const dist=(p,q)=>Math.hypot(p.cf[0]-q.cf[0],p.cf[2]-q.cf[2]);
 const options=mates.filter(p=>p!==from).map(p=>{
  const marker=opponents.reduce((a,v)=>dist(p,a)<=dist(p,v)?a:v);
  const gain=(p.cf[0]-from.cf[0])*sign,space=dist(p,marker);
  return {p,marker,space,gain,length:dist(p,from)};
 });
 const chosen=options.find(o=>String(o.p.id)===pass.to);
 if(!chosen)return null;
 const other=options.filter(o=>o!==chosen&&o.length<=chosen.length+width*.05&&o.gain>=chosen.gain-width*.10)
  .sort((a,b)=>b.space-a.space)[0];
 const alternative=other&&other.space>=chosen.space+width*.04?other:null;
 const grade=alternative?'?!  Compare options':chosen.gain>=width*.15&&chosen.space>=width*.06?'!  Open forward option':chosen.space<width*.035?'Tight marking':'Review';
 return {from,chosen,alternative,grade,counts:[mates.length,opponents.length]};
}

function mountReplayDecisions(){
 const panel=document.getElementById('analysis-tactics'),target=document.getElementById('tacticalRoster');
 if(!panel||!target||document.getElementById('decisionReview'))return;
 function el(tag,text,parent){
  const node=document.createElement(tag);if(text!=null)node.textContent=text;parent.append(node);return node;
 }
 const root=document.createElement('section');root.id='decisionReview';
 panel.querySelector('.analytics-heading')?.after(root);
 el('style',`
 #decisionReview{padding:18px;margin:16px 0 25px;border:1px solid #344962;border-radius:15px;background:#101d30;color:#e8f2ff;overflow-wrap:anywhere}
 #decisionReview h3{font-size:21px;margin:0 0 8px}#decisionReview h4{font-size:17px;margin:10px 0;color:#92ddff}
 #decisionReview p{font-size:14px;line-height:1.55;color:#bed0e5;margin:6px 0 12px}
 #decisionReview .dr-controls{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:12px 0}
 #decisionReview :is(button,select){max-width:100%;min-height:40px;padding:8px 12px;background:#1b3250;color:#eef6ff;border:1px solid #415d7c;border-radius:9px;cursor:pointer}
 #decisionReview select{min-width:0;flex:1 1 220px}#decisionReview button:disabled{opacity:.45;cursor:default}
 #decisionReview .dr-watch{color:#092039;background:#93deff;font-weight:700}
 #decisionReview .dr-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:12px;margin:12px 0}
 #decisionReview .dr-card{background:#0b1626;border-radius:10px;padding:14px;min-width:0}
 #decisionReview summary{cursor:pointer;color:#a4daff;padding:7px 0;font-size:14px}
 #decisionReview .dr-meter{height:5px;background:#30435b;border-radius:6px;margin:6px 0 12px;overflow:hidden}
 #decisionReview .dr-meter i{display:block;height:100%;background:#73dace}
 `,root);
 el('h3','Pass review',root);
 el('p','Compare teammates at release, then check what happened. Same-team transfers are inferred and may include loose balls.',root);
 const controls=el('div',null,root);controls.className='dr-controls';
 const filter=el('select',null,controls);filter.setAttribute('aria-label','Passer');
 const pick=el('select',null,controls);pick.setAttribute('aria-label','Pass moment');
 const body=el('div',null,root);
 const nav=el('div',null,root);nav.className='dr-controls';
 function button(label,fn){const b=el('button',label,nav);b.type='button';b.onclick=fn;return b}
 const back=button('← Previous',()=>{pick.selectedIndex--;show()});
 const next=button('Next →',()=>{pick.selectedIndex++;show()});
 const watch=button('Watch in replay',()=>{
  const row=rows[pick.selectedIndex];if(!row)return;
  analyticsTab('replay');const seek=document.getElementById('seek');
  seek.value=String(Math.max(Number(seek.min),row.release-2));seek.dispatchEvent(new Event('input'));
  document.getElementById('replayView').scrollIntoView({block:'start'});
 });watch.className='dr-watch';
 const help=el('details',null,root);el('summary','How to read the review',help);
 el('p','Space is the horizontal distance to the nearest recorded human opponent. Forward gain uses the attacking direction at release. An open forward option gains at least 15% of pitch length with at least 6% clearance. Tight marking means under 3.5%.',help);
 el('p','Compare options flags a teammate with at least 4% more clearance, no more than 5% extra passing distance and at most 10% less progress, all relative to pitch length. These are coaching heuristics. Aim, tracking, protection, line of sight and actual reach can change the decision. Missing players can inflate space.',help);
 let all=[],rows=[],lastMatch;
 const label=id=>String(nameFor(id));
 function frameAt(time){
  let l=0,h=frames.length;
  while(l<h){const mid=(l+h)>>1;if(frames[mid].t<time)l=mid+1;else h=mid}
  return frames[l];
 }
 function show(){
  body.replaceChildren();const n=pick.selectedIndex,e=rows[n];
  back.disabled=n<=0;next.disabled=n>=rows.length-1;watch.disabled=!e;
  if(!e){el('p','No completed transfers with a recorded flight in this selection. Try a wider time range or another team.',body);return}
  const f=frameAt(e.release),d=f&&replayDecisionOptions(f,e,calibration,roster);
  const board=f?.scoreboard;
  el('p',[e.team,board?.timer&&('Clock '+board.timer),board?.home!=null&&board?.away!=null&&('Home '+board.home+' – '+board.away+' Away'),d&&d.counts.join(' v ')+' human players in view'].filter(Boolean).join('  ·  '),body);
  el('strong',label(e.from)+' → '+label(e.to),body);
  if(!d){el('p','Insufficient positions at release to compare options.',body);return}
  const kit=p=>typeof kitAt==='function'?kitAt(p.id,e.release):null;
  const describe=p=>[label(p.id),styleAt(p.id,e.release)||kit(p)?.style||p.style].filter(Boolean).join(' · ');
  el('h4',d.grade,body);
  const grid=el('div',null,body);grid.className='dr-options';
  for(const [o,title] of [[d.chosen,'Receiver'],[d.alternative,'Other option']]){
   if(!o)continue;
   const card=el('div',null,grid);card.className='dr-card';
   el('strong',title+' · '+describe(o.p),card);
   el('p',Math.round(o.space)+' studs of space  ·  '+(o.gain>=0?'+':'')+Math.round(o.gain)+' studs forward',card);
   const meter=el('div',null,card);meter.className='dr-meter';meter.setAttribute('aria-hidden','true');
   el('i',null,meter).style.width=(100*o.space/Math.max(1,d.chosen.space,d.alternative?.space||0))+'%';
   el('p','Nearest opponent · '+describe(o.marker),card);
  }
  el('p',d.alternative?'Would the extra space justify changing targets? Check the defender’s reach and whether the pass could get there.':d.grade.startsWith('!')?'The receiver starts in space upfield. Check whether the nearest defender closes the gap during flight.':'Check the receiver’s next touch. Can they turn, or do they need a quick return pass?',body);
  const kits=el('details',null,body);el('summary','Styles and abilities at release',kits);
  for(const p of new Set([d.from,d.chosen.p,d.chosen.marker,d.alternative?.p,d.alternative?.marker].filter(Boolean))){
   const k=kit(p);el('strong',describe(p),kits);
   const slots=k?.slots||[];
   const spent=slots.filter(s=>Number.isFinite(s.cdUntil)&&s.cdUntil>e.release);
   if(spent.length)el('p',spent.length+' cooldown'+(spent.length===1?'':'s')+' still running at release. Longest remaining ≈ '+Math.ceil(Math.max(...spent.map(s=>s.cdUntil))-e.release)+'s.',kits);
   const lines=slots.map(s=>{
    const cd=Number.isFinite(s.cdUntil)?(s.cdEstimated?'≈ ':'')+(s.cdUntil>e.release?Math.ceil(s.cdUntil-e.release)+'s left':'cooldown elapsed'):'cooldown unknown';
    return (s.name&&s.name!=='?'?s.name+(s.source==='reported'?'':' (inferred)'):'Slot '+s.slot)+' ('+cd+')';
   });
   el('p',lines.join(' · ')||'No ability data recorded',kits);
  }
  el('p','Cooldown estimates do not confirm that a move could activate.',kits);
  const outcome=el('details',null,body);el('summary','See the outcome',outcome);
  el('p',label(e.to)+' took possession after '+(e.t-e.release).toFixed(2)+'s. The ball moved '+Math.round(Math.hypot(e.toPoint[0]-e.fromPoint[0],e.toPoint[1]-e.fromPoint[1]))+' studs horizontally between holders.',outcome);
 }
 function select(keep){
  rows=all.filter(e=>!filter.value||e.from===filter.value);
  pick.replaceChildren(...rows.map((e,n)=>new Option((n+1)+' · '+fmt(e.release)+' · '+label(e.from)+' → '+label(e.to),String(n))));
  if(keep&&rows.includes(keep))pick.selectedIndex=rows.indexOf(keep);
  pick.disabled=!rows.length;show();
 }
 function refresh(){
  if(!matchAnalysis||panel.hidden)return;
  const keep=lastMatch===matchAnalysis?rows[pick.selectedIndex]:null;
  const previous=lastMatch===matchAnalysis?filter.value:'';lastMatch=matchAnalysis;
  const team=document.getElementById('tacticsTeam').value;
  all=matchAnalysis.tactical.events.filter(e=>e.type==='completed_transfer'&&e.release>=matchAnalysis.start&&e.t-e.release>=.08&&(team==='all'||team===e.team));
  const ids=[...new Set(all.map(e=>e.from))];
  filter.replaceChildren(new Option('All passers',''),...ids.map(id=>new Option(label(id),id)));
  filter.value=ids.includes(previous)?previous:'';select(keep);
 }
 filter.onchange=()=>select();pick.onchange=show;
 new MutationObserver(refresh).observe(target,{childList:true});
 refresh();
}
if(typeof document!=='undefined'&&typeof window!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountReplayDecisions,{once:true});
 else mountReplayDecisions();
}

// Inline review shares the same release-frame calculations as Tactical analysis.
function replayPassIndex(events,time){
 let low=0,high=events.length;
 while(low<high){const m=(low+high)>>1;if(events[m].release<=time+.00051)low=m+1;else high=m}
 return low-1;
}
function mountInlinePassReview(){
 const byId=id=>document.getElementById(id);
 const stage=byId('videoStage'),seek=byId('seek'),play=byId('play');
 if(!stage||!seek||!play||byId('inlinePassReview'))return;
 function make(tag,parent,txt=''){
  const el=document.createElement(tag);el.textContent=txt;parent.append(el);return el;
 }
 const panel=document.createElement('details');panel.id='inlinePassReview';
 stage.after(panel);
 const title=make('summary',panel,'Pass review');
 const wrap=make('div',panel),line=make('div',wrap),lead=make('strong',line),grade=make('span',line);
 const explanation=make('div',wrap),controls=make('div',wrap);
 line.className='pr-line';controls.className='pr-controls';
 const marks=make('div',seek.parentElement);marks.id='passTimelineTicks';marks.setAttribute('aria-hidden','true');
 make('style',document.head,`
 #inlinePassReview{box-sizing:border-box;flex:none;min-width:0;width:100%;margin:6px 0 0;padding:0 12px;background:#101d30;color:#eaf4ff;border:1px solid #314660;border-radius:10px;font:14px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}
 #inlinePassReview summary{padding:10px 0;font-weight:650;cursor:pointer;color:#97ddff}
 #inlinePassReview>div{padding-bottom:10px}
 #inlinePassReview .pr-line,#inlinePassReview .pr-controls{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px}
 #inlinePassReview .pr-line span{color:#87e6ce}
 #inlinePassReview .pr-line+div{color:#c6d6ea;margin:4px 0 8px}
 #inlinePassReview button,#inlinePassReview select{background:#1a304a;color:#eef7ff;border:1px solid #405c76;border-radius:8px;font:600 13px system-ui;padding:8px 10px;min-height:36px;max-width:100%;min-width:0;cursor:pointer}
 #inlinePassReview select{flex:1 1 150px}
 #inlinePassReview button:disabled{opacity:.45;cursor:default}
 #inlinePassReview button:last-child{background:#95dfff;color:#0b1725}
 #inlinePassReview [hidden]{display:none!important}
 #passTimelineTicks{pointer-events:none;position:absolute;left:9px;right:9px;top:2px;height:6px;z-index:3}
 #passTimelineTicks i{position:absolute;background:#8edcff;width:2px;height:5px;border-radius:2px;transform:translateX(-50%)}
 #passTimelineTicks i.active{background:#fff;box-shadow:0 0 4px #77dbff;width:5px;height:7px}
 #replayFullscreenShell.is-fullscreen #inlinePassReview{max-height:33%;overflow:auto;margin:0}
 @media(max-width:560px){#inlinePassReview .pr-controls{gap:5px}#inlinePassReview button{padding:7px}#inlinePassReview select{flex-basis:100%}}
 `);
 let model,source,events=[],shown=-2,pinned=-1,jumping=false;
 function button(label,action){const b=make('button',controls,label);b.type='button';b.onclick=action;return b}
 const list=make('select',controls);list.setAttribute('aria-label','Jump to pass');
 const prev=button('← Prev',()=>jump(shown-1)),next=button('Next →',()=>jump(shown+1));
 const pause=button('At release',()=>jump(shown)),replay=button('↻ Buildup',()=>jump(shown,true));
 list.onchange=()=>jump(list.selectedIndex-1);
 function jump(n,run=false){
  const e=events[n];if(!e)return;
  pinned=run?n:-1;
  playing=false;play.textContent='Play';
  seek.value=String(Math.max(Number(seek.min),e.release-(run?2:0)));
  jumping=true;try{seek.dispatchEvent(new Event('input'))}finally{jumping=false}
  if(run)play.click();
  showVideoControls();sync();
 }
 function rebuild(){
  source=frames;model=matchAnalysis;pinned=-1;shown=-2;
  events=(model?.tactical?.events||[]).filter(e=>e.type==='completed_transfer'&&e.release>=model.start&&e.t-e.release>=.08).sort((a,b)=>a.release-b.release);
  title.textContent='Pass review · '+events.length+' inferred transfers';
  const min=Number(seek.min),span=Math.max(.001,Number(seek.max)-min);
  list.replaceChildren(new Option('Select a pass',''),...events.map((e,n)=>new Option(fmt(e.release)+' · '+nameFor(e.from)+' → '+nameFor(e.to),String(n))));
  list.options[0].disabled=true;
  marks.replaceChildren(...events.map(e=>{const mark=document.createElement('i');mark.style.left=Math.max(0,Math.min(100,(e.release-min)*100/span))+'%';return mark}));
 }
 function sync(){
  if(!panel.open)return;
  if(model!==matchAnalysis||source!==frames)rebuild();
  const time=Number(seek.value);
  if(pinned>=0&&(time>=events[pinned].release||time<events[pinned].release-2.01))pinned=-1;
  const n=pinned>=0?pinned:replayPassIndex(events,time);

  if(n===shown)return;
  marks.children[shown]?.classList.remove('active');marks.children[n]?.classList.add('active');
  shown=n;list.selectedIndex=n+1;controls.hidden=!events.length;
  prev.disabled=n<1;next.disabled=n>=events.length-1;pause.disabled=replay.disabled=n<0;
  grade.textContent='';
  if(n<0){
   lead.textContent=events.length?'Before the first pass':'No passes to review';
   explanation.textContent=events.length?'Blue ticks mark releases. Play normally or choose Next to pause at the first one.':'Try another match or widen the range in Tactical analysis.';return;
  }
  const e=events[n];let lo=0,hi=frames.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid].t<e.release)lo=mid+1;else hi=mid}
  const f=frames[lo],d=f&&replayDecisionOptions(f,e,calibration,roster);
  lead.textContent=fmt(e.release)+' · '+nameFor(e.from)+' → '+nameFor(e.to);
  if(!d){explanation.textContent='Player positions are incomplete for this pass.';return}
  grade.textContent=d.grade;
  const label=p=>[nameFor(p.id),styleAt(p.id,e.release)||p.style].filter(Boolean).join(' · ');
  explanation.textContent='At release, '+label(d.chosen.p)+' had '+Math.round(d.chosen.space)+' studs to the nearest opponent. '+
   (d.alternative?label(d.alternative.p)+' had '+Math.round(d.alternative.space)+'. Was that lane reachable?':'Nearest opponent · '+(styleAt(d.chosen.marker.id,e.release)||d.chosen.marker.style||nameFor(d.chosen.marker.id))+'.');
 }
 const observer=new MutationObserver(sync);
 panel.ontoggle=()=>{
  observer.disconnect();marks.hidden=!panel.open;
  if(!panel.open){title.textContent='Pass review';return}
  if(!matchAnalysis&&frames.length>1)rebuildMatchAnalysis();
  rebuild();sync();
  observer.observe(seek,{attributes:true,attributeFilter:['aria-valuetext','max','min']});
 };
 seek.addEventListener('input',()=>{if(panel.open){if(!jumping)pinned=-1;sync()}});
 byId('liveNames')?.addEventListener('change',()=>{if(panel.open){rebuild();sync()}});
 const review=byId('decisionReview');
 if(review){
  const link=make('a',review,'Explore Rare styles & GK scenarios ↗');link.href='/replays/values/';link.target='_blank';link.rel='noopener';link.style.color='#94dafe';
 }
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountInlinePassReview,{once:true});
 else mountInlinePassReview();
}
