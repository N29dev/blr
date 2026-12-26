/* Local-only replay validation and ZIP import; no network access. */
const REPLAY_MIB=1024*1024,MAX_REPLAY_BYTES=512*REPLAY_MIB,MAX_REPLAY_ENTRY_BYTES=128*REPLAY_MIB,MAX_REPLAY_FRAMES=1000000,MAX_REPLAY_ZIP_ENTRIES=10000;
const replayFrameLimitError=()=>Error('Selected recordings exceed '+MAX_REPLAY_FRAMES.toLocaleString('en-US')+' replay frames. Import fewer matches at a time.');
const replaySize=n=>(n/REPLAY_MIB).toFixed(1)+' MiB';
function validId(id){return ['string','number'].includes(typeof id)&&String(id).length>0&&String(id).length<=100&&!['__proto__','constructor','prototype'].includes(String(id))}
function validCF(cf,n=3){return Array.isArray(cf)&&cf.length>=n&&cf.slice(0,n).every(x=>Number.isFinite(x)&&Math.abs(x)<=1e7)}
function validReplayAppearance(a){
 if(!a||a.rig!=='R6'||typeof a.colors!=='object'||!a.colors||Array.isArray(a.colors)||!a.body||typeof a.body!=='object'||Array.isArray(a.body)||!Array.isArray(a.accessories)||a.accessories.length>32||!Array.isArray(a.face)||a.face.length>16)return false;
 const id=v=>v===undefined||typeof v==='string'&&(/^[1-9][0-9]{0,15}$/.test(v)||/^rbxasset:\/\/textures\/[A-Za-z0-9_/.%-]{1,150}$/.test(v));
 const vec=(v,n)=>v===undefined||Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e4);
 const color=v=>v===undefined||typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 const str=v=>v===undefined||typeof v==='string'&&v.length<=100;
 const row=r=>r&&typeof r==='object'&&!Array.isArray(r)&&id(r.asset)&&id(r.mesh)&&id(r.texture)&&color(r.color)&&str(r.name)&&str(r.kind)&&str(r.meshType)&&str(r.part0)&&str(r.part1)&&vec(r.size,3)&&vec(r.scale,3)&&vec(r.offset,3)&&vec(r.weld0,6)&&vec(r.weld1,6);
 return Object.keys(a.colors).length<=6&&Object.values(a.colors).every(color)&&Object.keys(a.body).length<=16&&Object.values(a.body).every(row)&&a.accessories.every(row)&&a.face.every(id);
}
function validateFrame(f){if(!f||!Number.isFinite(f.t)||f.t<0||!Array.isArray(f.players)||f.players.length>64)throw Error('Invalid replay frame.');for(const p of f.players)if(!p||!validId(p.id)||!validCF(p.cf)||typeof p.team!=='string')throw Error('Invalid player data.');for(const p of f.players)if(p.appearance!=null&&!validReplayAppearance(p.appearance))throw Error('Invalid avatar appearance.');if(f.ball?.cf!=null&&!validCF(f.ball.cf))throw Error('Invalid ball coordinates.');if(f.ball?.visualCF!=null&&!validCF(f.ball.visualCF,6))throw Error('Invalid visual ball coordinates.');if(f.camera?.cf!=null&&!validCF(f.camera.cf,6))throw Error('Invalid camera coordinates.');if(f.camera?.fov!=null&&!Number.isFinite(f.camera.fov))throw Error('Invalid camera FOV.');return f}
async function unpackReplayZip(file,{maxTotal=MAX_REPLAY_BYTES,maxEntry=MAX_REPLAY_ENTRY_BYTES,preservePaths=false,includeBinary=false}={}){
 const tailOffset=Math.max(0,file.size-65557),a=new Uint8Array(await file.slice(tailOffset).arrayBuffer()),v=new DataView(a.buffer),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 if(a.length<22)throw Error('Invalid ZIP.');let e=a.length-22,low=Math.max(0,a.length-65557);while(e>=low&&u32(e)!==0x06054b50)e--;
 if(e<low||u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10))throw Error('Unsupported ZIP directory.');
 const count=u16(e+10),dirSize=u32(e+12),dirStart=u32(e+16);if(dirSize>16*REPLAY_MIB||dirStart+dirSize>tailOffset+e)throw Error('Invalid or oversized ZIP directory.');if(count>MAX_REPLAY_ZIP_ENTRIES)throw Error('ZIP contains '+count.toLocaleString('en-US')+' entries; limit is '+MAX_REPLAY_ZIP_ENTRIES.toLocaleString('en-US')+'. Split recordings into smaller archives.');const directory=new Uint8Array(await file.slice(dirStart,dirStart+dirSize).arrayBuffer()),dv=new DataView(directory.buffer),d16=i=>dv.getUint16(i,true),d32=i=>dv.getUint32(i,true);let off=0,total=0,out=[];const names=new Set();
 for(let i=0;i<count;i++){
 if(off+46>directory.length||d32(off)!==0x02014b50)throw Error('Invalid ZIP entry.');
 const flags=d16(off+8),method=d16(off+10),packed=d32(off+20),size=d32(off+24),nl=d16(off+28),xl=d16(off+30),cl=d16(off+32),local=d32(off+42);
 if(off+46+nl+xl+cl>directory.length)throw Error('Truncated ZIP entry.');
 const full=new TextDecoder().decode(directory.subarray(off+46,off+46+nl));off+=46+nl+xl+cl;const name=full.split('/').pop();
 const binary=/\.blr$/i.test(name);
 if(!name||!(/\.json$/i.test(name)||includeBinary&&binary)||full.includes('__MACOSX/')||name.startsWith('._'))continue;
 const key=preservePaths?full:name;if(names.has(key))throw Error('Duplicate replay path: '+full);names.add(key);total+=size;
 if(total>maxTotal)throw Error('Replay ZIP expands to '+replaySize(total)+'; limit is '+replaySize(maxTotal)+'.');
 const entryLimit=binary?maxTotal:maxEntry;
 if(size>entryLimit)throw Error('Replay entry '+name+' is '+replaySize(size)+'; limit is '+replaySize(entryLimit)+'.');
 if(flags&1||![0,8].includes(method)||local+30>dirStart)throw Error('Unsupported ZIP entry: '+name);
 const header=new DataView(await file.slice(local,local+30).arrayBuffer());
 if(header.getUint32(0,true)!==0x04034b50||header.getUint16(8,true)!==method)throw Error('Invalid ZIP local header.');
 const start=local+30+header.getUint16(26,true)+header.getUint16(28,true);
 if(start+packed>dirStart||method===0&&packed!==size)throw Error('Truncated or invalid ZIP data.');
 // Decompress one entry at a time; stored binary entries can be read directly from the archive.
 if(binary){
  out.push({name,path:full,size,binary:true,async blob(){
   if(method===0)return file.slice(start,start+packed);
   let stream;try{stream=file.slice(start,start+packed).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{throw Error('ZIP decompression unsupported. Extract replay files first.')}
   const reader=stream.getReader(),parts=[];let n=0;
   try{while(true){const r=await reader.read();if(r.done)break;n+=r.value.length;if(n>size||n>entryLimit){await reader.cancel();throw Error('ZIP exceeds declared size: '+name);}parts.push(r.value);}}finally{reader.releaseLock();}
   if(n!==size)throw Error('ZIP entry size mismatch: '+name);return new Blob(parts);
  }});continue;
 }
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
 if(!out.length)throw Error(includeBinary?'No replay BLR or JSON files in ZIP.':'No replay JSON files in ZIP.');return out
}
async function replayFingerprint(chunks,m,large=false){
 if(large){
  // Preserve the legacy fingerprint for small recordings. Large imports hash bounded batches.
  const enc=new TextEncoder(),header=JSON.stringify([m?.id||'',m?.createdAt||'',chunks.length]);
  if(globalThis.crypto?.subtle){const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))),x=>x.toString(16).padStart(2,'0')).join('');const hashes=[await digest(header)];for(let i=0;i<chunks.length;i+=256)hashes.push(await digest(JSON.stringify(chunks.slice(i,i+256))));return 'large-'+await digest(hashes.join(''));}
  let h=2166136261;const update=value=>{for(const b of enc.encode(value))h=Math.imul(h^b,16777619);};update(header);for(let i=0;i<chunks.length;i+=256)update(JSON.stringify(chunks.slice(i,i+256)));return 'large-local-'+chunks.length+'-'+(h>>>0).toString(16);
 }
 const bytes=new TextEncoder().encode(JSON.stringify([m?.id||'',m?.createdAt||'',chunks]));if(globalThis.crypto?.subtle){const h=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')}let h=2166136261;for(const b of bytes)h=Math.imul(h^b,16777619);return 'local-'+bytes.length+'-'+(h>>>0).toString(16)}
/* Each ZIP directory is its own recording. Separate ZIPs never share a namespace.
 * Loose chunks plus metadata form one recording; standalone JSON objects are split later. */
async function replayBinaryGroups(file,{maxTotal=MAX_REPLAY_BYTES}={}){
 const slice=async(a,b)=>new Uint8Array(await file.slice(a,b).arrayBuffer()),dec=new TextDecoder("utf-8",{fatal:true});
 const magic=String.fromCharCode(...await slice(0,8)),groups=[];let raw=0;
 async function add(f,name){
  const result=await BLR1.read(f,{maxTotal:maxTotal-raw});raw+=result.totalRaw;
  const label=name+(result.finalized?"":" · Recovered"),files=result.files.filter(e=>!e.name.startsWith("vfx_")),side=result.files.filter(e=>e.name.startsWith("vfx_")).map(e=>({...e,name:e.name.slice(4)}));
  groups.push({name:label,files});
  if(side.length)groups.push({name:label+"_VFX",files:side});
 }
 if(magic!=="N29BLB1\n"){await add(file,file.name.replace(/\.blr$/i,""));return {groups,raw}}
 const h=await slice(8,12);if(h.length!==4)throw Error("Truncated BLR bundle");const n=new DataView(h.buffer).getUint32(0,true);if(!n||n>10000)throw Error("Invalid BLR bundle count");
 let pos=12;
 for(let i=0;i<n;i++){
  const header=await slice(pos,pos+8);if(header.length!==8)throw Error("Truncated BLR bundle member");
  const v=new DataView(header.buffer),len=v.getUint32(0,true),size=v.getUint32(4,true);pos+=8;
  if(!len||len>1024||!size||pos+len+size>file.size)throw Error("Invalid or truncated BLR bundle member");
  const name=dec.decode(await slice(pos,pos+len));pos+=len;
  await add(file.slice(pos,pos+size),name);pos+=size;
 }
 if(pos!==file.size)throw Error("Unexpected trailing BLR bundle data");return {groups,raw}
}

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
  if(/\.blr$/i.test(f.name)){
   const decoded=await replayBinaryGroups(f,{maxTotal:maxTotal-total});total+=decoded.raw;groups.push(...decoded.groups);
  }else if(/\.zip$/i.test(f.name)){
   const entries=await unpackReplayZip(f,{maxTotal:maxTotal-total,maxEntry,preservePaths:true,includeBinary:typeof BLR1!=='undefined'});
   const source=f.name.replace(/\.zip$/i,'');
   groupEntries(entries.filter(e=>!e.binary),source);
   for(const e of entries.filter(e=>e.binary)){
    const blob=await e.blob();
    const decoded=await replayBinaryGroups({name:e.path,size:blob.size,slice:(a,b)=>blob.slice(a,b)},{maxTotal:maxTotal-total});
    total+=decoded.raw;groups.push(...decoded.groups);
   }
  }else if(/\.json$/i.test(f.name))loose.push(f);
 }
 if(loose.length)groupEntries(loose,'');
 return groups.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
}
function* decodeCompactChunk(d){
 if(!Array.isArray(d.frames)||d.frames.length>1000)throw Error('Invalid compact replay chunk.');
 const down=new Set(),prev=new Map(),isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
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
   // Expand sparse edges before splitting rounds or exporting a selection.
   if(extra?.ragdoll===true)down.add(key);
   else if(extra?.ragdoll===false)down.delete(key);
   const player={...extra,id,team:team===1?'Home':'Away',kind:kind===1?'npc':'player',hasBall,cf};
   if(down.has(key))player.ragdoll=true;
   players.push(player);
  }
  for(const key of down)if(!seen.has(key))down.delete(key);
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
  // Carry the last sparse appearance into the first observed actor in a split round.
  // Do not change source frames or invent appearance before its observation.
  if(r.from>0&&m.appearanceSchema===1){
   const prior=new Map(),seen=new Set();
   for(let k=r.from-1;k>=0;k--)for(const a of frames[k].players||[])if(a.appearance&&!prior.has(String(a.id)))prior.set(String(a.id),a.appearance);
   for(let k=0;k<part.length;k++){
    let changed=false;
    const actors=(part[k].players||[]).map(a=>{const id=String(a.id);if(seen.has(id))return a;seen.add(id);if(a.appearance||!prior.has(id))return a;changed=true;return {...a,appearance:prior.get(id)}});
    if(changed)part[k]={...part[k],players:actors};
   }
  }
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

async function parseReplayFiles(selected){
 const groups=await replayFileGroups(selected),matches=[],sidecars=new Map();let count=0;
 for(const group of groups){
  const metaFile=group.files.find(f=>f.name.toLowerCase()==='meta.json');
  if(!metaFile)continue;
  try{
   const meta=Object.hasOwn(metaFile,'data')?metaFile.data:JSON.parse(await metaFile.text());if(meta.schema!==3||typeof meta.recordingId!=='string')continue;
   if(sidecars.has(meta.recordingId)){sidecars.set(meta.recordingId,null);continue}
   const files=group.files.filter(f=>/^chunk_\d+\.json$/i.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
   if(files.length>100||files.reduce((n,f)=>n+f.size,0)>16*REPLAY_MIB)continue;
   const chunks=[];let events=0;
   for(const file of files){const c=Object.hasOwn(file,'data')?file.data:JSON.parse(await file.text());if(c.schema!==3||!Array.isArray(c.events))throw Error('Invalid VFX chunk');events+=c.events.length;if(events>25000)throw Error('VFX event limit');chunks.push(c)}
   if(chunks.length)sidecars.set(meta.recordingId,{meta,chunks});
  }catch(e){console.warn('Optional VFX sidecar skipped:',e.message)}
 }
 async function addMatch(name,chunks,m,p,bytes){
  if(!chunks.length&&!Object.keys(p||{}).length)return;
  count+=chunks.length;if(count>MAX_REPLAY_FRAMES)throw replayFrameLimitError();
  chunks.sort((a,b)=>a.t-b.t);
  for(let i=1;i<chunks.length;i++)if(chunks[i].t<=chunks[i-1].t)throw Error('Overlapping frame times in '+(name||'selected JSON')+'. Put separate matches in separate folders or ZIPs.');
  const parts=replayRoundSegments(chunks,m,p);
  for(const [i,part] of parts.entries()){
   const label=parts.length>1?(name||'Recording')+' · Match '+(i+1):name;
   matches.push({name:label,chunks:part.frames,m:part.meta,p,fp:part.frames.length?await replayFingerprint(part.frames,part.meta,bytes>100*REPLAY_MIB||part.frames.length>250000):null});
  }
 }
 for(const group of groups){
  if(group.files.some(f=>f.name.toLowerCase()==='meta.json')&&!group.files.some(f=>f.name.toLowerCase()==='metadata.json'))continue; // Optional sidecars are parsed separately; malformed VFX cannot interrupt ordinary match import.
  let chunks=[],m={},p={},bytes=0;
  for(const file of group.files){
   let d;try{d=Object.hasOwn(file,'data')?file.data:JSON.parse(await file.text())}catch{throw Error('Invalid JSON: '+(file.path||file.name))}
   const n=file.name.toLowerCase();
   if(n==='metadata.json'){if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Invalid metadata.');m=d;bytes+=file.size}
   else if(n==='players.json'){p=d||{};bytes+=file.size}
   else if(Array.isArray(d)){if(chunks.length+count+d.length>MAX_REPLAY_FRAMES)throw replayFrameLimitError();for(const v of d)chunks.push(validateFrame(v));bytes+=file.size}
   else if(d?.format==='blr-packed-v1'){for(const v of ReplayPacked.decode(d)){if(chunks.length+count>=MAX_REPLAY_FRAMES)throw replayFrameLimitError();chunks.push(v)}bytes+=file.size}
   else if(d?.format==='blr-compact-v1'){for(const v of decodeCompactChunk(d)){if(chunks.length+count>=MAX_REPLAY_FRAMES)throw replayFrameLimitError();chunks.push(v)}bytes+=file.size}
   else if(Array.isArray(d?.frames)){
    if(chunks.length+count+d.frames.length>MAX_REPLAY_FRAMES)throw replayFrameLimitError();
    await addMatch((group.name?group.name+' / ':'')+file.name.replace(/\.json$/i,''),d.frames.map(validateFrame),d.metadata||d.meta||{},d.players||{},file.size);
   }
   if(chunks.length+count>MAX_REPLAY_FRAMES)throw replayFrameLimitError();
  }
  await addMatch(group.name,chunks,m,p,bytes);
 }
 for(const match of matches){
  const side=sidecars.get(match.m.recordingId||match.m.id);
  if(side&&Number.isFinite(side.meta.duration)&&side.meta.duration+0.25>=(match.chunks.at(-1)?.t??0)){
   match.vfx=side;
  }
 }
 return matches.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
}
