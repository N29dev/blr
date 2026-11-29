/* Local replay SFX reconstruction. Observations are candidates, not original audio events. */
(function(){
"use strict";
const norm=s=>String(s??"").toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases={
 "chigiri:highspeedspeedster":"High-speed speedster","chigiri:parkourshot":"Parkour shot","chigiri:dash":null,"chigiri:pantherillusion":"Panther illusion","chigiri:nobreakdribble":"No-break dribble new",
 "chigiri:44panthersnipe":"44PantherShot","chigiri:machcutin":"MACH CUT IN",
 "nagi:trap":"NELNagiTrapStart","nagi:trapshot":"NELNagiTrapShot","nagi:directheellift":"Direct Heel Lift","nagi:dash":null,"nagi:zeroresetturn":"Zero Reset Turn","nagi:skulltrap":"Skull trap",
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
 const name=norm(e.name);
 return name.length>=7&&!["unknownability","awakening"].includes(name)?e.name:null;
}
function cutscenes(frames,localId){
 const out=[];let run=null;
 function finish(end){if(run&&end-run.start>=.5&&(run.explicit||run.narrow>=2&&run.narrow/run.count>=.2))out.push({start:run.start,end,confidence:run.explicit?"recorded":"inferred",label:"Cutscene",actor:null});run=null;}
 for(const f of frames){
  if(!Number.isFinite(f.t))continue;
  const explicit=f.localStats?.InCutscene===true||f.cutscene===true||f.players?.some(p=>String(p.id)===String(localId)&&p.states?.InCutscene===true);
  const missing=f.ball?.state==="unknown"&&!f.ball?.cf;
  if(run&&f.t-run.last>.25)finish(run.last);
  if(explicit||missing){if(!run)run={start:f.t,last:f.t,narrow:0,count:0,explicit:false};run.last=f.t;run.count++;if(Number.isFinite(f.camera?.fov)&&f.camera.fov<45)run.narrow++;run.explicit ||= !!explicit;}
  else if(run)finish(f.t);
 }
 if(run)finish(run.last);
 return out;
}
function reconstruct(frames,goals,events,{styleAt=()=>"",localId=null,recordedAudio=false}={}){
 const cuts=cutscenes(frames,localId), cues=[], actual=[], observations=[], state=new Map(), lastCd=new Map(), lastSlide=new Map(), lastFlow=new Map();
 const base=globalThis.BLRReplayMedia.buildCueTimeline(goals,events);
 const valid=f=>f&&Number.isFinite(f.t);
 for(const f of frames){
  if(!valid(f))continue;
  for(const a of (Array.isArray(f.audioEvents)?f.audioEvents.slice(0,256):[])){
   if(!Number.isFinite(a?.t)||Math.abs(a.t-f.t)>.25||typeof a.id!=="string"||!/^\d{1,20}$/.test(a.id))continue;
   actual.push({t:a.t,type:"recorded_sound",soundId:a.id,sourceSpeed:Number.isFinite(a.speed)?Math.max(.1,Math.min(4,a.speed)):1,sourceVolume:Number.isFinite(a.volume)?Math.max(0,Math.min(2,a.volume)):0.5,sourceOffset:Number.isFinite(a.offset)?Math.max(0,a.offset):0,confidence:"recorded"});
  }
  for(const p of f.players||[]){
   if(p.kind==="npc")continue;
   const id=String(p.id),session=String(p.replaySessionId??id),old=state.get(id),same=old?.session===session&&f.t-old.t<.25;
   if(same&&p.sliding===true&&old.sliding===false&&f.t-(lastSlide.get(id)??-Infinity)>.5){cues.push({t:f.t,type:"tackle",actor:id,confidence:"observed"});lastSlide.set(id,f.t);}
   if(same&&p.inFlow===true&&old.inFlow===false&&f.t-(lastFlow.get(id)??-Infinity)>2){cues.push({t:f.t,type:"flow",actor:id,confidence:"observed"});lastFlow.set(id,f.t);}
   state.set(id,{t:f.t,session,sliding:p.sliding??(same?old.sliding:undefined),inFlow:p.inFlow??(same?old.inFlow:undefined),hasBall:p.hasBall});
  }
  for(const e of f.events||[]){
   if(!Number.isFinite(e?.t)||Math.abs(e.t-f.t)>.15||e.playerId==null)continue;
   const actor=String(e.playerId),style=styleAt(actor,e.t)||"",hasBall=state.get(actor)?.hasBall;
   if(e.type==="awakening_start"&&e.source==="replicated"){observations.push({t:e.t,type:"awakening",actor,style,name:style+" awakening",soundName:awaken[norm(style)]||null});continue;}
   if(e.type!=="ability_slot"||e.source!=="replicated"||!e.cooldownChanged)continue;
   const key=actor+":"+e.slot,prev=lastCd.get(key),raw=e.rawCooldown;
   if(Number.isFinite(raw))lastCd.set(key,raw);
   if(Number.isFinite(e.cdUntil)&&e.cdUntil-e.t<.5)continue;
   if(Number.isFinite(raw)&&Number.isFinite(prev)&&raw-prev<.5)continue;
   const name=String(e.name??"").trim();
   if(!name||name==="?"||name.startsWith("≈"))continue;
   const row={t:e.t,type:"ability",actor,style,name,hasBall,confidence:"candidate"};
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
 const chosen=observations.filter(e=>e.soundName&&(e.cutscene||!cutAt(e.t)));
 const abilityCues=chosen.map(e=>({...e,t:e.cutscene?cuts.find(c=>c.actor===e.actor&&Math.abs(c.start-e.t)<=.3)?.start??e.t:e.t}));
 // Ball release with subsequent motion is only a kick-like event, not a confirmed shot.
 const kicks=[];let before=null;
 for(let i=0;i<frames.length;i++){
  const f=frames[i],b=f.ball;
  if(before?.ball?.state==="held"&&b?.state==="free"&&before.ball.owner!=null&&f.t-before.t<.2&&Array.isArray(b.cf)&&!cutAt(f.t)){
   let j=i+1;while(j<frames.length&&frames[j].t-f.t<.16)j++;
   const n=frames[j],owner=String(before.ball.owner);
   if(n&&n.t-f.t<.3&&n.ball?.state==="free"&&Array.isArray(n.ball.cf)&&Math.hypot(...n.ball.cf.slice(0,3).map((v,k)=>v-b.cf[k]))>=5&&!observations.some(e=>e.actor===owner&&Math.abs(e.t-f.t)<.8)&&!kicks.some(e=>f.t-e.t<.35&&e.actor===owner))kicks.push({t:f.t,type:"shot",actor:owner,confidence:"inferred"});
  }
  before=f;
 }
 const rows=(recordedAudio&&actual.length?actual:[...base,...cues.filter(e=>!cutAt(e.t)),...abilityCues,...kicks]).sort((a,b)=>a.t-b.t);
 return {cuts,rows,observations};
}
function soundIds(e,sounds,cues){
 if(e.soundId)return sounds.has(e.soundId)?[e.soundId]:[];
 if(e.soundName){
  const n=norm(e.soundName),hits=[...sounds.values()].filter(s=>norm(s.name)===n);
  return hits.length===1?[hits[0].id]:[];
 }
 if(e.type==="ability"||e.type==="awakening")return [];
 return cues[e.type]||[];
}
globalThis.BLRReplaySfx=Object.freeze({reconstruct,cutscenes,soundIds,abilitySound});
})();
