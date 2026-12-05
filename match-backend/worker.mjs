// Match archive v1: public read API only. All publishing is disabled until
// Roblox session verification and the trusted publisher ingestion pipeline are implemented.
import {normalizeJobId,duplicateRoundQuery} from './match-identity.mjs';
const PREFIX='/api/match-archive';
const MODES=new Set(['main','pro','8v8','customs','competitive','og','unknown']);
const ID=/^[A-Za-z0-9_-]{1,80}$/;
const ROBLOX=/^[0-9]{1,20}$/;
const PUBLIC_MATCH_FIELDS='m.id,m.mode,m.game_version,m.started_at,m.duration_ms,m.home_score,m.away_score,m.evidence,m.published_at,m.coverage';
const response=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(error,status)=>response({error},status);
const rows=async(db,sql,params=[]) => (await db.prepare(sql).bind(...params).all()).results;
const first=(db,sql,params=[])=>db.prepare(sql).bind(...params).first();
function page(url){const parse=(key,defaultValue,max)=>{const x=url.searchParams.get(key);if(x===null)return defaultValue;if(!/^\d{1,8}$/.test(x)||Number(x)>max)throw new RangeError(key);return Number(x);};const limit=parse('limit',25,100),offset=parse('offset',0,10000);if(limit<1)throw new RangeError('limit');return {limit,offset};}
function modeFilter(url){const mode=url.searchParams.get('mode');if(mode&&!MODES.has(mode))throw new RangeError('mode');return mode||null;}
function paginated(items,p){return {items:items.slice(0,p.limit),nextOffset:items.length>p.limit?p.offset+p.limit:null};}
// Reuse the existing account Worker's signed-cookie verifier via an internal
// service binding. Never accept an identity or role supplied by a browser.
const ORIGIN='https://blr.n29.kz';
async function publisherIdentity(request,env){
 if(!env.ACCOUNT_AUTH)throw Error('Account service missing');
 const cookie=request.headers.get('Cookie')||'';
 if(cookie.length>16384)return null;
 const session=cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith('n29_session='));
 if(!session)return null;
 const res=await env.ACCOUNT_AUTH.fetch(new Request(ORIGIN+'/api/account/me',{headers:{Cookie:session,Accept:'application/json'},redirect:'manual'}));
 if(!res.ok)throw Error('Account service unavailable');
 const data=await res.json();
 if(data.authenticated!==true)return null;
 const profile=data.profile;
 if(!profile||typeof profile.id!=='string'||!ROBLOX.test(profile.id))throw Error('Invalid account identity');
 const permission=await first(env.MATCH_DB,'SELECT role,active,daily_limit FROM publishers WHERE roblox_id=?',[profile.id]);
 return {profile:{id:profile.id,username:String(profile.username||'').slice(0,60),displayName:String(profile.displayName||'').slice(0,80)},permission:permission?.active===1?permission:null};
}
// Private upload staging: bounded ZIP inspection, not proof of a complete match.
const MAX_UPLOAD=20*1024*1024,MAX_EXPANDED=64*1024*1024;
class UploadError extends Error{constructor(code,status=400){super(code);this.status=status;}}
function invalid(){throw new UploadError('invalid_recording_zip');}
async function boundedBytes(stream,limit){
 if(!stream)invalid();const reader=stream.getReader(),chunks=[];let n=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit){await reader.cancel();throw new UploadError('too_large',413);}chunks.push(value);}}
 finally{reader.releaseLock();}
 const out=new Uint8Array(n);let pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length;}return out;
}
function inspectZip(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=bytes.length;
 const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 let end=-1;for(let i=n-22;i>=Math.max(0,n-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===n){end=i;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))invalid();
 const count=u16(end+10),size=u32(end+12),start=u32(end+16);
 if(count<3||count>2000||start+size!==end)invalid();
 const files=new Map(),ranges=[];let pos=start,expanded=0,folder=null;
 const decoder=new TextDecoder('utf-8',{fatal:true});
 for(let k=0;k<count;k++){
  if(pos+46>end||u32(pos)!==0x02014b50)invalid();
  const flags=u16(pos+8),method=u16(pos+10),compressed=u32(pos+20),raw=u32(pos+24),nl=u16(pos+28),xl=u16(pos+30),cl=u16(pos+32),offset=u32(pos+42);
  if(flags&1||flags&64||!([0,8].includes(method))||u16(pos+34)||pos+46+nl+xl+cl>end||nl<1||nl>256)invalid();
  const name=decoder.decode(bytes.subarray(pos+46,pos+46+nl));pos+=46+nl+xl+cl;
  if(!/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?\/?$/.test(name)||name.split('/').some(x=>x==='.'||x==='..'))invalid();
  if(offset+30>start||u32(offset)!==0x04034b50||u16(offset+6)!==flags||u16(offset+8)!==method)invalid();
  const localN=u16(offset+26),localX=u16(offset+28),dataStart=offset+30+localN+localX;
  if(dataStart+compressed>start||decoder.decode(bytes.subarray(offset+30,offset+30+localN))!==name)invalid();
  ranges.push([offset,dataStart+compressed]);
  expanded+=raw;if(expanded>MAX_EXPANDED||raw>2*1024*1024||(method===0&&raw!==compressed))throw new UploadError('expanded_zip_too_large',413);
  if(name.endsWith('/')){if(raw!==0||name.slice(0,-1).includes('/'))invalid();continue;}
  const parts=name.split('/'),prefix=parts.length===2?parts[0]:'',base=parts.at(-1);
  if(folder===null)folder=prefix;if(prefix!==folder||files.has(base)||!(/^(metadata|players)\.json$/.test(base)||/^chunk_\d{6}\.json$/.test(base)))invalid();
  files.set(base,{method,raw,crc:u32(pos-(46+nl+xl+cl)+16),data:bytes.subarray(dataStart,dataStart+compressed)});
 }
 if(pos!==end)invalid();ranges.sort((a,b)=>a[0]-b[0]);for(let i=1;i<ranges.length;i++)if(ranges[i][0]<ranges[i-1][1])invalid();
 if(!files.has('metadata.json')||!files.has('players.json'))invalid();return files;
}
const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0;});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^CRC_TABLE[(c^b)&255];return (c^0xffffffff)>>>0;}
async function zipJson(entry,limit){
 if(!entry||entry.raw>limit)invalid();
 const data=entry.method===0?entry.data:await boundedBytes(new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw')),limit);
 if(data.length!==entry.raw||crc32(data)!==entry.crc)invalid();
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));}catch{invalid();}
}
async function recordingSummary(bytes){
 try{
 const files=inspectZip(bytes),m=await zipJson(files.get('metadata.json'),65536),p=await zipJson(files.get('players.json'),262144);
 if(!m||m.version!==2||m.chunkEncoding!=='blr-compact-v1'||typeof m.id!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(m.id)||!Number.isInteger(m.chunks)||m.chunks<1||m.chunks!==files.size-2||!Number.isInteger(m.frames)||m.frames<1||m.frames>500000||!Number.isFinite(m.duration)||m.duration<=0||m.duration>7200||!Number.isSafeInteger(m.createdAt)||m.createdAt<0||m.createdAt>Math.floor(Date.now()/1000)+86400||typeof m.complete!=='boolean'||!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length>1000)invalid();
 for(let i=1;i<=m.chunks;i++)if(!files.has('chunk_'+String(i).padStart(6,'0')+'.json'))invalid();
 // Probe both ends; full chunk decoding and match segmentation are a separate review step.
 const head=await zipJson(files.get('chunk_000001.json'),2*1024*1024);
 const tail=m.chunks===1?head:await zipJson(files.get('chunk_'+String(m.chunks).padStart(6,'0')+'.json'),2*1024*1024);
 for(const c of [head,tail])if(c?.format!=='blr-compact-v1'||!Array.isArray(c.frames)||!c.frames.length||!c.frames.every(f=>Array.isArray(f)&&Number.isFinite(f[0])&&Array.isArray(f[1])&&f[2]&&typeof f[2]==='object'))invalid();
 if(head.frames[0][0]<0||tail.frames.at(-1)[0]<head.frames[0][0]||Math.abs(tail.frames.at(-1)[0]-m.duration)>5)invalid();
 return {id:m.id.toLowerCase(),jobId:normalizeJobId(m.jobId??m.serverJobId),placeId:/^\d{1,20}$/.test(String(m.placeId))?String(m.placeId):null,version:typeof m.recorderVersion==='string'?m.recorderVersion.slice(0,60):null,recordedAt:Number.isSafeInteger(m.serverStartedAtMs)&&m.serverStartedAtMs>=946684800000&&m.serverStartedAtMs<=Date.now()+86400000?m.serverStartedAtMs:m.createdAt*1000,frames:m.frames,duration:Math.round(m.duration*1000),chunks:m.chunks,complete:m.complete?1:0};
 }catch(e){if(e instanceof UploadError)throw e;invalid();}
}
async function stageUpload(request,env,identity){
 if(request.headers.get('Origin')!==ORIGIN)return fail('invalid_origin',403);
 if(!['application/zip','application/octet-stream','application/x-zip-compressed'].includes((request.headers.get('Content-Type')||'').split(';')[0].trim()))return fail('invalid_content_type',415);
 if(Number(request.headers.get('Content-Length')||0)>MAX_UPLOAD)return fail('too_large',413);
 const db=env.MATCH_DB,actor=identity.profile.id,now=Date.now(),day=Math.floor(now/86400000)*86400000;
 const usage=await first(db,'SELECT COUNT(*) AS n FROM replay_uploads WHERE publisher_id=? AND created_at>=?',[actor,day]);
 if(usage.n>=identity.permission.daily_limit)return fail('daily_limit_reached',429);
 let bytes,summary;try{bytes=await boundedBytes(request.body,MAX_UPLOAD);summary=await recordingSummary(bytes);}catch(e){if(e instanceof UploadError)return fail(e.message,e.status);throw e;}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const id=crypto.randomUUID(),key='staging/'+id+'.zip';
 // A single atomic insert rechecks role, quota, and duplicate constraints.
 const insert=await db.prepare("INSERT OR IGNORE INTO replay_uploads(id,publisher_id,object_key,sha256,recording_id,bytes,place_id,recorder_version,recorded_at,frame_count,duration_ms,chunk_count,recording_complete,server_job_id,state,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',? FROM publishers p WHERE p.roblox_id=? AND p.active=1 AND (SELECT COUNT(*) FROM replay_uploads WHERE publisher_id=p.roblox_id AND created_at>=?)<p.daily_limit").bind(id,actor,key,hash,summary.id,bytes.length,summary.placeId,summary.version,summary.recordedAt,summary.frames,summary.duration,summary.chunks,summary.complete,summary.jobId,now,actor,day).run();
 if(insert.meta.changes!==1)return fail('duplicate_or_limit_reached',409);
 try{await env.REPLAY_BUCKET.put(key,bytes,{httpMetadata:{contentType:'application/zip'}});}
 catch(e){await db.prepare("UPDATE replay_uploads SET state='failed' WHERE id=? AND state='pending'").bind(id).run();return fail('storage_failed',503);}
 await db.prepare("UPDATE replay_uploads SET state='ready',ready_at=? WHERE id=? AND state='pending'").bind(Date.now(),id).run();
 return response({id,state:'ready',recordingComplete:!!summary.complete,frames:summary.frames,durationMs:summary.duration,reviewRequired:true},201);
}


// Review version 1: derive evidence from staged ZIP, not client-provided statistics.
// A bounded, resumable scan keeps request CPU/memory usage small.
const REVIEW_VERSION=1, REVIEW_BATCH=8;
const COUNTERS=['Goals','Assists','Saves','Steals','Points'];
const LOCAL_ID=/^[0-9]{1,12}$/;
const USERNAME=/^[A-Za-z0-9_]{1,20}$/;
const asCount=x=>{if(typeof x==='string'&&/^\d{1,6}$/.test(x))x=Number(x);return Number.isSafeInteger(x)&&x>=0&&x<=1000000?x:null;};
function reviewClock(x){const m=typeof x==='string'&&x.trim().match(/^(\d{1,3}):([0-5]\d)$/);return m?Number(m[1])*60+Number(m[2]):null;}
function newReview(){return {frames:0,lastT:-1,first:null,last:null,boardTime:null,boardIds:[],players:{},waiting:false,issues:[],candidates:[],names:{}};}
function issue(s,value){if(!s.issues.includes(value))s.issues.push(value);}
function finishCandidate(s,meta,reset,reason){
 if(!s.first||!s.last||s.last.t-s.first.t<15)return;
 if(s.candidates.length>=16)invalid();
 const near=String(meta.placeId)==='18668065416'&&s.first.home===0&&s.first.away===0&&s.first.timer!==null&&s.first.timer>=350&&s.first.timer<=360;
 const warnings=[...s.issues];
 if(!near)warnings.push('Start partial or unconfirmed');
 if(reason!=='score_reset')warnings.push('End reset unconfirmed');
 if(!meta.complete)warnings.push('Recorder marked incomplete');
 if(s.boardTime===null||s.last.t-s.boardTime>3)warnings.push('No recent scoreboard sample');
 const players=Object.entries(s.players).filter(([,p])=>p.counters).map(([localId,p])=>({...p,localId,atLastSnapshot:s.boardIds.includes(localId)}));
 if(players.some(p=>p.counterReset))warnings.push('Player counters decreased');
 if(players.some(p=>!p.atLastSnapshot))warnings.push('Some players left before final scoreboard');
 s.candidates.push({start:s.first,end:s.last,resetTime:reset,reason,coverage:near&&reason==='score_reset'?'near_full_candidate':'partial_or_unconfirmed',lastBoardTime:s.boardTime,warnings,players});
}
function resetCandidate(s){s.first=null;s.last=null;s.boardTime=null;s.boardIds=[];s.players={};s.issues=[];}
function reviewPlayer(s,id,roster){
 const r=roster[id];if(!r||r.kind==='npc')return null;
 if(!Object.hasOwn(s.players,id)){
  if(Object.keys(s.players).length>=128)invalid();
  s.players[id]={username:typeof r.username==='string'&&USERNAME.test(r.username)?r.username:null,styles:[],team:null,counters:null,at:null,counterReset:false};
 }
 return s.players[id];
}
function scanFrame(s,frame,roster,meta,prior){
 if(!Array.isArray(frame)||frame.length!==3||!Number.isFinite(frame[0])||frame[0]<0||frame[0]<=s.lastT||frame[0]>meta.duration+1||!Array.isArray(frame[1])||frame[1].length>64||!frame[2]||typeof frame[2]!=='object'||Array.isArray(frame[2]))invalid();
 const [t,actors,f]=frame;
 const seen=new Set();
 for(const a of actors){
  if(!Array.isArray(a)||a.length<5||a.length>6||!LOCAL_ID.test(String(a[0]))||![1,2].includes(a[1])||![0,1].includes(a[2])||typeof a[3]!=='boolean'||!Array.isArray(a[4])||(a.length===6&&(!a[5]||typeof a[5]!=='object'||Array.isArray(a[5]))))invalid();
  const id=String(a[0]),mask=a[4][0];
  if(seen.has(id)||!Number.isInteger(mask)||mask<0||mask>63||(!prior.has(id)&&mask!==63))invalid();seen.add(id);
  const cf=prior.get(id)?.slice()||Array(6);let k=1;
  for(let j=0;j<6;j++)if(mask&(1<<j))cf[j]=a[4][k++];
  if(k!==a[4].length||cf.some(x=>!Number.isFinite(x)||Math.abs(x)>1e7))invalid();
  prior.set(id,cf);
 }
 s.frames++;s.lastT=t;
 if(s.frames>meta.frames)invalid();
 if(f.scoreboard){
  const home=asCount(f.scoreboard.home),away=asCount(f.scoreboard.away),timer=reviewClock(f.scoreboard.timer);
  if(home!==null&&away!==null){
   const sc={t,home,away,timer};
   if(s.last&&(home<s.last.home||away<s.last.away||(home===0&&away===0&&s.last.home===0&&s.last.away===0&&s.last.timer!==null&&s.last.timer<=5&&timer!==null&&timer>=20&&timer<=35))){
    const reset=home===0&&away===0&&timer!==null&&timer>=20&&timer<=35;
    if(!reset)issue(s,'Ambiguous score decrease');
    finishCandidate(s,meta,t,reset?'score_reset':'ambiguous_score_decrease');resetCandidate(s);s.waiting=reset;
    if(reset)return;
   }
   if(s.waiting&&home===0&&away===0&&(timer===null||timer<=35))return;
   if(!s.first&&home===0&&away===0&&timer!==null&&timer<=35){s.waiting=true;return;}
   s.waiting=false;if(!s.first)s.first=sc;s.last=sc;
  }
 }
 if(!s.first||s.waiting)return;
 for(const a of actors){
  const id=String(a[0]),p=reviewPlayer(s,id,roster),style=a[5]?.style;
  if(p&&typeof style==='string'&&style.length>0&&style.length<=80&&!p.styles.includes(style)&&p.styles.length<32)p.styles.push(style);
 }
 if(Array.isArray(f.playerScoreboard)&&f.playerScoreboard.length){
  if(f.playerScoreboard.length>64)invalid();const ids=[];
  for(const row of f.playerScoreboard){
   if(!row||!LOCAL_ID.test(String(row.id))||!['Home','Away'].includes(row.team))continue;
   const id=String(row.id),p=reviewPlayer(s,id,roster);if(!p||ids.includes(id))continue;ids.push(id);
   const next={};for(const k of COUNTERS)next[k]=asCount(row[k]);
   if(p.team&&p.team!==row.team)issue(s,'Player changed teams');
   if(p.counters&&COUNTERS.some(k=>p.counters[k]!==null&&next[k]!==null&&next[k]<p.counters[k]))p.counterReset=true;
   p.team=row.team;p.counters=next;p.at=t;
  }
  s.boardTime=t;s.boardIds=ids;
 }
}
async function resolveNames(summary,identity){
 const names=[...new Set(summary.candidates.flatMap(c=>c.players.map(p=>p.username?.toLowerCase()).filter(Boolean)))];
 if(names.length>200)throw new UploadError('too_many_identities');
 const result=Object.create(null);const own=identity.profile.username.toLowerCase();
 if(names.includes(own))result[own]={id:identity.profile.id,username:identity.profile.username,source:'signed_in_account_name'};
 const pending=names.filter(n=>!result[n]);
 for(let i=0;i<pending.length;i+=50){
  const batch=pending.slice(i,i+50);
  const res=await fetch('https://users.roblox.com/v1/usernames/users',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({usernames:batch,excludeBannedUsers:false}),signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw new UploadError('identity_lookup_unavailable',503);
  const data=await res.json();if(!Array.isArray(data.data))throw new UploadError('identity_lookup_unavailable',503);
  for(const p of data.data){const name=typeof p.requestedUsername==='string'?p.requestedUsername.toLowerCase():'';if(!batch.includes(name)||!Number.isSafeInteger(p.id)||p.id<=0||typeof p.name!=='string'||p.name.toLowerCase()!==name)continue;result[name]={id:String(p.id),username:p.name,source:'current_username_lookup'};}
 }
 summary.names=result;
 for(const c of summary.candidates){const seen=new Set();for(const p of c.players){p.identity=p.username?result[p.username.toLowerCase()]||null:null;if(p.identity){if(seen.has(p.identity.id)&&!c.warnings.includes('Repeated Roblox identity; reconcile reconnects before publication'))c.warnings.push('Repeated Roblox identity; reconcile reconnects before publication');seen.add(p.identity.id);}}}
}
function reviewResponse(row,upload){const s=row?JSON.parse(row.summary_json):null;return response({state:row?.state||'not_started',cursor:row?.cursor||0,totalChunks:upload.chunk_count,frames:s?.frames||0,candidates:row&&row.state!=='scanning'?s.candidates.map(c=>({...c,publishBlock:row.state==='resolved'?publishEligibility(c,upload):'review_required'})):[],publishingEnabled:true});}
async function reviewRoute(request,env,identity,id){
 const db=env.MATCH_DB,upload=await first(db,"SELECT * FROM replay_uploads WHERE id=? AND publisher_id=? AND state='ready'",[id,identity.profile.id]);
 if(!upload)return fail('not_found',404);
 let row=await first(db,'SELECT * FROM replay_reviews WHERE upload_id=? AND version=?',[id,REVIEW_VERSION]);
 if(request.method==='GET')return reviewResponse(row,upload);
 if(request.method!=='POST')return fail('method_not_allowed',405);
 if(request.headers.get('Origin')!==ORIGIN)return fail('invalid_origin',403);
 try{
  if(!row){
   await db.prepare("INSERT OR IGNORE INTO replay_reviews(upload_id,version,revision,cursor,state,summary_json,updated_at) VALUES(?,?,0,0,'scanning',?,?)").bind(id,REVIEW_VERSION,JSON.stringify(newReview()),Date.now()).run();
   row=await first(db,'SELECT * FROM replay_reviews WHERE upload_id=? AND version=?',[id,REVIEW_VERSION]);
  }
  if(!row)return fail('review_version_conflict',409);
  if(row.state==='resolved')return reviewResponse(row,upload);
  const summary=JSON.parse(row.summary_json);let cursor=row.cursor,state=row.state;
  if(state==='scanned'){await resolveNames(summary,identity);state='resolved';}
  else{
   const obj=await env.REPLAY_BUCKET.get(upload.object_key);if(!obj||obj.size!==upload.bytes)throw new UploadError('recording_unavailable',404);
   const bytes=await boundedBytes(obj.body,MAX_UPLOAD),files=inspectZip(bytes);
   const meta=await zipJson(files.get('metadata.json'),65536),roster=await zipJson(files.get('players.json'),262144);
   if(meta.id?.toLowerCase()!==upload.recording_id||meta.chunks!==upload.chunk_count||meta.frames!==upload.frame_count||Object.keys(roster).length>1000)invalid();
   const end=Math.min(cursor+REVIEW_BATCH,meta.chunks);
   for(let i=cursor+1;i<=end;i++){
    const chunk=await zipJson(files.get('chunk_'+String(i).padStart(6,'0')+'.json'),2*1024*1024);
    if(chunk?.format!=='blr-compact-v1'||!Array.isArray(chunk.frames)||!chunk.frames.length||chunk.frames.length>1000)invalid();
    const prior=new Map();for(const f of chunk.frames)scanFrame(summary,f,roster,meta,prior);
   }
   cursor=end;
   if(cursor===meta.chunks){if(summary.frames!==meta.frames||Math.abs(summary.lastT-meta.duration)>1)invalid();finishCandidate(summary,meta,null,'end_of_recording');resetCandidate(summary);state='scanned';}
  }
  const data=JSON.stringify(summary);if(data.length>300000)throw new UploadError('review_too_large',413);
  await db.prepare('UPDATE replay_reviews SET revision=revision+1,cursor=?,state=?,summary_json=?,updated_at=? WHERE upload_id=? AND version=? AND revision=? AND EXISTS(SELECT 1 FROM publishers WHERE roblox_id=? AND active=1)').bind(cursor,state,data,Date.now(),id,REVIEW_VERSION,row.revision,identity.profile.id).run();
  row=await first(db,'SELECT * FROM replay_reviews WHERE upload_id=? AND version=?',[id,REVIEW_VERSION]);return reviewResponse(row,upload);
 }catch(e){if(e instanceof UploadError)return fail(e.message,e.status);if(e?.name==='TimeoutError'||e?.name==='AbortError')return fail('identity_lookup_unavailable',503);throw e;}
}


function publishEligibility(c,upload){
 if(!c||upload.recording_complete!==1||c.coverage!=='near_full_candidate'||c.reason!=='score_reset')return 'full_match_required';
 if(!Array.isArray(c.warnings)||c.warnings.some(w=>w!=='Some players left before final scoreboard'))return 'review_warnings';
 if(!Array.isArray(c.players)||c.players.length<2||c.players.length>24)return 'invalid_roster';
 const ids=new Set();
 for(const p of c.players){const id=p.identity?.id;if(typeof id!=='string'||!ROBLOX.test(id)||ids.has(id)||!['Home','Away'].includes(p.team)||p.counterReset)return 'unresolved_or_ambiguous_identity';ids.add(id);}
 if(!c.players.some(p=>p.team==='Home')||!c.players.some(p=>p.team==='Away'))return 'invalid_roster';
 return null;
}
async function publishCandidate(request,env,identity,id){
 if(request.headers.get('Origin')!==ORIGIN)return fail('invalid_origin',403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return fail('invalid_content_type',415);
 let input;try{input=JSON.parse(new TextDecoder().decode(await boundedBytes(request.body,1024)));}catch{return fail('invalid_body',400);}
 if(input?.confirm!==true||!Number.isInteger(input.candidate)||input.candidate<0||input.candidate>=16||!MODES.has(input.mode))return fail('invalid_publication',400);
 const db=env.MATCH_DB,actor=identity.profile.id,upload=await first(db,"SELECT * FROM replay_uploads WHERE id=? AND publisher_id=? AND state='ready'",[id,actor]);
 if(!upload)return fail('not_found',404);
 const review=await first(db,"SELECT * FROM replay_reviews WHERE upload_id=? AND version=? AND state='resolved'",[id,REVIEW_VERSION]);
 if(!review)return fail('review_required',409);
 const c=JSON.parse(review.summary_json).candidates[input.candidate],blocked=publishEligibility(c,upload);
 if(blocked)return fail(blocked,409);
 const existing=await first(db,'SELECT id,status FROM matches WHERE review_upload_id=? AND review_candidate=?',[id,input.candidate]);
 if(existing)return response({error:'already_published',matchId:existing.id,status:existing.status},409);
 const match=crypto.randomUUID(),now=Date.now(),start=upload.recorded_at+Math.round(c.start.t*1000),duration=Math.round((c.resetTime-c.start.t)*1000);
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(duration)||duration<=0)return fail('invalid_match_boundary',409);
 const ids=c.players.map(p=>p.identity.id);
 const jobId=normalizeJobId(upload.server_job_id);
 const duplicate=duplicateRoundQuery({placeId:upload.place_id,jobId,start,duration,home:c.end.home,away:c.end.away,ids});
 // Recheck inside the atomic insert to guard concurrent uploads.
 const batch=[db.prepare("INSERT INTO matches(id,source_match_id,fingerprint,publisher_id,mode,place_id,server_job_id,started_at,duration_ms,home_score,away_score,complete,status,evidence,created_at,published_at,review_upload_id,review_candidate,coverage) SELECT ?,?,?,?,?,?,?,?,?,?,?,1,'published','recorded',?,?,?,?,'near_full_candidate' WHERE EXISTS(SELECT 1 FROM publishers WHERE roblox_id=? AND active=1) AND NOT EXISTS("+duplicate.sql+") ON CONFLICT DO NOTHING").bind(match,id+':'+input.candidate,'review:'+id+':'+input.candidate,actor,input.mode,upload.place_id,jobId,start,duration,c.end.home,c.end.away,now,now,id,input.candidate,actor,...duplicate.params)];
 const participants=c.players.map(p=>({id:p.identity.id,name:p.identity.username,team:p.team.toLowerCase(),quality:p.atLastSnapshot?'final_observed':'left_early',goals:p.counters?.Goals??null,assists:p.counters?.Assists??null,saves:p.counters?.Saves??null,steals:p.counters?.Steals??null,points:p.counters?.Points??null,styles:[...new Set(p.styles||[])].filter(x=>typeof x==='string'&&x.length>0&&x.length<=80).slice(0,32)}));
 const payload=JSON.stringify(participants);
 batch.push(db.prepare("INSERT INTO players(roblox_id,username,display_name,updated_at) SELECT json_extract(value,'$.id'),json_extract(value,'$.name'),NULL,? FROM json_each(?) WHERE EXISTS(SELECT 1 FROM matches WHERE id=?) ON CONFLICT(roblox_id) DO UPDATE SET username=excluded.username,updated_at=excluded.updated_at").bind(now,payload,match));
 batch.push(db.prepare("INSERT INTO match_players(match_id,roblox_id,team,goals,assists,saves,steals,points,stats_quality) SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.team'),json_extract(value,'$.goals'),json_extract(value,'$.assists'),json_extract(value,'$.saves'),json_extract(value,'$.steals'),json_extract(value,'$.points'),json_extract(value,'$.quality') FROM json_each(?) WHERE EXISTS(SELECT 1 FROM matches WHERE id=?)").bind(match,payload,match));
 batch.push(db.prepare("INSERT INTO match_styles(match_id,roblox_id,style) SELECT ?,json_extract(p.value,'$.id'),st.value FROM json_each(?) p JOIN json_each(p.value,'$.styles') st WHERE EXISTS(SELECT 1 FROM matches WHERE id=?)").bind(match,payload,match));
 batch.push(db.prepare("INSERT INTO publisher_audit(actor_id,action,target_id,created_at) SELECT ?,'match_publish',?,? WHERE EXISTS(SELECT 1 FROM matches WHERE id=?)").bind(actor,match,now,match));
 const results=await db.batch(batch);
 if(results[0].meta.changes!==1){
  const duplicateMatch=await first(db,duplicate.sql+" AND m.status='published' ORDER BY m.started_at LIMIT 1",duplicate.params);
  if(duplicateMatch)return response({error:'possible_duplicate',matchId:duplicateMatch.id},409);
  return fail('possible_duplicate_or_access_revoked',409);
 }
 return response({matchId:match,status:'published',replayPublic:false},201);
}
async function hideMatch(request,env,identity,id){
 if(request.headers.get('Origin')!==ORIGIN)return fail('invalid_origin',403);
 const db=env.MATCH_DB,actor=identity.profile.id,now=Date.now();
 const results=await db.batch([
  db.prepare("UPDATE matches SET status='hidden' WHERE id=? AND status='published' AND (publisher_id=? OR EXISTS(SELECT 1 FROM publishers WHERE roblox_id=? AND active=1 AND role='admin')) AND EXISTS(SELECT 1 FROM publishers WHERE roblox_id=? AND active=1)").bind(id,actor,actor,actor),
  db.prepare("INSERT INTO publisher_audit(actor_id,action,target_id,created_at) SELECT ?,'match_hide',?,? WHERE changes()=1").bind(actor,id,now)
 ]);
 return results[0].meta.changes===1?response({ok:true}):fail('not_found',404);
}


// Explicit opt-in: serve the full original single-candidate recording via Worker.
async function setReplaySharing(request,env,identity,id){
 if(request.headers.get('Origin')!==ORIGIN)return fail('invalid_origin',403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return fail('invalid_content_type',415);
 let body;try{body=JSON.parse(new TextDecoder().decode(await boundedBytes(request.body,1024)));}catch{return fail('invalid_body',400);}
 if(typeof body?.enabled!=='boolean'||body.enabled&&body.confirmFullRecording!==true)return fail('invalid_sharing_confirmation',400);
 const db=env.MATCH_DB,actor=identity.profile.id,now=Date.now();
 const m=await first(db,"SELECT m.id,m.publisher_id,m.review_upload_id,m.review_candidate,u.object_key,u.sha256,u.bytes,u.recorder_version,u.state AS upload_state,r.summary_json FROM matches m JOIN replay_uploads u ON u.id=m.review_upload_id JOIN replay_reviews r ON r.upload_id=u.id AND r.version=? AND r.state='resolved' WHERE m.id=? AND m.publisher_id=? AND m.status='published' AND u.publisher_id=m.publisher_id",[REVIEW_VERSION,id,actor]);
 if(!m)return fail('not_found',404);
 if(body.enabled){
  const summary=JSON.parse(m.summary_json);
  if(m.upload_state!=='ready'||summary.candidates.length!==1||m.review_candidate!==0)return fail('single_match_recording_required',409);
  const obj=await env.REPLAY_BUCKET.head(m.object_key);if(!obj||obj.size!==m.bytes)return fail('recording_unavailable',404);
  const sql="INSERT INTO replays(id,match_id,uploader_id,object_key,sha256,bytes,recorder_version,state,created_at) SELECT ?,?,?,?,?,?,?,'ready',? WHERE EXISTS(SELECT 1 FROM matches m JOIN publishers p ON p.roblox_id=m.publisher_id JOIN replay_uploads u ON u.id=m.review_upload_id WHERE m.id=? AND m.publisher_id=? AND m.status='published' AND p.active=1 AND u.state='ready' AND u.object_key=?) ON CONFLICT(id) DO UPDATE SET state='ready' WHERE replays.match_id=excluded.match_id AND replays.uploader_id=excluded.uploader_id AND replays.object_key=excluded.object_key AND replays.state!='ready'";
  const results=await db.batch([
   db.prepare(sql).bind(m.review_upload_id,id,actor,m.object_key,m.sha256,m.bytes,m.recorder_version,now,id,actor,m.object_key),
   db.prepare("INSERT INTO publisher_audit(actor_id,action,target_id,created_at) SELECT ?,'replay_share',?,? WHERE changes()=1").bind(actor,id,now)
  ]);
  if(results[0].meta.changes!==1){const existing=await first(db,"SELECT r.id FROM replays r JOIN matches m ON m.id=r.match_id JOIN publishers p ON p.roblox_id=m.publisher_id WHERE r.match_id=? AND r.uploader_id=? AND r.state='ready' AND m.status='published' AND p.active=1",[id,actor]);if(!existing)return fail('sharing_conflict',409);}
 }else{
  await db.batch([
   db.prepare("UPDATE replays SET state='rejected' WHERE match_id=? AND uploader_id=? AND state='ready' AND EXISTS(SELECT 1 FROM publishers WHERE roblox_id=? AND active=1)").bind(id,actor,actor),
   db.prepare("INSERT INTO publisher_audit(actor_id,action,target_id,created_at) SELECT ?,'replay_unshare',?,? WHERE changes()=1").bind(actor,id,now)
  ]);
 }
 return response({ok:true,enabled:body.enabled});
}

async function publisherRoute(request,env,url,parts){
 const identity=await publisherIdentity(request,env);
 if(parts.length===2&&parts[1]==='me'&&request.method==='GET'){
  return response({authenticated:!!identity,profile:identity?.profile||null,role:identity?.permission?.role||null,dailyLimit:identity?.permission?.daily_limit||null,uploadEnabled:!!identity?.permission,publishingEnabled:!!identity?.permission});
 }
 if(!identity)return fail('sign_in_required',401);
 if(!identity.permission)return fail('publisher_access_required',403);
 if(parts.length===4&&parts[1]==='matches'&&ID.test(parts[2])&&parts[3]==='replay-sharing'&&request.method==='POST')return setReplaySharing(request,env,identity,parts[2]);
 if(parts.length===4&&parts[1]==='uploads'&&ID.test(parts[2])&&parts[3]==='publish'&&request.method==='POST')return publishCandidate(request,env,identity,parts[2]);
 if(parts.length===4&&parts[1]==='matches'&&ID.test(parts[2])&&parts[3]==='hide'&&request.method==='POST')return hideMatch(request,env,identity,parts[2]);
 if(parts.length===4&&parts[1]==='uploads'&&ID.test(parts[2])&&parts[3]==='review')return reviewRoute(request,env,identity,parts[2]);
 if(parts.length===4&&parts[1]==='uploads'&&ID.test(parts[2])&&parts[3]==='file'&&request.method==='GET'){
  const upload=await first(env.MATCH_DB,"SELECT object_key,recording_id FROM replay_uploads WHERE id=? AND publisher_id=? AND state='ready'",[parts[2],identity.profile.id]);
  if(!upload)return fail('not_found',404);
  const obj=await env.REPLAY_BUCKET.get(upload.object_key);if(!obj)return fail('not_found',404);
  return new Response(obj.body,{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="blr-private-replay.zip"','Content-Length':String(obj.size),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}});
 }
 if(parts.length===2&&parts[1]==='uploads'){
  if(request.method==='POST')return stageUpload(request,env,identity);
  if(request.method==='GET'){const p=page(url),items=await rows(env.MATCH_DB,'SELECT id,bytes,recording_id,recorded_at,frame_count,duration_ms,recorder_version,recording_complete,state,created_at FROM replay_uploads WHERE publisher_id=? ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?',[identity.profile.id,p.limit+1,p.offset]);return response(paginated(items,p));}
 }

 if(request.method==='GET'&&parts.length===2&&parts[1]==='matches'){
  const p=page(url),items=await rows(env.MATCH_DB,"SELECT m.id,m.mode,m.started_at,m.duration_ms,m.home_score,m.away_score,m.status,m.complete,m.created_at,m.published_at,EXISTS(SELECT 1 FROM replays r WHERE r.match_id=m.id AND r.state='ready') AS replay_shared FROM matches m WHERE m.publisher_id=? ORDER BY m.created_at DESC,m.id DESC LIMIT ? OFFSET ?",[identity.profile.id,p.limit+1,p.offset]);
  return response(paginated(items,p));
 }
 if(parts[1]==='permissions'){
  if(identity.permission.role!=='admin')return fail('admin_access_required',403);
  if(request.method==='GET'&&parts.length===2){
   const p=page(url);
   return response(paginated(await rows(env.MATCH_DB,'SELECT roblox_id,role,active,daily_limit,granted_at FROM publishers ORDER BY granted_at DESC,roblox_id LIMIT ? OFFSET ?',[p.limit+1,p.offset]),p));
  }
  // Admins can grant/revoke publisher access, but cannot create or modify admins.
  // A bootstrap admin must be established explicitly by the database operator.
  if(request.method==='POST'&&parts.length===2){
   if(request.headers.get('Origin')!==ORIGIN)return fail('invalid_origin',403);
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return fail('invalid_content_type',415);
   if(Number(request.headers.get('Content-Length')||0)>1024)return fail('too_large',413);
   let body;try{const reader=request.body?.getReader();if(!reader)return fail('invalid_body',400);let total=0;const chunks=[];for(;;){const x=await reader.read();if(x.done)break;total+=x.value.byteLength;if(total>1024){await reader.cancel();return fail('too_large',413);}chunks.push(x.value);}const data=new Uint8Array(total);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.byteLength;}body=JSON.parse(new TextDecoder().decode(data));}catch{return fail('invalid_body',400);}
   const id=body?.robloxId,active=body?.active,limit=body?.dailyLimit??10;
   if(typeof id!=='string'||!ROBLOX.test(id)||typeof active!=='boolean'||!Number.isInteger(limit)||limit<1||limit>1000)return fail('invalid_permission',400);
   const existing=await first(env.MATCH_DB,'SELECT role FROM publishers WHERE roblox_id=?',[id]);
   if(existing?.role==='admin')return fail('admin_protected',403);
   const actor=identity.profile.id,now=Date.now(),db=env.MATCH_DB;
   // Role guard inside the write prevents a concurrent admin promotion being overwritten.
   await db.batch([
    db.prepare("INSERT INTO publishers(roblox_id,role,active,daily_limit,granted_at,granted_by) VALUES(?,'publisher',?,?,?,?) ON CONFLICT(roblox_id) DO UPDATE SET active=excluded.active,daily_limit=excluded.daily_limit,granted_at=excluded.granted_at,granted_by=excluded.granted_by WHERE publishers.role='publisher'").bind(id,active?1:0,limit,now,actor),
    db.prepare('INSERT INTO publisher_audit(actor_id,action,target_id,created_at) VALUES(?,?,?,?)').bind(actor,active?'publisher_grant':'publisher_revoke',id,now)
   ]);
   return response({ok:true});
  }
 }
 return fail('publishing_not_enabled',405);
}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname.replace(/\/$/,'');
 if(path!==PREFIX&&!path.startsWith(PREFIX+'/'))return fail('not_found',404);
 if(!env.MATCH_DB||!env.REPLAY_BUCKET)return fail('unavailable',503);
 const db=env.MATCH_DB,parts=path.slice(PREFIX.length).split('/').filter(Boolean);
 try{
  if(parts[0]==='publisher')return await publisherRoute(request,env,url,parts);
  if(request.method!=='GET')return fail('publishing_not_enabled',405);
  if(parts.length===1&&parts[0]==='health'){
   const version=await first(db,'SELECT MAX(version) AS version FROM schema_migrations');
   return response({status:'ok',schemaVersion:version?.version,publishingEnabled:true});
  }
  // Feature paused: retain ranking implementation for later activation.
  const leaderboardsEnabled=false;
  if(parts.length===1&&parts[0]==='leaderboard'&&!leaderboardsEnabled)return fail('not_found',404);
  if(parts.length===1&&parts[0]==='leaderboard'){
   const p=page(url),mode=modeFilter(url);
   if(!mode)return fail('mode_required',400);
   const metric=url.searchParams.get('metric')||'saves';
   const metrics={saves:'mp.saves',goals:'mp.goals',assists:'mp.assists',steals:'mp.steals',points:'mp.points',wins:"CASE WHEN (mp.team='home' AND m.home_score>m.away_score) OR (mp.team='away' AND m.away_score>m.home_score) THEN 1 WHEN mp.team IN ('home','away') THEN 0 END"};
   if(!Object.hasOwn(metrics,metric))return fail('invalid_metric',400);
   const minRaw=url.searchParams.get('minMatches')||'1';if(!/^\d{1,3}$/.test(minRaw)||Number(minRaw)<1||Number(minRaw)>100)return fail('invalid_min_matches',400);
   const min=Number(minRaw),expr=metrics[metric];
   const sql="WITH totals AS (SELECT mp.roblox_id,p.username,SUM("+expr+") AS total,COUNT("+expr+") AS known_matches,COUNT(*) AS observed_matches FROM match_players mp JOIN matches m ON m.id=mp.match_id JOIN players p ON p.roblox_id=mp.roblox_id WHERE m.status='published' AND m.mode=? AND mp.stats_quality='final_observed' GROUP BY mp.roblox_id,p.username HAVING COUNT("+expr+")>=CAST(? AS INTEGER)), ranked AS (SELECT *,RANK() OVER(ORDER BY total DESC) AS rank FROM totals) SELECT * FROM ranked ORDER BY rank,known_matches DESC,roblox_id LIMIT ? OFFSET ?";
   return response({...paginated(await rows(db,sql,[mode,min,p.limit+1,p.offset]),p),mode,metric,minMatches:min,scope:'published_final_observed'});
  }
  if(parts[0]==='matches'){
   if(parts.length===1){
    const p=page(url),mode=modeFilter(url),params=[];
    let where="m.status='published'";
    if(mode){where+=' AND m.mode=?';params.push(mode);}
    return response(paginated(await rows(db,'SELECT '+PUBLIC_MATCH_FIELDS+' FROM matches m WHERE '+where+' ORDER BY m.started_at DESC,m.id DESC LIMIT ? OFFSET ?',[...params,p.limit+1,p.offset]),p));
   }
   const id=parts[1];if(!ID.test(id))return fail('invalid_id',400);
   if(parts.length===2){
    const match=await first(db,'SELECT '+PUBLIC_MATCH_FIELDS+" FROM matches m WHERE m.id=? AND m.status='published'",[id]);if(!match)return fail('not_found',404);
    const [players,styles,replays]=await Promise.all([
     rows(db,'SELECT mp.roblox_id,p.username,p.display_name,mp.team,mp.position,mp.played_ms,mp.goals,mp.assists,mp.saves,mp.steals,mp.ankle_breaks,mp.points,mp.rating,mp.rating_version,mp.stats_quality FROM match_players mp JOIN players p ON p.roblox_id=mp.roblox_id WHERE mp.match_id=? ORDER BY mp.team,mp.points DESC,mp.roblox_id',[id]),
     rows(db,'SELECT roblox_id,style,played_ms FROM match_styles WHERE match_id=? ORDER BY roblox_id,played_ms DESC',[id]),
     rows(db,"SELECT r.id,r.bytes,r.recorder_version FROM replays r JOIN matches m ON m.id=r.match_id JOIN publishers p ON p.roblox_id=m.publisher_id WHERE r.match_id=? AND r.state='ready' AND m.status='published' AND p.active=1 ORDER BY r.created_at",[id])
    ]);
    return response({match,players,styles,replays});
   }
   if(parts.length===3&&parts[2]==='events'){
    const p=page(url),match=await first(db,"SELECT id FROM matches WHERE id=? AND status='published'",[id]);if(!match)return fail('not_found',404);
    return response(paginated(await rows(db,'SELECT seq,at_ms,kind,roblox_id,team FROM match_events WHERE match_id=? ORDER BY seq LIMIT ? OFFSET ?',[id,p.limit+1,p.offset]),p));
   }
   if(parts.length===4&&parts[2]==='replays'&&ID.test(parts[3])){
    const rec=await first(db,"SELECT r.object_key FROM replays r JOIN matches m ON m.id=r.match_id JOIN publishers p ON p.roblox_id=m.publisher_id WHERE r.id=? AND m.id=? AND r.state='ready' AND m.status='published' AND p.active=1",[parts[3],id]);if(!rec)return fail('not_found',404);
    const obj=await env.REPLAY_BUCKET.get(rec.object_key);if(!obj)return fail('not_found',404);
    return new Response(obj.body,{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="blr-replay.zip"','Content-Length':String(obj.size),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
   }
  }
  if(parts[0]==='players'){
   if(parts.length===1){
    const p=page(url),q=(url.searchParams.get('q')||'').trim();if(q.length>50)return fail('invalid_query',400);
    const like=q.replace(/[\\%_]/g,x=>'\\'+x)+'%';
    const params=q?[like,like,q]:[];
    const where=q?" AND (p.username LIKE ? ESCAPE '\\' OR p.display_name LIKE ? ESCAPE '\\' OR p.roblox_id=?)":"";
    return response(paginated(await rows(db,"SELECT p.roblox_id,p.username,p.display_name FROM players p WHERE EXISTS(SELECT 1 FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.roblox_id=p.roblox_id AND m.status='published')"+where+' ORDER BY p.username,p.roblox_id LIMIT ? OFFSET ?',[...params,p.limit+1,p.offset]),p));
   }
   const id=parts[1];if(!ROBLOX.test(id))return fail('invalid_id',400);
   const player=await first(db,"SELECT p.roblox_id,p.username,p.display_name FROM players p WHERE p.roblox_id=? AND EXISTS(SELECT 1 FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.roblox_id=p.roblox_id AND m.status='published')",[id]);
   if(!player)return fail('not_found',404);
   if(parts.length===2){
    // Keep game modes separate; null values mean unknown, not zero.
    const stats=await rows(db,"SELECT m.mode,COUNT(*) AS matches,SUM(CASE WHEN mp.stats_quality!='final_observed' THEN NULL WHEN (mp.team='home' AND m.home_score>m.away_score) OR (mp.team='away' AND m.away_score>m.home_score) THEN 1 WHEN mp.team IN ('home','away') THEN 0 END) AS wins,COUNT(CASE WHEN mp.team IN ('home','away') AND mp.stats_quality='final_observed' THEN 1 END) AS known_results,SUM(CASE WHEN mp.stats_quality='final_observed' THEN mp.goals END) AS goals,COUNT(CASE WHEN mp.stats_quality='final_observed' THEN mp.goals END) AS known_goals,SUM(CASE WHEN mp.stats_quality='final_observed' THEN mp.assists END) AS assists,COUNT(CASE WHEN mp.stats_quality='final_observed' THEN mp.assists END) AS known_assists,SUM(CASE WHEN mp.stats_quality='final_observed' THEN mp.saves END) AS saves,COUNT(CASE WHEN mp.stats_quality='final_observed' THEN mp.saves END) AS known_saves,SUM(CASE WHEN mp.stats_quality='final_observed' THEN mp.steals END) AS steals,COUNT(CASE WHEN mp.stats_quality='final_observed' THEN mp.steals END) AS known_steals FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.roblox_id=? AND m.status='published' GROUP BY m.mode ORDER BY m.mode",[id]);
    const records=await rows(db,"WITH base AS (SELECT m.id,m.mode,m.started_at,mp.goals,mp.assists,mp.saves,mp.steals,mp.points FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.roblox_id=? AND m.status='published' AND mp.stats_quality='final_observed'), metrics(metric) AS (VALUES ('goals'),('assists'),('saves'),('steals'),('points')), values_by_metric AS (SELECT id,mode,started_at,metric,CASE metric WHEN 'goals' THEN goals WHEN 'assists' THEN assists WHEN 'saves' THEN saves WHEN 'steals' THEN steals ELSE points END AS value FROM base CROSS JOIN metrics), ranked AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY mode,metric ORDER BY value DESC,started_at DESC,id DESC) AS rn FROM values_by_metric WHERE value IS NOT NULL) SELECT id,mode,metric,value FROM ranked WHERE rn=1 ORDER BY mode,metric",[id]);
    return response({player,stats,records});
   }
   if(parts.length===3&&parts[2]==='matches'){
    const p=page(url),mode=modeFilter(url),sort=url.searchParams.get('sort')||'recent';
    const sorts={recent:'m.started_at DESC',saves:"CASE WHEN mp.stats_quality='final_observed' THEN mp.saves END DESC NULLS LAST",goals:"CASE WHEN mp.stats_quality='final_observed' THEN mp.goals END DESC NULLS LAST",assists:"CASE WHEN mp.stats_quality='final_observed' THEN mp.assists END DESC NULLS LAST"};
    if(!Object.hasOwn(sorts,sort))return fail('invalid_sort',400);
    const items=await rows(db,'SELECT '+PUBLIC_MATCH_FIELDS+",mp.team,mp.position,mp.goals,mp.assists,mp.saves,mp.steals,mp.points,mp.rating,mp.rating_version,mp.stats_quality,(SELECT json_group_array(ms.style) FROM match_styles ms WHERE ms.match_id=m.id AND ms.roblox_id=mp.roblox_id) AS styles_json,(SELECT r.id FROM replays r JOIN publishers p ON p.roblox_id=m.publisher_id WHERE r.match_id=m.id AND r.state='ready' AND p.active=1 ORDER BY r.created_at LIMIT 1) AS replay_id FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.roblox_id=? AND m.status='published'"+(mode?' AND m.mode=?':'')+' ORDER BY '+sorts[sort]+',m.started_at DESC,m.id DESC LIMIT ? OFFSET ?',[id,...(mode?[mode]:[]),p.limit+1,p.offset]);
    return response(paginated(items.map(({styles_json,...m})=>({...m,styles:JSON.parse(styles_json||'[]')})),p));
   }
  }
  return fail('not_found',404);
 }catch(e){if(e instanceof RangeError)return fail('invalid_filter',400);console.error('match archive',e?.message);return fail('unavailable',503);}
}};
