// Optional local-only research pack and original synthesized event cues.
(function(){
"use strict";
const core=globalThis.BLRReplayMedia;
let context=null, enabled=false, timeline=[], pack=null, observations=[];
const $=id=>document.getElementById(id);
let playedCues=0, lastCue="";
function cueStatus(){const el=$("replayCueStatus");if(!el)return;const counts={};for(const e of timeline)counts[e.type]=(counts[e.type]||0)+1;const summary=Object.entries(counts).map(([k,v])=>k.replaceAll("_"," ")+": "+v).join(" · ");el.textContent=(enabled?"Audio enabled":"Audio off")+" · "+(localSounds.size?"Local SFX pack":"Substitute tones")+" · "+timeline.length+" recorded cues"+(summary?" ("+summary+")":"; no supported events in this replay")+(lastCue?" · Last cue: "+lastCue+" ("+playedCues+" played)":"")+". Offline only.";}
async function enableAudio(){const toggle=$("replayCueSound");try{await audioContext();enabled=toggle.checked&&context.state==="running";if(!enabled&&toggle.checked)throw Error("Audio context is not running; click Enable replay audio.");cueStatus();}catch(e){enabled=false;toggle.checked=false;$("replayCueStatus").textContent=e.message;}}

let localSounds=new Map(), localCues={}, localFiles=new Map(), decoded=new Map(), active=new Set(), preview=null, previewGeneration=0, loadGeneration=0, playbackGeneration=0;
function stopLocal(){
 previewGeneration++;playbackGeneration++;if(preview)try{preview.stop();}catch{}preview=null;
 for(const s of active){try{s.stop();}catch{}}
 active.clear();
}
async function audioContext(){
 const C=window.AudioContext||window.webkitAudioContext;
 if(!C)throw Error("Web Audio unsupported");
 context ||= new C();await context.resume();return context;
}
async function decode(id){
 if(decoded.has(id))return decoded.get(id);
 const f=localFiles.get(id);if(!f)throw Error("Audio file not found");
 const cache=decoded;const p=f.arrayBuffer().then(data=>context.decodeAudioData(data));
 cache.set(id,p);try{return await p;}catch(e){if(cache.get(id)===p)cache.delete(id);throw e;}
}
function playBuffer(buffer,isPreview=false){
 if(!context||context.state!=="running")return;
 const s=context.createBufferSource(),gain=context.createGain();
 s.buffer=buffer;gain.gain.value=.8;s.connect(gain);gain.connect(context.destination);
 active.add(s);s.onended=()=>{active.delete(s);if(preview===s)preview=null;s.disconnect();gain.disconnect();};
 if(isPreview){if(preview)try{preview.stop();}catch{}preview=s;}
 s.start();
}
function playLocalCue(e){
 const ids=localCues[e.type]||[];
 if(!ids.length)return false;
 const id=ids[0],p=decoded.get(id);if(!p)return false;
 const generation=loadGeneration, playback=playbackGeneration;
 p.then(b=>{if(enabled&&generation===loadGeneration&&playback===playbackGeneration)playBuffer(b);}).catch(()=>{if(enabled&&generation===loadGeneration&&playback===playbackGeneration)tone(e);});
 return true;
}
function initLocalAudio(){
 const host=document.createElement("fieldset");host.style.cssText="margin:12px 0;padding:12px;border:1px solid currentColor;border-radius:8px;min-width:0";
 host.append(text("legend","Local SFX pack"),text("p","Extract your authorized audio pack and select its folder. Files stay on this device. Recorded-event cues use candidate sound mappings; other sounds are available for manual preview."));
 const picker=document.createElement("input");picker.type="file";picker.multiple=true;picker.setAttribute("webkitdirectory","");picker.setAttribute("aria-label","Select local audio pack folder");
 const status=text("p","No pack loaded. Original substitute cues remain available.");
 const search=document.createElement("input");search.type="search";search.placeholder="Search sound or ability";search.setAttribute("aria-label","Search local sounds");
 const select=document.createElement("select");select.setAttribute("aria-label","Matching sounds");select.style.maxWidth="100%";
 const play=text("button","Preview"),stop=text("button","Stop preview"),clear=text("button","Unload pack");
 for(const b of [play,stop,clear])b.type="button";
 function refresh(){
  select.replaceChildren();const q=search.value.trim().toLowerCase();
  const matches=[...localSounds.values()].filter(s=>(s.name+" "+s.path+" "+s.id).toLowerCase().includes(q));
  for(const s of matches.slice(0,100)){const o=text("option",s.name+" · "+s.id);o.value=s.id;select.append(o);}
  play.disabled=!matches.length;select.disabled=!matches.length;
 }
 function unload(){loadGeneration++;stopLocal();localSounds=new Map();localCues={};localFiles=new Map();decoded=new Map();refresh();status.textContent="No pack loaded. Original substitute cues remain available.";cueStatus();}
 picker.addEventListener("change",async()=>{
  unload();const generation=loadGeneration;
  try{
   const files=[...picker.files];if(files.length>2000)throw Error("Too many files");
   const manifest=files.find(f=>f.name==="manifest.json");if(!manifest||manifest.size>2*1024*1024)throw Error("Select the extracted pack folder containing manifest.json");
   const p=JSON.parse(await manifest.text());if(p.schema!==1||!Array.isArray(p.sounds)||p.sounds.length>2000||!p.eventCandidates)throw Error("Unsupported audio pack");
   const names=new Map(files.filter(f=>f.size>0&&f.size<=20*1024*1024).map(f=>[f.name,f]));
   const sounds=new Map(),assets=new Map(),cues={};
   for(const s of p.sounds){if(typeof s?.id!=="string"||!/^\d{1,20}$/.test(s.id)||typeof s.name!=="string"||typeof s.path!=="string"||s.file!==s.id+".opus"||!names.has(s.file))continue;sounds.set(s.id,s);assets.set(s.id,names.get(s.file));}
   if(!sounds.size)throw Error("No matching local Opus files");
   for(const key of ["goal","steal","ankle_break","save"]){const ids=p.eventCandidates[key];if(Array.isArray(ids))cues[key]=ids.filter(id=>assets.has(id)).slice(0,4);}
   if(generation!==loadGeneration)return;
   localSounds=sounds;localFiles=assets;localCues=cues;refresh();
   status.textContent=sounds.size+" local sounds · "+Object.values(cues).filter(a=>a.length).length+" mapped event types. No uploads.";
   await audioContext();if(generation!==loadGeneration)return;
   await Promise.allSettled(Object.values(cues).flat().map(decode));
   if(generation===loadGeneration){const ready=Object.keys(cues).filter(k=>cues[k].some(id=>decoded.has(id)));status.textContent=sounds.size+" local sounds ready · "+ready.length+" mapped event types decoded. Other events use substitute tones.";const toggle=$("replayCueSound");toggle.checked=true;await enableAudio();}
  }catch(e){if(generation===loadGeneration)status.textContent=e.message;}
  finally{picker.value="";}
 });
 search.addEventListener("input",refresh);
 play.addEventListener("click",async()=>{const id=select.value,generation=++previewGeneration;try{await audioContext();const b=await decode(id);if(generation===previewGeneration)playBuffer(b,true);if(!Object.values(localCues).flat().includes(id))decoded.delete(id);}catch(e){status.textContent=e.message;}});
 stop.addEventListener("click",()=>{previewGeneration++;if(preview)try{preview.stop();}catch{}preview=null;});
 clear.addEventListener("click",unload);
 host.append(picker,status,search,select,play,stop,clear);refresh();
 const target=$("replayCueSound");(target.closest("label")||target).after(host);
}

function tone(e){
 if(!context||context.state!=="running")return;
 const specs={goal:[660,880],ankle_break:[180,110],save:[520,700],steal:[310]};
 const notes=specs[e.type]||[];
 notes.forEach((hz,i)=>{const start=context.currentTime+i*.08,osc=context.createOscillator(),gain=context.createGain();osc.type="sine";osc.frequency.value=hz;gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.065,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+.075);osc.connect(gain);gain.connect(context.destination);osc.start(start);osc.stop(start+.08);osc.onended=()=>{osc.disconnect();gain.disconnect();};});
}
function setTimeline(goals,events){stopLocal();timeline=core.buildCueTimeline(goals,events);playedCues=0;lastCue="";cueStatus();}
function advance(from,to,offline){if(!enabled||!offline||context?.state!=="running")return;const rows=core.cuesBetween(timeline,from,to);for(const e of rows){if(!playLocalCue(e))tone(e);playedCues++;lastCue=e.type.replaceAll("_"," ");}if(rows.length)cueStatus();}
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
function init(){
 initLocalAudio();
 const toggle=$("replayCueSound");
 const label=toggle.closest("label");if(label){for(const node of label.childNodes)if(node.nodeType===3)node.textContent=" Enable replay audio";}
 toggle.addEventListener("change",async()=>{enabled=false;if(!toggle.checked){stopLocal();cueStatus();return;}await enableAudio();});
 $("play")?.addEventListener("click",()=>{if(toggle.checked&&context?.state!=="running")void enableAudio();});cueStatus();
 $("mediaPackFile").addEventListener("change",async e=>{try{const raw=await readFile(e.target,8*1024*1024);if(!raw)return;pack=core.validatePack(raw);$("mediaPackStatus").textContent="Snapshot "+pack.snapshotVersion+" · "+pack.styles.size+" styles · "+pack.abilities.size+" ability records. Local reference only.";renderAbilities();renderObservations();}catch(error){$("mediaPackStatus").textContent=error.message;}finally{e.target.value="";}});
 $("mediaAbilityQuery").addEventListener("input",renderAbilities);
 $("mediaSignalFile").addEventListener("change",async e=>{try{const raw=await readFile(e.target,2*1024*1024);if(!raw)return;if(!Array.isArray(raw)||raw.length>20000)throw Error("Expected an array of at most 20,000 observations");observations=raw.filter(o=>Number.isFinite(o?.t)&&o.t>=0&&(typeof o.signalId==="string"||Array.isArray(o.signals))).sort((a,b)=>a.t-b.t);$("mediaSignalStatus").textContent=observations.length+" valid observations; "+(pack?"candidate matches only.":"load a technical pack to match.");renderObservations();}catch(error){$("mediaSignalStatus").textContent=error.message;}finally{e.target.value="";}});
}
globalThis.ReplayMediaPanel={init,setTimeline,advance};
})();
