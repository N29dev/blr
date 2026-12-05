/* Local-only replay validation and ZIP import; no network access. */
const REPLAY_MIB=1024*1024,MAX_REPLAY_BYTES=512*REPLAY_MIB,MAX_REPLAY_ENTRY_BYTES=128*REPLAY_MIB,MAX_REPLAY_FRAMES=250000;
const replaySize=n=>(n/REPLAY_MIB).toFixed(1)+' MiB';
function validId(id){return ['string','number'].includes(typeof id)&&String(id).length>0&&String(id).length<=100&&!['__proto__','constructor','prototype'].includes(String(id))}
function validCF(cf,n=3){return Array.isArray(cf)&&cf.length>=n&&cf.slice(0,n).every(x=>Number.isFinite(x)&&Math.abs(x)<=1e7)}
function validateFrame(f){if(!f||!Number.isFinite(f.t)||f.t<0||!Array.isArray(f.players)||f.players.length>64)throw Error('Invalid replay frame.');for(const p of f.players)if(!p||!validId(p.id)||!validCF(p.cf)||typeof p.team!=='string')throw Error('Invalid player data.');if(f.ball?.cf!=null&&!validCF(f.ball.cf))throw Error('Invalid ball coordinates.');if(f.camera?.cf!=null&&!validCF(f.camera.cf,6))throw Error('Invalid camera coordinates.');if(f.camera?.fov!=null&&!Number.isFinite(f.camera.fov))throw Error('Invalid camera FOV.');return f}
const REPLAY_ANIMATION_PRIORITIES=new Set(['Core','Idle','Movement','Action','Action2','Action3','Action4']);
const REPLAY_R6_PARTS=new Set(['HumanoidRootPart','Torso','Head','Left Arm','Right Arm','Left Leg','Right Leg']);
function replayVisualCFrame(value){
 if(!Array.isArray(value)||value.length!==12||!validCF(value,12))throw Error('Invalid animation attachment transform.');
 return value;
}
function replayVisualAnchor(value){
 if(value?.target==='ball')return {target:'ball'};
 if(value?.target==='actor'&&validId(value.actorId)&&REPLAY_R6_PARTS.has(value.part)){
  const anchor={target:'actor',actorId:String(value.actorId),part:value.part};
  if(value.localCFrame!==undefined)anchor.localCFrame=replayVisualCFrame(value.localCFrame);
  return anchor;
 }
 throw Error('Invalid animation attachment target.');
}
function replayBallJoint(value){
 if(!Array.isArray(value?.posePath)||!value.posePath.length||value.posePath.length>48||
  value.posePath.some(part=>typeof part!=='string'||!part.length||part.length>256))throw Error('Invalid ball animation pose path.');
 const binding={posePath:value.posePath};
 for(const axis of ['c0','c1'])if(value[axis]!==undefined)binding[axis]=replayVisualCFrame(value[axis]);
 return binding;
}
function replayBallBinding(value){
 const anchor=replayVisualAnchor(value?.anchor);
 if(value.joints===undefined)return {...replayBallJoint(value),anchor};
 if(!Array.isArray(value.joints)||!value.joints.length||value.joints.length>48)throw Error('Invalid ball animation joint chain.');
 return {anchor,joints:value.joints.map(replayBallJoint)};
}
function replayVfxCues(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>100000)throw Error('Invalid visual cue list.');
 const ids=new Set();
 return value.map(cue=>{
  if(cue?.kind!=='vfx'||typeof cue.id!=='string'||!validId(cue.id)||ids.has(cue.id)||
   typeof cue.effectId!=='string'||!cue.effectId.length||cue.effectId.length>512||
   !Number.isFinite(cue.time)||cue.time<0||!Number.isFinite(cue.duration)||cue.duration<=0||
   !Number.isFinite(cue.time+cue.duration))throw Error('Invalid replay VFX cue.');
  const {id,kind,effectId,time,duration}=cue;ids.add(id);
  const out={id,kind,effectId,time,duration};
  if(cue.anchor!==undefined)out.anchor=replayVisualAnchor(cue.anchor);
  if(cue.offset!==undefined)out.offset=replayVisualCFrame(cue.offset);
  if(cue.seed!==undefined){
   if(!Number.isSafeInteger(cue.seed))throw Error('Invalid VFX seed.');
   out.seed=cue.seed;
  }
  return out;
 }).sort((a,b)=>a.time-b.time);
}
function replayAnimationExtension(value){
 if(value?.version!==1)return null;
 const rawEvents=value.events??[];
 if(!Array.isArray(rawEvents)||rawEvents.length>100000)throw Error('Invalid replay animation event list.');
 const events=rawEvents.map(event=>{
  if(!event||!Number.isFinite(event.t)||event.t<0||!validId(event.trackId))throw Error('Invalid replay animation event time or track ID.');
  const {type,t}=event,trackId=String(event.trackId);
  if(type==='stop'){
   const fadeOut=event.fadeOut??0;
   if(!Number.isFinite(fadeOut)||fadeOut<0||fadeOut>10)throw Error('Invalid replay animation fade-out.');
   return {type,t,trackId,fadeOut};
  }
  if(!['play','update'].includes(type)||!Number.isFinite(event.position)||event.position<0||
   !Number.isFinite(event.speed)||Math.abs(event.speed)>64||!Number.isFinite(event.weight)||event.weight<0||event.weight>1||
   !REPLAY_ANIMATION_PRIORITIES.has(event.priority)||typeof event.loop!=='boolean')throw Error('Invalid replay animation state.');
  const state={type,t,trackId,position:event.position,speed:event.speed,weight:event.weight,priority:event.priority,loop:event.loop};
  if(type==='update')return state;
  const target=event.target??'actor';
  if(typeof event.animationId!=='string'||!/^[1-9]\d{0,15}$/.test(event.animationId)||!['actor','ball','camera'].includes(target)||
   (target==='actor'&&!validId(event.actorId)))throw Error('Invalid replay animation asset ID or target.');
  const play={...state,target,actorId:target==='actor'?String(event.actorId):null,animationId:event.animationId};
  if(event.fadeIn!==undefined){
   if(!Number.isFinite(event.fadeIn)||event.fadeIn<0||event.fadeIn>10)throw Error('Invalid replay animation fade-in.');
   play.fadeIn=event.fadeIn;
  }
  if(target==='ball'&&event.binding!==undefined)play.binding=replayBallBinding(event.binding);
  return play;
 });
 const extension={version:1,events:events.sort((a,b)=>a.t-b.t)},cues=replayVfxCues(value.cues);
 if(cues.length)extension.cues=cues;
 return extension;
}
async function unpackReplayZip(file,{maxTotal=MAX_REPLAY_BYTES,maxEntry=MAX_REPLAY_ENTRY_BYTES,preservePaths=false}={}){
 const tailOffset=Math.max(0,file.size-65557),a=new Uint8Array(await file.slice(tailOffset).arrayBuffer()),v=new DataView(a.buffer),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 if(a.length<22)throw Error('Invalid ZIP.');let e=a.length-22,low=Math.max(0,a.length-65557);while(e>=low&&u32(e)!==0x06054b50)e--;
 if(e<low||u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10))throw Error('Unsupported ZIP directory.');
 const count=u16(e+10),dirSize=u32(e+12),dirStart=u32(e+16);if(count>2000||dirSize>16*REPLAY_MIB||dirStart+dirSize>tailOffset+e)throw Error('Invalid or oversized ZIP directory.');const directory=new Uint8Array(await file.slice(dirStart,dirStart+dirSize).arrayBuffer()),dv=new DataView(directory.buffer),d16=i=>dv.getUint16(i,true),d32=i=>dv.getUint32(i,true);let off=0,total=0,out=[];const names=new Set();
 for(let i=0;i<count;i++){
 if(off+46>directory.length||d32(off)!==0x02014b50)throw Error('Invalid ZIP entry.');
 const flags=d16(off+8),method=d16(off+10),packed=d32(off+20),size=d32(off+24),nl=d16(off+28),xl=d16(off+30),cl=d16(off+32),local=d32(off+42);
 if(off+46+nl+xl+cl>directory.length)throw Error('Truncated ZIP entry.');
 const full=new TextDecoder().decode(directory.subarray(off+46,off+46+nl));off+=46+nl+xl+cl;const name=full.split('/').pop();
 if(!name||!name.toLowerCase().endsWith('.json')||full.includes('__MACOSX/')||name.startsWith('._'))continue;
 const key=preservePaths?full:name;if(names.has(key))throw Error('Duplicate JSON path: '+full);names.add(key);total+=size;
 if(total>maxTotal)throw Error('Replay JSON expands to '+replaySize(total)+'; limit is '+replaySize(maxTotal)+'.');
 if(size>maxEntry)throw Error('JSON entry '+name+' is '+replaySize(size)+'; split individual chunks below '+replaySize(maxEntry)+'.');
 if(flags&1||![0,8].includes(method)||local+30>dirStart)throw Error('Unsupported ZIP entry: '+name);
 const header=new DataView(await file.slice(local,local+30).arrayBuffer());
 if(header.getUint32(0,true)!==0x04034b50||header.getUint16(8,true)!==method)throw Error('Invalid ZIP local header.');
 const start=local+30+header.getUint16(26,true)+header.getUint16(28,true);
 if(start+packed>dirStart||method===0&&packed!==size)throw Error('Truncated or invalid ZIP data.');
 // Decompress one JSON entry at a time; do not hold the entire ZIP or all inflated entries in RAM.
 out.push({name,path:full,size,async text(){
  const decoder=new TextDecoder();
  if(method===0)return file.slice(start,start+packed).text();
  let stream;try{stream=file.slice(start,start+packed).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{throw Error('ZIP decompression unsupported. Extract JSON files first.')}
  const reader=stream.getReader(),parts=[];let n=0;
  try{while(true){const r=await reader.read();if(r.done)break;n+=r.value.length;if(n>size||n>maxEntry){await reader.cancel();throw Error('ZIP exceeds declared size: '+name);}parts.push(decoder.decode(r.value,{stream:true}));}parts.push(decoder.decode());}finally{reader.releaseLock();}
  if(n!==size)throw Error('ZIP entry size mismatch: '+name);return parts.join('');
 }});
 }
 if(!out.length)throw Error('No replay JSON files in ZIP.');return out
}
async function replayFingerprint(chunks,m,large=false){
 if(large){
  // Preserve the legacy fingerprint for small recordings. Large imports hash bounded batches.
  const enc=new TextEncoder(),header=JSON.stringify([m?.id||'',m?.createdAt||'',chunks.length]);
 const animation=m?.animationTracks?.cues?.length?JSON.stringify(m.animationTracks):
  m?.animationTracks?.events?.length?JSON.stringify(m.animationTracks.events):'';
  if(globalThis.crypto?.subtle){const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))),x=>x.toString(16).padStart(2,'0')).join('');const hashes=[await digest(header)];if(animation)hashes.push(await digest(animation));for(let i=0;i<chunks.length;i+=256)hashes.push(await digest(JSON.stringify(chunks.slice(i,i+256))));return 'large-'+await digest(hashes.join(''));}
  let h=2166136261;const update=value=>{for(const b of enc.encode(value))h=Math.imul(h^b,16777619);};update(header);if(animation)update(animation);for(let i=0;i<chunks.length;i+=256)update(JSON.stringify(chunks.slice(i,i+256)));return 'large-local-'+chunks.length+'-'+(h>>>0).toString(16);
 }
 const inputs=[m?.id||'',m?.createdAt||'',chunks];if(m?.animationTracks?.cues?.length)inputs.push(m.animationTracks);else if(m?.animationTracks?.events?.length)inputs.push(m.animationTracks.events);
 const bytes=new TextEncoder().encode(JSON.stringify(inputs));if(globalThis.crypto?.subtle){const h=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')}let h=2166136261;for(const b of bytes)h=Math.imul(h^b,16777619);return 'local-'+bytes.length+'-'+(h>>>0).toString(16)}
/* Each ZIP directory is its own recording. Separate ZIPs never share a namespace.
 * Loose chunks plus metadata form one recording; standalone JSON objects are split later. */
async function replayFileGroups(selected,{maxTotal=MAX_REPLAY_BYTES,maxEntry=MAX_REPLAY_ENTRY_BYTES}={}){
 if(selected.reduce((n,f)=>n+f.size,0)>maxTotal)throw Error('Selected files exceed '+replaySize(maxTotal)+'.');
 const groups=[];let total=0;
 const groupEntries=(entries,source)=>{
  const byDir=new Map();
  for(const f of entries){
   if(f.size>maxEntry)throw Error('Individual JSON exceeds '+replaySize(maxEntry)+': '+f.name);
   total+=f.size;if(total>maxTotal)throw Error('Expanded JSON exceeds '+replaySize(maxTotal)+'.');
   const path=f.path||f.webkitRelativePath||f.name,dir=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'';
   if(!byDir.has(dir))byDir.set(dir,[]);
   byDir.get(dir).push(f);
  }
  for(const [dir,files] of byDir){
   const seen=new Set();
   for(const f of files){const n=f.name.toLowerCase();if(seen.has(n))throw Error('Duplicate file within '+(dir||source||'selected JSON')+': '+f.name);seen.add(n);}
   groups.push({name:dir||source||'',files});
  }
 };
 const loose=[];
 for(const f of selected){
  if(/\.zip$/i.test(f.name)){
   const entries=await unpackReplayZip(f,{maxTotal:maxTotal-total,maxEntry,preservePaths:true});
   groupEntries(entries,f.name.replace(/\.zip$/i,''));
  }else if(/\.json$/i.test(f.name))loose.push(f);
 }
 if(loose.length)groupEntries(loose,'');
 return groups.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
}
function* decodeCompactChunk(d){
 if(!Array.isArray(d.frames)||d.frames.length>1000)throw Error('Invalid compact replay chunk.');
 const prev=new Map(),isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 for(const row of d.frames){
  if(!Array.isArray(row)||row.length!==3||!Array.isArray(row[1])||row[1].length>64||!isObject(row[2]))throw Error('Invalid compact frame.');
  const [t,actors,rest]=row,players=[],seen=new Set();
  for(const a of actors){
   if(!Array.isArray(a)||a.length<5||a.length>6||!validId(a[0])||![1,2].includes(a[1])||![0,1].includes(a[2])||typeof a[3]!=='boolean'||!Array.isArray(a[4])||(a.length===6&&!isObject(a[5])))throw Error('Invalid compact actor.');
   const [id,team,kind,hasBall,encoded,extra]=a,mask=encoded[0],key=String(id);
   if(seen.has(key)||!Number.isInteger(mask)||mask<0||mask>63)throw Error('Invalid compact transform.');
   seen.add(key);
   const prior=prev.get(key);
   if(!prior&&mask!==63)throw Error('Missing compact keyframe.');
   const cf=prior?prior.slice():Array(6);let k=1;
   for(let j=0;j<6;j++)if(mask&(1<<j))cf[j]=encoded[k++];
   if(k!==encoded.length||!validCF(cf,6))throw Error('Invalid compact transform values.');
   prev.set(key,cf);
   players.push({...extra,id,team:team===1?'Home':'Away',kind:kind===1?'npc':'player',hasBall,cf});
  }
  yield validateFrame({...rest,t,players});
 }
}
/* Local match segmentation. Recording timestamps stay intact so events and
 * camera/ability clocks remain synchronized. IDs are observations, not proof. */
const replayRoundScore=v=>typeof v==='string'&&/^\d{1,6}$/.test(v)?Number(v):Number.isSafeInteger(v)&&v>=0?v:null;
function replayRoundClock(v){const m=typeof v==='string'&&v.trim().match(/^(\d{1,3}):([0-5]\d)$/);return m?Number(m[1])*60+Number(m[2]):null}
function replayServerJob(v){return typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v)&&v!=='00000000-0000-0000-0000-000000000000'?v.toLowerCase():null}
function replayEpoch(m){return Number.isSafeInteger(m?.serverStartedAtMs)&&m.serverStartedAtMs>=946684800000&&m.serverStartedAtMs<=4102444800000?m.serverStartedAtMs:Number.isFinite(m?.createdAt)?m.createdAt*1000:null}
function replayRoundSegments(frames,m,roster){
 const ranges=[];let first=null,last=null,waiting=false,startIndex=0;
 function finish(endIndex,reason){
  if(first&&last&&last.t-first.t>=15)ranges.push({from:startIndex,to:endIndex,first,last,reason});
  first=null;last=null;
 }
 for(let i=0;i<frames.length;i++){
  const f=frames[i],s=f.scoreboard;if(!s)continue;
  const home=replayRoundScore(s.home),away=replayRoundScore(s.away),timer=replayRoundClock(s.timer);
  if(home===null||away===null)continue;
  const sc={t:f.t,home,away,timer},lobby=home===0&&away===0&&timer!==null&&timer>=20&&timer<=35;
  const drops=last&&(home<last.home||away<last.away);
  const reset=lobby&&last&&drops; // A tied clock transition may be unlimited overtime.
  if(reset){finish(i,'score_reset');waiting=true;continue}
  // An unexplained score decrease is not a confirmed round boundary.
  if(waiting){if(home===0&&away===0&&(timer===null||timer<=35))continue;waiting=false;}
  if(!first){
   if(lobby){waiting=true;continue}
   first=sc;startIndex=i;
  }
  last=sc;
 }
 finish(frames.length,'end_of_recording');
 // Preserve unknown/demo/short recordings intact. Only split where a reset
 // or an observed second round provides evidence.
 if(!ranges.length||!ranges.some(r=>r.reason==='score_reset')&&ranges.length===1)return [{frames,meta:m}];
 const epoch=replayEpoch(m),jobId=replayServerJob(m.jobId??m.serverJobId);
 return ranges.map((r,i)=>{
  const part=frames.slice(r.from,r.to),names=new Set();
  for(const f of part)for(const a of f.players||[]){
   const p=roster?.[String(a.id)];if(a.kind==='npc'||p?.kind==='npc')continue;
   if(typeof p?.username==='string'&&p.username)names.add(p.username.toLowerCase());
  }
  const start=epoch===null?null:Math.round(epoch+r.first.t*1000),end=epoch===null?null:Math.round(epoch+r.last.t*1000);
  return {frames:part,meta:{...m,recordingId:m.id||null,segmentIndex:i+1,segmentCount:ranges.length,segmentStart:r.first.t,segmentEnd:r.last.t,roundIdentity:{jobId,placeId:String(m.placeId??''),start,end,home:r.last.home,away:r.last.away,players:[...names].sort(),reason:r.reason},frames:part.length,duration:part.at(-1).t,complete:!!m.complete&&r.reason==='score_reset'}};
 });
}
function replaySameRound(a,b){
 if(!a||!b||!a.jobId||a.jobId!==b.jobId||a.placeId!==b.placeId||a.reason!=='score_reset'||b.reason!=='score_reset'||a.home!==b.home||a.away!==b.away)return false;
 if(![a.start,a.end,b.start,b.end].every(Number.isFinite)||Math.abs(a.start-b.start)>30000)return false;
 const overlap=Math.min(a.end,b.end)-Math.max(a.start,b.start),duration=Math.min(a.end-a.start,b.end-b.start);
 if(duration<=0||overlap<.8*duration)return false;
 const names=new Set(a.players);return b.players.filter(p=>names.has(p)).length>=2;
}

// Keep the original track clock and fade history when a round starts mid-track.
function replaySliceAnimation(extension,start,end){
 const prior=new Map(),inside=[];
 for(const event of extension.events){
  if(event.t>end)break;
  if(event.t>=start){inside.push(event);continue}
  if(event.type==='play'){prior.set(event.trackId,{events:[event],end:Infinity});continue}
  const track=prior.get(event.trackId);
  if(!track||track.end!==Infinity)continue;
  track.events.push(event);
  if(event.type==='stop')track.end=event.t+event.fadeOut;
 }
 const events=[...Array.from(prior.values()).filter(track=>track.end>start).flatMap(track=>track.events),...inside].sort((a,b)=>a.t-b.t);
 const cues=extension.cues?.filter(cue=>cue.time<=end&&cue.time+cue.duration>start);
 return {version:1,events,...(cues?.length?{cues}:{})};
}

// Convert observed stationary VFX instance lifetimes into ordinary visual cues.
// A discarded or unfinished observation is not evidence of a complete effect.
function replayObservedVfx(frames){
 const pending=new Map(),seen=new Set(),cues=[];let count=0;
 for(const f of frames){
  if(f.vfxEvents===undefined)continue;
  if(!Array.isArray(f.vfxEvents)||count+f.vfxEvents.length>40000)throw Error('Invalid observed VFX events.');
  count+=f.vfxEvents.length;
  for(const e of f.vfxEvents){
   if(!e||typeof e.id!=='string'||!validId(e.id)||!Number.isFinite(e.t)||e.t<0||e.t>f.t+0.1)throw Error('Invalid observed VFX event.');
   if(e.type==='start'){
    if(seen.has(e.id)||typeof e.effectId!=='string'||!e.effectId.startsWith('ReplicatedStorage.Assets.Vfx.')||e.effectId.length>512)throw Error('Invalid observed VFX start.');
    seen.add(e.id);pending.set(e.id,{id:e.id,kind:'vfx',effectId:e.effectId,time:e.t,offset:replayVisualCFrame(e.offset),...(e.anchor===undefined?{}:{anchor:replayVisualAnchor(e.anchor)})});
   }else if(e.type==='stop'||e.type==='discard'){
    const cue=pending.get(e.id);pending.delete(e.id);
    if(cue&&e.type==='stop'&&e.t>cue.time&&e.t-cue.time<=120)cues.push({...cue,duration:e.t-cue.time});
   }else throw Error('Invalid observed VFX event type.');
  }
  delete f.vfxEvents;
 }
 return cues;
}
async function parseReplayFiles(selected){
 const groups=await replayFileGroups(selected),matches=[];let count=0;
 async function addMatch(name,chunks,m,p,bytes,animationInput=m?.animationTracks){
  if(!chunks.length&&!Object.keys(p||{}).length)return;
  count+=chunks.length;if(count>MAX_REPLAY_FRAMES)throw Error('Too many replay frames across selected matches.');
  chunks.sort((a,b)=>a.t-b.t);
  for(let i=1;i<chunks.length;i++)if(chunks[i].t<=chunks[i-1].t)throw Error('Overlapping frame times in '+(name||'selected JSON')+'. Put separate matches in separate folders or ZIPs.');
  // Chunked recorder visual events are recovered from the saved frame stream.
  const chunkEvents=[];
  for(const frame of chunks){
   if(frame.animationEvents===undefined)continue;
   if(!Array.isArray(frame.animationEvents)||chunkEvents.length+frame.animationEvents.length>100000)throw Error('Invalid chunk animation events.');
   chunkEvents.push(...frame.animationEvents);
   delete frame.animationEvents;
  }
  if(chunkEvents.length&&animationInput!==undefined)throw Error('Use either chunk animation events or a visual sidecar, not both.');
  const observedVfx=replayObservedVfx(chunks);
  if(observedVfx.length&&animationInput!==undefined)throw Error('Use either chunk visual events or a visual sidecar, not both.');
  const animation=replayAnimationExtension(chunkEvents.length||observedVfx.length?{version:1,events:chunkEvents,cues:observedVfx}:animationInput);
  const parts=replayRoundSegments(chunks,{...m,animationTracks:animation},p);
  for(const [i,part] of parts.entries()){
   const label=parts.length>1?(name||'Recording')+' · Match '+(i+1):name;
   const partMeta=part.meta;
   if(animation&&parts.length>1){
    const start=part.frames[0].t,end=part.frames.at(-1).t;
    partMeta.animationTracks=replaySliceAnimation(animation,start,end);
   }
   matches.push({name:label,chunks:part.frames,m:partMeta,p,fp:part.frames.length?await replayFingerprint(part.frames,partMeta,bytes>100*REPLAY_MIB):null});
  }
 }
 for(const group of groups){
  let chunks=[],m={},p={},bytes=0,sidecar;
  for(const file of group.files){
   let d;try{d=JSON.parse(await file.text())}catch{throw Error('Invalid JSON: '+(file.path||file.name))}
   const n=file.name.toLowerCase();
   if(n==='metadata.json'){if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Invalid metadata.');m=d;bytes+=file.size}
   else if(n==='players.json'){p=d||{};bytes+=file.size}
   else if(n==='animation-tracks.json'){sidecar=d;bytes+=file.size}
   else if(Array.isArray(d)){for(const v of d)chunks.push(validateFrame(v));bytes+=file.size}
   else if(d?.format==='blr-compact-v1'){for(const v of decodeCompactChunk(d)){if(chunks.length+count>=MAX_REPLAY_FRAMES)throw Error('Too many replay frames across selected matches.');chunks.push(v)}bytes+=file.size}
   else if(Array.isArray(d?.frames)){
    const metadata=d.metadata||d.meta||{};
    await addMatch((group.name?group.name+' / ':'')+file.name.replace(/\.json$/i,''),d.frames.map(validateFrame),metadata,d.players||{},file.size,d.animationTracks??metadata.animationTracks);
   }
   if(chunks.length+count>MAX_REPLAY_FRAMES)throw Error('Too many replay frames across selected matches.');
  }
  if(sidecar!==undefined){
   if(m.animationTracks!==undefined||!chunks.length)throw Error('Animation sidecar requires a single chunked recording without embedded tracks.');
   await addMatch(group.name,chunks,m,p,bytes,sidecar);
  }else await addMatch(group.name,chunks,m,p,bytes);
 }
 return matches.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
}
