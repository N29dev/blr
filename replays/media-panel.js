// Offline replay audio using the existing same-origin recorded BLR SFX pack.
(function(){
"use strict";
const core=globalThis.BLRReplayMedia;
let context=null, enabled=false, audioError="", decodeFailed=new Set(), audioAttempt=0, unlockPending=false, timeline=[], pack=null, observations=[], recordedMode=false,needsResume=true,cueCounts={};
const $=id=>document.getElementById(id);
const soundRoot="/simulator/audio/";
let packLoad=null,packError="",playedCues=0, lastCue="", cutsceneWindows=[], observedMoves=0, cueSoundIndex=new Map(), replayClock=0, replayRate=1, footsteps=[], listener=null;
function setListener(pos,right){listener=Array.isArray(pos)&&Array.isArray(right)?{pos,right}:null;}
function spatial(e){if(!listener||!e.pos||e.cutscene)return {volume:1,pan:0};if(e.type==="recorded_sfx"){const dx=e.pos[0]-listener.pos[0],dy=e.pos[1]-listener.pos[1],dz=e.pos[2]-listener.pos[2],d=Math.hypot(dx,dy,dz),min=e.minDistance,max=Math.max(min+.001,e.maxDistance),linear=Math.max(0,Math.min(1,(max-d)/(max-min))),inverse=d<=min?1:Math.min(1,Math.max(.01,min)/Math.max(.01,d)),volume=d>=max?0:e.rolloff==="Inverse"?inverse:e.rolloff==="InverseTapered"?inverse*linear:e.rolloff==="LinearSquare"?linear*linear:linear;return {volume,pan:Math.max(-.95,Math.min(.95,(dx*listener.right[0]+dz*listener.right[2])/Math.max(1,d)))}}const dx=e.pos[0]-listener.pos[0],dz=e.pos[2]-listener.pos[2],d=Math.hypot(dx,dz),foot=e.type==="footstep",range=foot?85:180;return {volume:Math.max(0,1-d/range)*(foot?.8:1),pan:Math.max(-.9,Math.min(.9,(dx*listener.right[0]+dz*listener.right[2])/Math.max(35,d)))};}
function stepsBetween(from,to){if(to<=from||to-from>2)return [];let l=0,h=footsteps.length;while(l<h){const m=(l+h)>>1;if(footsteps[m].t<=from)l=m+1;else h=m;}const out=[];for(let i=l;i<footsteps.length&&footsteps[i].t<=to;i++){const e=footsteps[i],gain=spatial(e).volume;if(gain>.08)out.push({e,gain});}return out.sort((a,b)=>b.gain-a.gain).slice(0,2).map(r=>r.e);}
function refreshCueCounts(){cueCounts={};for(const e of timeline)if(eventIds(e).length)cueCounts[e.type]=(cueCounts[e.type]||0)+1;}
function cueStatus(){const el=$("replayCueStatus"),notice=$("replayAudioNotice"),toggle=$("replayCueSound");if(notice){const wanted=!!toggle?.checked;let msg="";if(wanted){if(audioError)msg=audioError;else if(unlockPending)msg="Enabling audio…";else if(context?.state!=="running")msg="Audio paused — tap Play or SFX to resume.";else if(packError)msg=packError;else if(!localSounds.size)msg="Loading sounds…";else if(decodeFailed.size)msg="Some sounds could not be decoded ("+decodeFailed.size+"). Your browser may not support Opus.";else msg="SFX on · sounds play at recorded or reconstructed events.";}if(notice.textContent!==msg)notice.textContent=msg;notice.hidden=!msg;}if(!el)return;const counts=cueCounts;const summary=Object.entries(counts).map(([k,v])=>k.replaceAll("_"," ")+": "+v).join(" · ");el.textContent=(enabled?"Audio enabled":"Audio off")+" · "+(localSounds.size?localSounds.size+" recorded SFX available":packError||"Loading recorded SFX")+" · "+(recordedMode?"Recorded sound IDs":"Basic mechanics · reconstructed")+" · "+Object.values(counts).reduce((a,b)=>a+b,0)+" mapped event cues"+(recordedMode?" · "+(timeline.length-(counts.recorded_sfx||0))+" excluded or missing cues":" + "+footsteps.length+" inferred footsteps")+(summary?" ("+summary+")":"; no supported events in this replay")+(lastCue?" · Last cue: "+lastCue+" ("+playedCues+" played)":"")+" · "+cutsceneWindows.length+" cutscene windows · "+observedMoves+" named ability/awakening observations. Unmapped events remain silent. Offline only.";}
async function enableAudio(){const toggle=$("replayCueSound"),attempt=++audioAttempt;audioError="";unlockPending=true;cueStatus();try{await audioContext();if(attempt!==audioAttempt)return;enabled=toggle.checked&&context.state==="running";if(!enabled&&toggle.checked)audioError="Audio blocked — tap Play or turn SFX off and on again.";void loadRecordedPack();void warmTimeline();}catch(e){if(attempt!==audioAttempt)return;enabled=false;audioError="Audio unavailable: "+e.message+". Tap Play to retry.";}finally{if(attempt===audioAttempt){unlockPending=false;cueStatus();}}}

let localSounds=new Map(), localCues={}, localFiles=new Map(), decoded=new Map(), active=new Set(), preview=null, previewGeneration=0, loadGeneration=0, playbackGeneration=0;
function stopLocal(){
 needsResume=true;previewGeneration++;playbackGeneration++;if(preview)try{preview.stop();}catch{}preview=null;
 for(const s of active){try{s.stop();}catch{}}
 active.clear();
}
async function audioContext(){
 // iOS treats Web Audio as ambient by default, which can be muted by Silent mode.
 try{if(navigator.audioSession)navigator.audioSession.type="playback";}catch{}
 const C=window.AudioContext||window.webkitAudioContext;
 if(!C)throw Error("Web Audio unsupported");
 if(!context){context=new C();context.addEventListener("statechange",()=>{if($("replayCueSound")?.checked){enabled=context.state==="running";if(enabled){audioError="";needsResume=true;}else stopLocal();cueStatus();}});}
 // Run both resume and a silent buffer start synchronously in the trusted click.
 const resume=context.state==="running"?Promise.resolve():context.resume();
 try{const silent=context.createBufferSource();silent.buffer=context.createBuffer(1,1,context.sampleRate);silent.connect(context.destination);silent.onended=()=>silent.disconnect();silent.start(0);}catch{}
 let timeout;try{await Promise.race([resume,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error("browser did not unlock audio")),2500);})]);}finally{clearTimeout(timeout);}return context;
}
async function decode(id){
 if(decoded.has(id))return decoded.get(id);
 const f=localFiles.get(id),meta=localSounds.get(id);if(!f&&!meta)throw Error("Audio file not found");
 const cache=decoded;const p=(f?f.arrayBuffer():fetch(soundRoot+meta.file,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("Missing recorded audio");return r.arrayBuffer();})).then(data=>context.decodeAudioData(data));
 cache.set(id,p);try{const buffer=await p;decodeFailed.delete(id);return buffer;}catch(e){if(cache.get(id)===p)cache.delete(id);decodeFailed.add(id);cueStatus();throw e;}
}
function playBuffer(buffer,isPreview=false,offset=0,rate=1,maxDuration=null,volume=.8,pan=0,looped=false){
 if(!context||context.state!=="running")return;
 const s=context.createBufferSource(),gain=context.createGain();
 s.buffer=buffer;s.loop=looped;s.playbackRate.value=rate;gain.gain.value=volume;s.connect(gain);const panner=typeof context.createStereoPanner==="function"?context.createStereoPanner():null;if(panner){panner.pan.value=pan;gain.connect(panner);panner.connect(context.destination);}else gain.connect(context.destination);
 active.add(s);s.onended=()=>{active.delete(s);if(preview===s)preview=null;s.disconnect();gain.disconnect();panner?.disconnect();};
 if(isPreview){if(preview)try{preview.stop();}catch{}preview=s;}
 if(looped&&buffer.duration>0)offset%=buffer.duration;if(offset>=buffer.duration){active.delete(s);s.disconnect();gain.disconnect();panner?.disconnect();if(preview===s)preview=null;return;}if(maxDuration!=null&&maxDuration>0)s.start(0,offset,looped?maxDuration:Math.min(buffer.duration-offset,maxDuration));else s.start(0,offset);
}
function eventIds(e){return globalThis.BLRReplaySfx.soundIds(e,localSounds,localCues);}
function loadRecordedPack(){
 if(packLoad)return packLoad;
 packLoad=fetch(soundRoot+"manifest.json",{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("Recorded SFX pack unavailable");return r.json();}).then(p=>{
  if(p.schema!==1||!Array.isArray(p.sounds)||p.sounds.length>2000)throw Error("Unsupported SFX manifest");
  const sounds=new Map(),cues={};
  for(const s of p.sounds)if(typeof s?.id==="string"&&/^\d{1,20}$/.test(s.id)&&s.file===s.id+".opus"&&typeof s.name==="string")sounds.set(s.id,s);
  if(!sounds.size)throw Error("No recorded SFX");
  const named=re=>[...sounds.values()].filter(s=>re.test(s.name)).map(s=>s.id);
  // Generic gameplay cues remain reconstructions, not confirmed runtime sound events.
  Object.assign(cues,{goal:named(/^GoalWhistle$/i),steal:named(/^Steal$/i),ankle_break:named(/^AnkleBreaker$/i),kick:named(/^Kick[1-5]$/i),tackle:named(/^Slide[1-3]$/i),flow:named(/^FlowActivate$/i),footstep:named(/^Grass[1-6]$/i)});
  loadGeneration++;needsResume=true;localSounds=sounds;localCues=cues;packError="";decoded=new Map();refreshCueCounts();cueStatus();void warmTimeline();
 }).catch(e=>{packError=e.message;packLoad=null;cueStatus();});
 return packLoad;
}
async function warmTimeline(){
 if(!context||!localSounds.size)return;const gen=loadGeneration;
 const ids=[...new Set([...timeline.flatMap(eventIds),...Object.values(localCues).flat()])].slice(0,160);
 for(let i=0;i<ids.length&&gen===loadGeneration;i+=5)await Promise.allSettled(ids.slice(i,i+5).map(decode));
}
function playLocalCue(e){
 const ids=eventIds(e);if(!ids.length)return false;
 const id=ids[Math.floor(Math.random()*ids.length)];
 const generation=loadGeneration, playback=playbackGeneration;
 decode(id).then(b=>{
  if(!enabled||generation!==loadGeneration||playback!==playbackGeneration)return;
  const late=Math.max(0,replayClock-e.t);
  if(e.type==="recorded_sfx"){const meta=localSounds.get(id),originalSpeed=Math.max(.05,Number(meta?.originalSpeed)||1),speed=e.speed/originalSpeed,offset=e.offset/originalSpeed+late*speed,remaining=(e.end-replayClock)*speed,space=spatial(e);if(remaining<=0||(!e.looped&&offset>=b.duration)||space.volume<=.001)return;const gain=Math.min(1.5,.35*e.volume/Math.max(.05,Number(meta?.originalVolume)||.5))*space.volume;playBuffer(b,false,offset,replayRate*speed,remaining,gain,space.pan,e.looped);return;}
  if(late>.35&&!e.cutscene)return;
  const cut=e.cutscene?cutsceneWindows.find(c=>e.t>=c.start-.1&&e.t<c.end):null;
  if(cut&&replayClock>=cut.end)return;
  const space=spatial(e);if(space.volume<=.02)return;
  // Captured footstep/slide files are much quieter than kicks. Moderate gain correction only for legacy playback.
  const meta=localSounds.get(id),target=e.type==="footstep"?-30:e.type==="tackle"?-22:-12,peak=Number(meta?.peakDbfs),boost=Number.isFinite(peak)?Math.min(8,Math.max(.5,10**((target-peak)/20))):1;
  playBuffer(b,false,late,replayRate,cut?cut.end-e.t-late:null,.8*space.volume*boost,space.pan);
 }).catch(()=>{});
 return true;
}
function setTimeline(goals,events,frames=[],options={}){stopLocal();const result=globalThis.BLRReplaySfx.reconstruct(frames,goals,events,options);timeline=result.rows;recordedMode=!!result.recorded;footsteps=result.footsteps||[];cutsceneWindows=result.cuts;observedMoves=result.observations.length;playedCues=0;lastCue="";refreshCueCounts();cueStatus();void warmTimeline();}
function advance(from,to,offline,rate=1){if(!enabled||!offline||context?.state!=="running")return;const nextRate=Math.max(.25,Math.min(4,Number(rate)||1));if(nextRate!==replayRate)stopLocal();replayClock=to;replayRate=nextRate;let rows;if(recordedMode){if(to<from||to-from>2){stopLocal();return;}let l=0,h=timeline.length;while(l<h){const m=(l+h)>>1;if(timeline[m].t<=from)l=m+1;else h=m;}rows=[];if(needsResume){for(let i=0;i<l;i++){const e=timeline[i],meta=localSounds.get(e.soundId),duration=Number(meta?.duration),originalSpeed=Math.max(.05,Number(meta?.originalSpeed)||1),natural=e.t+Math.max(0,(duration*originalSpeed-e.offset)/e.speed);if(e.end>to&&(e.looped||natural>to))rows.push(e);}needsResume=false;}for(let i=l;i<timeline.length&&timeline[i].t<=to;i++)rows.push(timeline[i]);rows=rows.slice(-128);}else rows=core.cuesBetween(timeline,from,to);for(const e of rows){if(!playLocalCue(e))continue;playedCues++;lastCue=localSounds.get(e.soundId)?.name||e.name||e.type.replaceAll("_"," ");}if(localSounds.size&&listener)for(const e of stepsBetween(from,to))playLocalCue(e);if(rows.length)cueStatus();}
function text(tag,value){const e=document.createElement(tag);e.textContent=String(value??"");return e;}
function renderAbilities(){
 const list=$("mediaAbilityResults");list.replaceChildren();if(!pack)return;
 const q=$("mediaAbilityQuery").value.trim().toLowerCase();if(!q){list.append(text("p","Search a style or ability name."));return;}
 const styleIds=new Set([...pack.styles.values()].filter(s=>s.name.toLowerCase().includes(q)).flatMap(s=>Object.values(s.kit_ability_ids||{}).flat()));
 const matches=[...pack.abilities.values()].filter(a=>a.name.toLowerCase().includes(q)||a.id.toLowerCase().includes(q)||styleIds.has(a.id));
 for(const a of matches.slice(0,40)){const d=document.createElement("details");d.append(text("summary",a.name+" · "+a.id),text("p",a.description),text("p","Activation: "+(a.activation||"Unknown")),text("p","Client cooldown candidates: "+(Array.isArray(a.cooldowns)&&a.cooldowns.length?a.cooldowns.join(" / ")+" s":"Unknown")));const ol=document.createElement("ol");for(const s of (Array.isArray(a.stages)?a.stages:[]).slice(0,60))ol.append(text("li",s.action));d.append(ol);const media=(Array.isArray(a.media)?a.media:[]).slice(0,40).map(id=>{const m=Object.hasOwn(pack.media,id)?pack.media[id]:null;return id+(m?.names?.length?" ("+m.names.join(", ")+")":"");});d.append(text("p","Indexed media: "+(media.join(" · ")||"None resolved")),text("small","Static client reference; not runtime-verified. Existing tested wiki values are unchanged."));list.append(d);}
 if(!matches.length)list.append(text("p","No matching abilities."));else if(matches.length>40)list.append(text("p","Showing 40 of "+matches.length+". Refine your search."));
}
function renderObservations(){
 const list=$("mediaSignalResults");list.replaceChildren();if(!pack)return;
 for(const o of observations.slice(0,200)){const hits=core.matchObservation(pack,o),label=o.t.toFixed(3)+" s · "+(o.actor==null?"unknown actor":"Actor "+o.actor);const row=text("p",label+" — "+(hits.length?hits.slice(0,12).map(h=>h.id+" ["+h.confidence+" reference]").join(" · "):"No indexed candidate"));list.append(row);}
 if(observations.length>200)list.append(text("p","First 200 observations shown."));
}
async function readFile(input,limit){const f=input.files?.[0];if(!f)return null;if(f.size>limit)throw Error("File exceeds local size limit");return JSON.parse(await f.text());}
async function testAudio(){
 const btn=$("replayAudioTest"),result=$("replayAudioTestResult"),toggle=$("replayCueSound");
 if(!btn||!result||btn.disabled)return;
 btn.disabled=true;result.hidden=false;result.textContent="Testing audio…";
 try{
  toggle.checked=true;
  // Create/resume the context directly inside the button gesture.
  await enableAudio();
  if(!enabled||context?.state!=="running")throw Error(audioError||"Audio context is "+(context?.state||"unavailable"));
  const osc=context.createOscillator(),gain=context.createGain(),now=context.currentTime;
  osc.type="sine";osc.frequency.value=660;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.15,now+.025);gain.gain.linearRampToValueAtTime(0,now+.23);
  osc.connect(gain);gain.connect(context.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(now);osc.stop(now+.25);
  result.textContent="Test tone sent · context running. Checking a real SFX file…";
  await loadRecordedPack();
  const id=localCues.kick?.[0]||localCues.goal?.[0]||localSounds.keys().next().value;
  if(!id)throw Error(packError||"No sound asset available");
  const b=await decode(id);
  if(!toggle.checked){result.textContent="Audio test cancelled.";return;}
  await new Promise(resolve=>setTimeout(resolve,350));
  if(!toggle.checked||context.state!=="running"){result.textContent="Audio test interrupted.";return;}
  playBuffer(b,true,0,1,null,.7,0);
  result.textContent="Test sent: tone + "+(localSounds.get(id)?.name||"game SFX")+". Context: "+context.state+" · decoded "+b.duration.toFixed(2)+"s. If both are silent, check media volume, silent mode and Bluetooth output.";
 }catch(e){result.textContent="Test failed: "+e.message+" · context: "+(context?.state||"not created")+". If you heard the tone only, the game audio file could not be decoded.";}
 finally{btn.disabled=false;}
}
function init(){
 void loadRecordedPack();
 const toggle=$("replayCueSound");
 toggle.addEventListener("click",()=>{enabled=false;if(!toggle.checked){audioAttempt++;unlockPending=false;audioError="";stopLocal();cueStatus();return;}void enableAudio();});
 $("play")?.addEventListener("click",()=>{if(toggle.checked&&(!enabled||context?.state!=="running"))void enableAudio();});
 $("replayAudioTest")?.addEventListener("click",testAudio);cueStatus();
 $("mediaPackFile").addEventListener("change",async e=>{try{const raw=await readFile(e.target,8*1024*1024);if(!raw)return;pack=core.validatePack(raw);$("mediaPackStatus").textContent="Snapshot "+pack.snapshotVersion+" · "+pack.styles.size+" styles · "+pack.abilities.size+" ability records. Local reference only.";renderAbilities();renderObservations();}catch(error){$("mediaPackStatus").textContent=error.message;}finally{e.target.value="";}});
 $("mediaAbilityQuery").addEventListener("input",renderAbilities);
 $("mediaSignalFile").addEventListener("change",async e=>{try{const raw=await readFile(e.target,2*1024*1024);if(!raw)return;if(!Array.isArray(raw)||raw.length>20000)throw Error("Expected an array of at most 20,000 observations");observations=raw.filter(o=>Number.isFinite(o?.t)&&o.t>=0&&(typeof o.signalId==="string"||Array.isArray(o.signals))).sort((a,b)=>a.t-b.t);$("mediaSignalStatus").textContent=observations.length+" valid observations; "+(pack?"candidate matches only.":"load a technical pack to match.");renderObservations();}catch(error){$("mediaSignalStatus").textContent=error.message;}finally{e.target.value="";}});
}
function cutsceneAt(time){return cutsceneWindows.find(c=>time>=c.start&&time<c.end)||null;}
globalThis.ReplayMediaPanel={init,setTimeline,advance,cutsceneAt,setListener,stop:stopLocal};
})();
