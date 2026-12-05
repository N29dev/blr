// Match archive v1: public read API only. All publishing is disabled until
// Roblox session verification and the trusted publisher ingestion pipeline are implemented.
const PREFIX='/api/match-archive';
const MODES=new Set(['main','pro','8v8','customs','competitive','og','unknown']);
const ID=/^[A-Za-z0-9_-]{1,80}$/;
const ROBLOX=/^[0-9]{1,20}$/;
const PUBLIC_MATCH_FIELDS='m.id,m.mode,m.game_version,m.started_at,m.duration_ms,m.home_score,m.away_score,m.evidence,m.published_at';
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
async function publisherRoute(request,env,url,parts){
 const identity=await publisherIdentity(request,env);
 if(parts.length===2&&parts[1]==='me'&&request.method==='GET'){
  return response({authenticated:!!identity,profile:identity?.profile||null,role:identity?.permission?.role||null,dailyLimit:identity?.permission?.daily_limit||null,publishingEnabled:false});
 }
 if(!identity)return fail('sign_in_required',401);
 if(!identity.permission)return fail('publisher_access_required',403);
 if(request.method==='GET'&&parts.length===2&&parts[1]==='matches'){
  const p=page(url),items=await rows(env.MATCH_DB,'SELECT id,mode,started_at,duration_ms,home_score,away_score,status,complete,created_at,published_at FROM matches WHERE publisher_id=? ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?',[identity.profile.id,p.limit+1,p.offset]);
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
   return response({status:'ok',schemaVersion:version?.version,publishingEnabled:false});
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
     rows(db,'SELECT mp.roblox_id,p.username,p.display_name,mp.team,mp.position,mp.played_ms,mp.goals,mp.assists,mp.saves,mp.steals,mp.ankle_breaks,mp.points,mp.rating,mp.rating_version FROM match_players mp JOIN players p ON p.roblox_id=mp.roblox_id WHERE mp.match_id=? ORDER BY mp.team,mp.points DESC,mp.roblox_id',[id]),
     rows(db,'SELECT roblox_id,style,played_ms FROM match_styles WHERE match_id=? ORDER BY roblox_id,played_ms DESC',[id]),
     rows(db,"SELECT id,bytes,recorder_version FROM replays WHERE match_id=? AND state='ready' ORDER BY created_at",[id])
    ]);
    return response({match,players,styles,replays});
   }
   if(parts.length===3&&parts[2]==='events'){
    const p=page(url),match=await first(db,"SELECT id FROM matches WHERE id=? AND status='published'",[id]);if(!match)return fail('not_found',404);
    return response(paginated(await rows(db,'SELECT seq,at_ms,kind,roblox_id,team FROM match_events WHERE match_id=? ORDER BY seq LIMIT ? OFFSET ?',[id,p.limit+1,p.offset]),p));
   }
   if(parts.length===4&&parts[2]==='replays'&&ID.test(parts[3])){
    const rec=await first(db,"SELECT r.object_key FROM replays r JOIN matches m ON m.id=r.match_id WHERE r.id=? AND m.id=? AND r.state='ready' AND m.status='published'",[parts[3],id]);if(!rec)return fail('not_found',404);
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
    const stats=await rows(db,"SELECT m.mode,COUNT(*) AS matches,SUM(CASE WHEN (mp.team='home' AND m.home_score>m.away_score) OR (mp.team='away' AND m.away_score>m.home_score) THEN 1 WHEN mp.team IN ('home','away') THEN 0 END) AS wins,COUNT(CASE WHEN mp.team IN ('home','away') THEN 1 END) AS known_results,SUM(mp.goals) AS goals,COUNT(mp.goals) AS known_goals,SUM(mp.assists) AS assists,COUNT(mp.assists) AS known_assists,SUM(mp.saves) AS saves,COUNT(mp.saves) AS known_saves,SUM(mp.steals) AS steals,COUNT(mp.steals) AS known_steals FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.roblox_id=? AND m.status='published' GROUP BY m.mode ORDER BY m.mode",[id]);
    return response({player,stats});
   }
   if(parts.length===3&&parts[2]==='matches'){
    const p=page(url),mode=modeFilter(url),sort=url.searchParams.get('sort')||'recent';
    const sorts={recent:'m.started_at DESC',saves:'mp.saves DESC NULLS LAST',goals:'mp.goals DESC NULLS LAST',assists:'mp.assists DESC NULLS LAST'};
    if(!Object.hasOwn(sorts,sort))return fail('invalid_sort',400);
    const items=await rows(db,'SELECT '+PUBLIC_MATCH_FIELDS+",mp.team,mp.position,mp.goals,mp.assists,mp.saves,mp.steals,mp.points,mp.rating,mp.rating_version FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.roblox_id=? AND m.status='published'"+(mode?' AND m.mode=?':'')+' ORDER BY '+sorts[sort]+',m.started_at DESC,m.id DESC LIMIT ? OFFSET ?',[id,...(mode?[mode]:[]),p.limit+1,p.offset]);
    return response(paginated(items,p));
   }
  }
  return fail('not_found',404);
 }catch(e){if(e instanceof RangeError)return fail('invalid_filter',400);console.error('match archive',e?.message);return fail('unavailable',503);}
}};
