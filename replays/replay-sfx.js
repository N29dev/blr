/* Local replay SFX reconstruction. Observations are candidates, not original audio events. */
(function(){
"use strict";
const norm=s=>String(s??"").toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases={
 "chigiri:highspeedspeedster":"High-speed speedster","chigiri:parkourshot":"Parkour shot","chigiri:dash":null,"chigiri:pantherillusion":"Panther illusion","chigiri:nobreakdribble":"No-break dribble new",
 "chigiri:44panthersnipe":"44PantherShot","chigiri:machcutin":"MACH CUT IN",
 "nagi:trap":"NELNagiTrapStart","nagi:trapshot":"NELNagiTrapShot","nagi:directheellift":"Direct Heel Lift","nagi:dash":null,"nagi:zeroresetturn":"zero reset return","nagi:skulltrap":"Skull trap",
 "nagi:twostagevolley":"TwoStageNagi","nagi:fivestagevolley":"FiveStageNagi",
 "reo:camouflage":"CamouflageReo","reapersae:scytheslam":"ScytheSlam","reapersae:scythepass":"Scythe pass",
 "snuffy:phoenixdribbling":"PhoenixDribble SK","snuffy:phoenixintercept":"SnuffyPhoenixInterceptSFX","snuffy:rationalperfectdefense":"SnuffyRationalPerfectDefenseSFX","snuffy:rationalinterception":"Rationalintercept SK",
 "snuffy:worldclasscore":null,"kaiser:kaiserimpact":"KaiserImpact"
};
const awaken={snuffy:"SnuffyAwkSFX",nagi:"NELNagiAwkNew",chigiri:"NELChigiriAwk",reapersae:"ReaperSaeAwk",loki:"Loki Awk Sfx"};
function abilitySound(e){
 const key=norm(e.style)+":"+norm(e.name);
 if(key==="snuffy:worldclasscore")return e.hasBall===true?"Worldclasscore SK ball":e.hasBall===false?"Worldclasscore SK No ball":null;
 if(Object.hasOwn(aliases,key))return aliases[key];
 // A matching clip name alone is not evidence of a game sound trigger.
 return null;
}
function cutscenes(frames,localId){
 const out=[];let run=null;
 function finish(end){if(run&&end-run.start>=.5&&(run.explicit||run.narrow>=2&&run.narrow/run.count>=.2))out.push({start:run.start,end,confidence:run.explicit?"recorded":"inferred",label:"Cutscene",actor:null});run=null;}
 for(const f of frames){
  if(!Number.isFinite(f.t))continue;
  const explicit=f.localStats?.InCutscene===true||f.cutscene===true||f.players?.some(p=>String(p.id)===String(localId)&&p.states?.InCutscene===true);
  const missing=f.ball?.state==="unknown"&&!f.ball?.cf;
  if(run&&f.t-run.last>.25)finish(run.last);
  if(explicit||(f.cutscene!==false&&missing)){if(!run)run={start:f.t,last:f.t,narrow:0,count:0,explicit:false};run.last=f.t;run.count++;if(Number.isFinite(f.camera?.fov)&&f.camera.fov<45)run.narrow++;run.explicit ||= !!explicit;}
  else if(run)finish(f.t);
 }
 if(run)finish(run.last);
 return out;
}
function recordedTimeline(frames){
 const starts=new Map(),rows=[],last=frames.at(-1)?.t??0;
 for(const f of frames)for(const e of Array.isArray(f.soundEvents)?f.soundEvents.slice(0,512):[]){
  if(!e||!Number.isFinite(e.t)||e.t<0||e.t>f.t+.1||f.t-e.t>5||!Number.isSafeInteger(e.key)||e.key<=0)continue;
  if(e.kind==="stop"){const cue=starts.get(e.key);if(cue&&e.t>=cue.t){cue.end=e.t;starts.delete(e.key);}continue;}
  if(e.kind!=="start"||typeof e.id!=="string"||!/^\d{1,20}$/.test(e.id)||starts.has(e.key)||rows.length>=100000)continue;
  const num=(v,fallback,min,max)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
  const pos=Array.isArray(e.pos)&&e.pos.length===3&&e.pos.every(v=>Number.isFinite(v)&&Math.abs(v)<1e7)?e.pos:null;
  const cue={t:e.t,type:"recorded_sfx",soundId:e.id,key:e.key,confidence:"recorded",pos,volume:num(e.volume,.5,0,10),speed:num(e.speed,1,.05,8),offset:num(e.offset,0,0,3600),looped:e.looped===true,minDistance:num(e.minDistance,10,0,10000),maxDistance:num(e.maxDistance,100,0,10000),rolloff:typeof e.rolloff==="string"?e.rolloff:"Linear",end:last};
  rows.push(cue);starts.set(e.key,cue);
 }
 return rows.sort((a,b)=>a.t-b.t);
}
function reconstruct(frames,goals,events,{styleAt=()=>"",localId=null,groundY=11.17,soundSchema=0}={}){
 if(soundSchema===1||frames.some(f=>Array.isArray(f.soundEvents)))return {cuts:cutscenes(frames,localId),rows:recordedTimeline(frames),observations:[],footsteps:[],recorded:true};
 const cuts=cutscenes(frames,localId), cues=[], footsteps=[], observations=[], state=new Map(), lastCd=new Map(), lastSlide=new Map(), lastFlow=new Map();
 const base=globalThis.BLRReplayMedia.buildCueTimeline(goals,events).filter(e=>["goal","steal","ankle_break"].includes(e.type));
// A goal reset teleports actors/ball. Wait for the clock to resume before reconstructing movement.
const resets=[];let gi=0,reset=null,orderedGoals=(goals||[]).filter(g=>g.kind==="goal"&&Number.isFinite(g.t)).sort((a,b)=>a.t-b.t);
for(const f of frames){
 if(!Number.isFinite(f.t))continue;
 while(gi<orderedGoals.length&&orderedGoals[gi].t<=f.t){if(reset)resets.push([reset.start,f.t]);reset={start:orderedGoals[gi++].t,clock:f.scoreboard?.timer};}
 if(reset){const clock=f.scoreboard?.timer;if(f.t-reset.start>=.5&&typeof clock==="string"&&typeof reset.clock==="string"&&clock!==reset.clock){resets.push([reset.start,f.t]);reset=null;}
 else if(f.t-reset.start>=15){resets.push([reset.start,f.t]);reset=null;}}
}
if(reset)resets.push([reset.start,frames.at(-1)?.t??reset.start]);
const inReset=t=>resets.some(([a,b])=>t>=a-.08&&t<b);
const quiet=t=>inReset(t)||cuts.some(c=>t>=c.start-.05&&t<c.end);
const nearCounter=(type,t,actor,window=.35)=>base.some(e=>e.type===type&&Math.abs(e.t-t)<=window&&(actor==null||String(e.actor)===String(actor)));
 const valid=f=>f&&Number.isFinite(f.t);
 for(const f of frames){
  if(!valid(f))continue;
  for(const p of f.players||[]){
   if(p.kind==="npc")continue;
   const id=String(p.id),session=String(p.replaySessionId??id),old=state.get(id),same=old?.session===session&&f.t>old.t&&f.t-old.t<.25;
   const pos=Array.isArray(p.cf)&&p.cf.slice(0,3).every(Number.isFinite)?p.cf.slice(0,3):null;let stepDistance=0;
   if(same&&pos&&old.pos&&!p.sliding&&!old.sliding&&!quiet(f.t)&&!quiet(old.t)&&Math.abs(pos[1]-groundY)<1.6&&Math.abs(old.pos[1]-groundY)<1.6){
    const d=Math.hypot(pos[0]-old.pos[0],pos[2]-old.pos[2]),speed=d/(f.t-old.t);
    if(speed>=3&&speed<=45&&Math.abs(pos[1]-old.pos[1])<.8){stepDistance=(old.stepDistance||0)+d;const stride= Math.max(4.5,Math.min(10, speed*.26));if(stepDistance>=stride){footsteps.push({t:f.t,type:"footstep",actor:id,pos,confidence:"inferred"});stepDistance%=stride;}}
   }
   if(same&&!quiet(f.t)&&p.sliding===true&&old.sliding===false&&f.t-(lastSlide.get(id)??-Infinity)>.5){cues.push({t:f.t,type:"tackle",actor:id,confidence:"observed",pos});lastSlide.set(id,f.t);}
   if(same&&!quiet(f.t)&&p.inFlow===true&&old.inFlow===false&&f.t-(lastFlow.get(id)??-Infinity)>2){cues.push({t:f.t,type:"flow",actor:id,confidence:"observed",pos});lastFlow.set(id,f.t);}
   state.set(id,{t:f.t,session,sliding:p.sliding??(same?old.sliding:undefined),inFlow:p.inFlow??(same?old.inFlow:undefined),hasBall:p.hasBall,pos,stepDistance});
  }
  for(const e of f.events||[]){
   if(!Number.isFinite(e?.t)||Math.abs(e.t-f.t)>.15||e.playerId==null)continue;
   const actor=String(e.playerId),style=styleAt(actor,e.t)||"",hasBall=state.get(actor)?.hasBall;
   if(e.type==="awakening_start"&&e.source==="replicated"){observations.push({t:e.t,type:"awakening",actor,style,name:style+" awakening",soundName:awaken[norm(style)]||null});continue;}
   if(e.type!=="ability_slot"||e.source!=="replicated"||!e.cooldownChanged)continue;
   const key=actor+":"+e.slot,prev=lastCd.get(key),raw=e.rawCooldown;
   if(Number.isFinite(raw))lastCd.set(key,raw);
   if(Number.isFinite(e.cdUntil)&&e.cdUntil-e.t<.5)continue;
   if(Number.isFinite(raw)&&!Number.isFinite(e.cdUntil)&&[e.serverAt,e.tickAt].some(Number.isFinite)&&![e.serverAt,e.tickAt].some(clock=>Number.isFinite(clock)&&raw-clock>.5&&raw-clock<600))continue;
   if(Number.isFinite(raw)&&Number.isFinite(prev)&&raw-prev<.5)continue;
   const name=String(e.name??"").trim();
   const row={t:e.t,type:"ability",actor,style,name,hasBall,confidence:"candidate",pos:state.get(actor)?.pos};
   row.soundName=abilitySound(row);observations.push(row);
  }
 }
 // Associate only a unique nearby observed ability or awakening with an inferred window.
 for(const c of cuts){
  const nearby=observations.filter(e=>Math.abs(e.t-c.start)<=.3&&e.soundName);
  const awk=nearby.filter(e=>e.type==="awakening"), selected=awk.length===1?awk[0]:nearby.length===1?nearby[0]:null;
  if(selected){c.actor=selected.actor;c.label=selected.name;c.soundName=selected.soundName;selected.cutscene=true;}
 }
 const cutAt=t=>cuts.find(c=>t>=c.start-.05&&t<c.end);
 // Ability/cutscene observations remain available for display and suppress generic kicks; no style audio on legacy recordings.
 // Ball release with subsequent motion is only a kick-like event, not a confirmed shot.
 const kicks=[];let before=null;
 for(let i=0;i<frames.length;i++){
  const f=frames[i],b=f.ball;
  if(before?.ball?.state==="held"&&b?.state==="free"&&before.ball.owner!=null&&f.t-before.t<.2&&Array.isArray(b.cf)&&!quiet(f.t)&&!quiet(before.t)){
   let j=i+1;while(j<frames.length&&frames[j].t-f.t<.16)j++;
   const n=frames[j],owner=String(before.ball.owner);
   const ownerPos=before.players?.find(p=>String(p.id)===owner)?.cf;
   const distance=Array.isArray(ownerPos)?Math.hypot(...b.cf.slice(0,3).map((v,k)=>v-ownerPos[k])):Infinity;
   const releaseSpeed=n&&Array.isArray(n.ball?.cf)&&n.t>f.t?Math.hypot(...n.ball.cf.slice(0,3).map((v,k)=>v-b.cf[k]))/(n.t-f.t):0;
   if(n&&n.t-f.t<.3&&n.ball?.state==="free"&&distance<=18&&releaseSpeed>=30&&!quiet(n.t)&&!nearCounter("steal",f.t,null,.4)&&!observations.some(e=>e.actor===owner&&f.t-e.t>=-.35&&f.t-e.t<=2.5)&&!kicks.some(e=>f.t-e.t<.35&&e.actor===owner))kicks.push({t:f.t,type:"kick",actor:owner,pos:b.cf.slice(0,3),confidence:"inferred"});
  }
  before=f;
 }
 const rows=[...base.filter(e=>e.type==="goal"||!quiet(e.t)),...cues.filter(e=>!quiet(e.t)),...kicks].sort((a,b)=>a.t-b.t);
 return {cuts,rows,observations,footsteps:footsteps.filter(e=>!quiet(e.t)).sort((a,b)=>a.t-b.t)};
}
// Explicitly reviewed non-match UI sounds. Preserve original recordings and the SFX library.
const excludedReplaySoundIds=new Set(["10066947742","10066968815","3120909354","4590662766"]);
function soundIds(e,sounds,cues){
 if(e.type==="recorded_sfx")return sounds.has(e.soundId)&&!excludedReplaySoundIds.has(e.soundId)?[e.soundId]:[];
 if(e.soundName||e.type==="ability"||e.type==="awakening")return [];
 return (cues[e.type]||[]).filter(id=>!excludedReplaySoundIds.has(id));
}
globalThis.BLRReplaySfx=Object.freeze({reconstruct,recordedTimeline,cutscenes,soundIds,abilitySound});
})();
