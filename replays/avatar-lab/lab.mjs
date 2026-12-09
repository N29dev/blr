// SPDX-License-Identifier: GPL-3.0-only
// Separate experimental renderer. Uses RoAvatar-Renderer's documented public API.
// Static sprites and an isolated, same-origin animated R6 preview service.
const endpoint='https://glutony.scp343hey.workers.dev/api/replay/asset';
const version='https://esm.sh/roavatar-renderer@1.10.4?bundle&deps=three@0.185.1';
// Upstream's documented bundled base rig and compositing assets, pinned to its source revision.
const baseAssets='https://raw.githubusercontent.com/steinann/RoAvatar/5a055d2eef69c8fa232498729ff107372a4a4984/public/assets/';
function bundledAsset(input){try{const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);if(!u.href.startsWith(baseAssets)||u.search||u.hash)return null;const name=u.href.slice(baseAssets.length);return /^(RigR6\.rbxm|RigR15\.rbxm|rbxasset\/[A-Za-z0-9_./-]+\.(mesh|png))$/.test(name)&&!name.includes('..')?u.href:null}catch{return null}}
const validId=v=>typeof v==='string'&&/^[1-9][0-9]{0,15}$/.test(v)&&Number.isSafeInteger(Number(v));
const animatedMode=new URLSearchParams(location.search).get('animated')==='1'&&window.parent!==window;
const state={library:null,init:null,active:null,userId:null,queue:Promise.resolve(),cache:new Map(),objectUrls:new Map(),animated:new Map()};
const $=id=>document.getElementById(id);
const failures=[];const deniedAssets=new Set();let stage='Ready';const say=v=>{stage=v;const el=$('status');if(el)el.textContent=v;};
function note(v){failures.push(String(v).replace(/https:\/\/[a-z0-9-]+\.rbxcdn\.com\/[^\s]+/gi,'[Roblox CDN asset]').slice(0,400));if(failures.length>100)failures.shift();const el=$('diagnostics');if(el)el.textContent=failures.join('\n');}
window.addEventListener('unhandledrejection',e=>note('Promise: '+(e.reason?.message||e.reason)));
const deadline=(p,ms,what)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(what+' timed out')),ms);Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})});
function assetUrl(input,headers){
 const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;
 const url=new URL(raw,location.href),format=new Headers(headers||{}).get('Roblox-AssetFormat')||'';
 if(url.protocol!=='https:'||!(url.hostname==='avatar.roblox.com'||url.hostname==='assetdelivery.roblox.com'||/^[a-z0-9-]+\.rbxcdn\.com$/.test(url.hostname)))throw Error('Unsupported asset host');
 return endpoint+'?url='+encodeURIComponent(url.href)+'&format='+encodeURIComponent(format)+(url.hostname==='assetdelivery.roblox.com'&&state.userId?'&userId='+encodeURIComponent(state.userId):'');
}
// Shared website library: only explicitly approved, redistributable assets
// registered by the site maintainer. Never fill this manifest from replay input.
const libraryRoot=new URL('/replays/avatar-assets/',location.origin);
let libraryPromise=null;
function libraryRequest(input){
 try{const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;const u=new URL(raw,location.href);
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return null;
  if(u.hostname==='assetdelivery.roblox.com'&&/^\/v[12]\/asset\/?$/.test(u.pathname)&&validId(u.searchParams.get('id'))&&[...u.searchParams.keys()].every(k=>['id','version','contentRepresentationPriorityList'].includes(k))){
   u.searchParams.sort();return u;
  }
  if(/^[a-z0-9-]+\.rbxcdn\.com$/.test(u.hostname)&&!u.search)return u;
  return null;
 }catch{return null}
}
function libraryManifest(){
 if(!libraryPromise)libraryPromise=(async()=>{
  const entries=new Map(),files=new Set();
  try{
   const response=await fetch(new URL('manifest.json',libraryRoot),{credentials:'omit',signal:AbortSignal.timeout(5000)});
   if(!response.ok)return {entries,files};
   const data=await response.json();
   if(data.version!==1||!Array.isArray(data.entries)||data.entries.length>10000)return {entries,files};
   for(const row of data.entries){
    const u=libraryRequest(row?.request);
    if(!u||typeof row.format!=='string'||!/^([a-zA-Z0-9_,-]{0,120})$/.test(row.format)||typeof row.file!=='string'||!/^assets\/[a-f0-9]{64}\.(bin|mesh|rbxm|png|jpg|webp)$/.test(row.file))continue;
    const file=new URL(row.file,libraryRoot).href;
    entries.set(u.href+'|'+row.format,file);files.add(file);
   }
  }catch{}
  return {entries,files};
 })();
 return libraryPromise;
}
async function libraryEntry(input,headers){
 const library=await libraryManifest();
 try{
  const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  const u=new URL(raw,location.href);
  if(library.files.has(u.href))return {file:u.href,locationRequest:false};
  const request=libraryRequest(input),format=new Headers(headers||{}).get('Roblox-AssetFormat')||'';
  if(!request)return null;
  const file=library.entries.get(request.href+'|'+format);
  return file?{file,locationRequest:request.hostname==='assetdelivery.roblox.com'&&request.pathname.startsWith('/v2/')}:null;
 }catch{return null}
}
async function sharedAssetResponse(input,headers){
 const entry=await libraryEntry(input,headers);if(!entry)return null;
 try{
  const response=await fetch(entry.file,{method:entry.locationRequest?'HEAD':'GET',credentials:'omit',signal:AbortSignal.timeout(10000)});
  if(!response.ok||/text\/html/i.test(response.headers.get('Content-Type')||''))return null;
  if(entry.locationRequest)return new Response(JSON.stringify({locations:[{location:entry.file}]}),{headers:{'Content-Type':'application/json'}});
  return response;
 }catch{return null}
}
async function publicFetch(input,init={}){
 if(init.method&&init.method.toUpperCase()!=='GET')return new Response('Read-only renderer',{status:405});
 try{const stored=await sharedAssetResponse(input,init.headers);if(stored)return stored;const url=bundledAsset(input)||assetUrl(input,init.headers);const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(30000)});if(!r.ok){const detail=(await r.clone().text()).slice(0,280);if(r.status===403&&detail.includes('HTTP 401'))deniedAssets.add(String(input));note('HTTP '+r.status+' · '+String(input).slice(0,150)+' · '+detail);}return r;}
 catch(e){note('Asset transport: '+String(input).slice(0,150)+' · '+e.message);return new Response('Public asset unavailable',{status:502})}
}
async function imageFetch(input){
 const entry=await libraryEntry(input);const key=entry?.file||bundledAsset(input)||assetUrl(input);
 if(!state.objectUrls.has(key)){
  const response=await sharedAssetResponse(input)||await fetch(bundledAsset(input)||assetUrl(input),{credentials:'omit',signal:AbortSignal.timeout(30000)});
  if(!response.ok){note('Texture HTTP '+response.status+' · '+String(input).slice(0,150));throw Error('Texture unavailable: '+response.status);}
  const url=URL.createObjectURL(await response.blob());state.objectUrls.set(key,url);
  if(state.objectUrls.size>256){const oldest=state.objectUrls.keys().next().value;URL.revokeObjectURL(state.objectUrls.get(oldest));state.objectUrls.delete(oldest)}
 }
 return state.objectUrls.get(key);
}
async function initialize(){
 if(!state.init)state.init=(async()=>{
  say('Loading renderer dependency…');const lib=await deadline(import(version),30000,'Renderer download');
  const {FLAGS,RBXRenderer}=lib;
  // Static replay avatars never use animation tracks. Do not fetch the default animation set.
  if(Array.isArray(lib.AllAnimations))lib.AllAnimations.splice(0);
  // The initial description comparison also explicitly loads dance/tool/pose
  // tracks, independently of AllAnimations. Disable that routine in this
  // isolated, static-only renderer.
  if(typeof lib.HumanoidDescriptionWrapper?.prototype?._applyAnimations!=='function')throw Error('Static animation hook unavailable in pinned renderer');
  lib.HumanoidDescriptionWrapper.prototype._applyAnimations=async function(){return undefined};
  FLAGS.ONLINE_ASSETS=false;FLAGS.RIG_PATH=baseAssets;FLAGS.ASSETS_PATH=baseAssets+'rbxasset/';FLAGS.FETCH_FUNC=publicFetch;FLAGS.IMAGE_FUNC=imageFetch;
  FLAGS.INCLUDE_REQUEST_CREDENTIALS_OVERRIDE='omit';FLAGS.API_REQUEST_RETRY=false;
  FLAGS.ENABLE_API_CACHE=true;FLAGS.ENABLE_API_MESH_CACHE=true;FLAGS.ENABLE_API_RBX_CACHE=true;FLAGS.USE_WORKERS=false;FLAGS.GEAR_ENABLED=false;FLAGS.AUDIO_ENABLED=false;FLAGS.BEAMS_ENABLED=false;
  FLAGS.HIDE_LAYERED_CLOTHING=true;FLAGS.USE_POST_PROCESSING=false;FLAGS.ANIMATE_SKELETON=animatedMode;
  if(animatedMode){FLAGS.AVATAR_JOINT_UPGRADE=false;FLAGS.USE_ASSEMBLY=true;}
  FLAGS.PARTICLES_START_FULL=0;
  say('Initializing WebGL and R6 assets…');if(!await deadline(RBXRenderer.fullSetup(true,false,false),30000,'WebGL setup'))throw Error('WebGL2 unavailable');
  RBXRenderer.getRenderer().setPixelRatio(1);RBXRenderer.setRendererSize(256,256);RBXRenderer.setBackgroundTransparent(true);
  if(RBXRenderer.firstScene.shadowPlane)RBXRenderer.firstScene.shadowPlane.visible=false;
  RBXRenderer.firstScene.wellLitDirectionalLightIntensity*=2;
  state.library=lib;return lib;
 })().catch(e=>{state.init=null;throw e});
 return state.init;
}
async function renderAccount(id){
 deniedAssets.clear();
 if(!validId(id))throw Error('Invalid Roblox UserId');
 if(animatedMode&&state.animated.has(id))return {userId:id,omitted:state.animated.get(id).omitted};
 const hit=state.cache.get(id);if(!animatedMode&&hit&&Date.now()-hit.cachedAt<3600000){state.cache.delete(id);state.cache.set(id,hit);return hit}state.cache.delete(id);
 const {API,Authentication,OutfitModel,OutfitRenderer,RBXRenderer}=await initialize();
 if(state.active){state.active.destroy();state.active=null}
 state.userId=id;
 say('Loading outfit metadata for '+id+'…');const model=await deadline(API.Avatar.GetUserAvatarModel(Number(id)),20000,'Outfit lookup');
 if(!(model instanceof OutfitModel))throw Error('Public outfit unavailable (HTTP '+(model?.status||'unknown')+')');
 model.outfit.playerAvatarType='R6';
 // BLR supplies match jerseys. Never apply the account's personal classic
 // clothing or layered clothing to a replay outfit. Keep actual accessories,
 // face and body parts; jersey geometry is handled separately.
 const personalClothing=new Set([2,11,12,64,65,66,67,68,69,70,71,72]);
 for(const item of model.outfit.assets.slice())if(personalClothing.has(Number(item.assetType?.id)))model.outfit.removeAsset(item.id);
 const omitted=[];
 // Match the R6 description's accessory and classic clothing GetRBX calls.
 // Test the catalog models first, so a missing/removed catalog item does not
 // reject the whole HumanoidDescription. Body parts use different representation
 // headers and are left to the renderer.
 const optionalTypes=new Set([8,18,41,42,43,44,45,46,47]);
 const optional=model.outfit.assets.filter(a=>optionalTypes.has(Number(a.assetType?.id)));
 say('Checking '+optional.length+' optional outfit items…');
 for(let i=0;i<optional.length;i+=4){
  await Promise.all(optional.slice(i,i+4).map(async asset=>{
   const name=String(asset.name||asset.id).slice(0,100);
   try{
    const data=await deadline(API.Asset.GetRBX('rbxassetid://'+asset.id,undefined),32000,'Catalog item lookup');
    if(data&&typeof data.generateTree==='function')return;
    // The exact same asset lookup is cached by RoAvatar on success.
    // Failed items may be unavailable, moderated or temporarily inaccessible.
    throw Error('Catalog model unavailable'+(data?.status?' (HTTP '+data.status+')':''));
   }catch(e){model.outfit.removeAsset(asset.id);omitted.push(name);note('Omitted unavailable catalog item: '+name+' · '+e.message)}
  }));
 }
 // Retry only when a required render descendant fails. Never remove a base rig
 // instance: remove the public catalog override and let the R6 description
 // regenerate the corresponding default part. Each attempt has fresh signals.
 const compile=async()=>{
 say('Compiling R6 rig, clothing and accessories…');const outfit=new OutfitRenderer(new Authentication(),model.outfit);state.active=outfit;
 outfit.doCameraUpdateOnLoad=false;outfit.doCameraUpdate=false;outfit.deltaTimeMultiplier=0;
 // OutfitRenderer.onRenderSuccess additionally waits for a background, even
 // when no background was requested. For a transparent sprite, wait for the
 // rig's own description and render descendants instead.
 let connections=[];
 try{
  await deadline(new Promise((resolve,reject)=>{
   let outfitReady=false,settled=false;const failed=new Set();
   const scene=RBXRenderer.firstScene;
   const check=()=>{
    if(settled||!outfitReady||!outfit.currentRig)return;
    const descendants=new Set(outfit.currentRig.GetDescendants());
    for(const instance of failed){
     if(!descendants.has(instance)){failed.delete(instance);continue}
     let accessory=instance;
     while(accessory&&accessory!==outfit.currentRig&&accessory.className!=='Accessory')accessory=accessory.parent;
     if(!accessory||accessory===outfit.currentRig){settled=true;const name=String(instance?.Prop?.('Name')||'unknown instance');const error=Error('Essential mesh or texture failed: '+name);error.bodyPart=name;reject(error);return}
     const name=String(accessory.Prop?.('Name')||'Accessory').slice(0,100);
     omitted.push(name);note('Omitted unavailable accessory: '+name);
     for(const child of accessory.GetDescendants())failed.delete(child);
     failed.delete(accessory);accessory.Destroy();
    }
    if(scene.areInstancesCompiled(outfit.currentRig.GetDescendants())){settled=true;resolve()}
   };
   connections=[
    outfit.onSuccess.Connect(()=>{outfitReady=true;queueMicrotask(check)}),
    outfit.onError.Connect(kind=>{settled=true;reject(Error('R6 rig or outfit failed: '+kind))}),
    scene.compiledRenderDesc.Connect(()=>queueMicrotask(check)),
    scene.failedRenderDesc.Connect(instance=>{failed.add(instance);queueMicrotask(check)})
   ];
  }),90000,'Rig and mesh compilation');
 }finally{connections.forEach(c=>c.Disconnect())}
 return outfit;

 };
 const bodyTypes={'torso':27,'head':17,'left arm':29,'right arm':28,'left leg':30,'right leg':31};
 const clothes=new Set([2,11,12]);
 let outfit=null,lastError=null;
 for(let attempt=0;attempt<3;attempt++){
  try{outfit=await compile();break;}
  catch(e){
   lastError=e;
   if(state.active){state.active.destroy();state.active=null}
   if(!e.bodyPart||attempt===2)break;
   const part=e.bodyPart.toLowerCase(),type=bodyTypes[part];
   if(type===undefined)break;
   const assets=model.outfit.assets.slice();
   let drop=assets.filter(a=>Number(a.assetType?.id)===type||(part==='head'&&Number(a.assetType?.id)===79));
   if(!drop.length&&(part==='torso'||part.includes('arm')||part.includes('leg')))drop=assets.filter(a=>clothes.has(Number(a.assetType?.id)));
   if(!drop.length)break;
   for(const asset of drop){
    const name=String(asset.name||asset.id).slice(0,100);
    model.outfit.removeAsset(asset.id);omitted.push(name);
    note('Fallback for '+e.bodyPart+': omitted '+name+' (asset '+asset.id+')');
   }
   note('Retrying R6 compilation with standard body geometry or without unavailable classic clothing.');
  }
 }
 if(!outfit){if(deniedAssets.size)note(deniedAssets.size+' dependent asset request(s) denied');throw lastError||Error('R6 rig unavailable');}
 outfit.stopAnimating();
 if(animatedMode){
  try{
   const rig=outfit.currentRig,root=rig?.FindFirstChild('HumanoidRootPart'),joints=new Map();
   if(!root)throw Error('R6 root missing');
   for(const joint of rig.GetDescendants())if(joint.className==='Motor6D'&&joint.HasProperty('Transform')){
    const child=joint.Prop('Part1'),name=child?.Prop('Name');
    if(PARTS.includes(name))joints.set(name,joint);
   }
   if(PARTS.some(name=>!joints.has(name)))throw Error('R6 articulated joints unavailable');
   state.animated.set(id,{outfit,rig,root,joints,omitted,lastKey:null});
   state.active=null;
   return {userId:id,omitted};
  }catch(e){outfit.destroy();state.active=null;throw e}
 }
 say('Rendering cached camera views…');
 const scene=RBXRenderer.firstScene,root=outfit.currentRig?.FindFirstChild('HumanoidRootPart'),p=root?.Prop('Position');
 const cx=Number.isFinite(p?.X)?p.X:0,cy=Number.isFinite(p?.Y)?p.Y:3,cz=Number.isFinite(p?.Z)?p.Z:0;
 const camera=scene.camera;camera.fov=30;camera.near=.1;camera.far=150;camera.updateProjectionMatrix();
 const images=[],footRings=[];const distance=17,views=8,elevations=[0,30,45,60,90].map(v=>v*Math.PI/180);
 // Use the actual rig's leg bottoms, not the sprite's bounding box (which
 // may include oversized accessories). Keep the ring on the horizontal plane.
 const soles=['Left Leg','Right Leg'].map(name=>{
  const leg=outfit.currentRig?.FindFirstChild(name),pos=leg?.Prop('Position'),size=leg?.Prop('Size');
  return Number.isFinite(pos?.Y)&&Number.isFinite(size?.Y)&&size.Y>0?pos.Y-size.Y/2:null;
 }).filter(v=>v!==null&&Math.abs(v-cy)<8);
 const footY=soles.length?Math.min(...soles):cy-2.5;
 const ringRadius=2.15;
 // At the pole, define screen-up explicitly from the azimuth to keep the
 // overhead view oriented correctly instead of a degenerate lookAt basis.
 try{
  for(const elev of elevations)for(let i=0;i<views;i++){
   const angle=i*2*Math.PI/views,top=elev===Math.PI/2;
   camera.position.set(cx+(top?0:Math.sin(angle)*Math.cos(elev)*distance),cy+Math.sin(elev)*distance,cz+(top?0:Math.cos(angle)*Math.cos(elev)*distance));
   if(top)camera.up.set(-Math.sin(angle),0,-Math.cos(angle));else camera.up.set(0,1,0);
   camera.lookAt(cx,cy,cz);camera.updateMatrixWorld(true);
   RBXRenderer.renderScene(scene);
   images.push(RBXRenderer.getRenderer().domElement.toDataURL('image/png'));
   // Capture ring geometry in the same projection as the transparent sprite.
   const points=[];
   for(let j=0;j<40;j++){
    const t=j*2*Math.PI/40;
    const q=camera.position.clone().set(cx+ringRadius*Math.cos(t),footY,cz+ringRadius*Math.sin(t)).project(camera);
    points.push([(q.x+1)/2,(1-q.y)/2]);
   }
   footRings.push(points);
  }
 }finally{camera.up.set(0,1,0)}
 const result={userId:id,cachedAt:Date.now(),images,footRings,omitted,views,elevations,verticalSpan:2*distance*Math.tan(Math.PI/12)};
 state.cache.set(id,result);if(state.cache.size>24)state.cache.delete(state.cache.keys().next().value);
 return result;
}
function enqueue(id){const job=state.queue.then(()=>renderAccount(id));state.queue=job.catch(()=>{});return job}

// The replay passes only public account identifiers, recorded root transforms
// and locally sampled animation poses. No gameplay, network feed or input access.
const PARTS=['Torso','Head','Left Arm','Right Arm','Left Leg','Right Leg'];
const validVec=(v,n=3)=>Array.isArray(v)&&v.length>=n&&v.slice(0,n).every(x=>Number.isFinite(x)&&Math.abs(x)<=100000);
function poseCF(a,CFrame){
 if(!validVec(a,12))return new CFrame();
 const result=new CFrame(a[0],a[1],a[2]);result.fromRotationMatrix(...a.slice(3,12));
 // The pinned renderer applies C0 * inverse(C1 * Transform); Roblox
 // pose data uses C0 * Pose * inverse(C1). Invert the supplied pose.
 return result.inverse();
}
function refreshRig(row,cf,pose,CFrame,RBXRenderer){
 const key=JSON.stringify([cf,pose]);
 if(row.lastKey===key)return;
 const rootCF=CFrame.fromEulerAngles(cf[3]||0,cf[4]||0,cf[5]||0,'YXZ');
 rootCF.Position=cf.slice(0,3);
 row.root.setProperty('CFrame',rootCF);
 for(const [name,joint] of row.joints)joint.setProperty('Transform',poseCF(pose?.[name],CFrame));
 row.rig.preRender();
 RBXRenderer.addInstance(row.rig,row.outfit.auth,RBXRenderer.firstScene);
 row.lastKey=key;
}
const hiddenCF=[0,-50000,0,0,0,0];
function drawAnimated(rows,cam,width,height,fov){
 if(!animatedMode||!state.library||!Array.isArray(rows)||rows.length>32||!validVec(cam?.pos)||!validVec(cam?.forward)||!validVec(cam?.up)||!Number.isFinite(fov)||fov<1||fov>150)return null;
 const {CFrame,RBXRenderer}=state.library,scene=RBXRenderer.firstScene;
 const active=new Map();
 for(const row of rows)if(validId(row.uid)&&validVec(row.cf,6)&&state.animated.has(row.uid)&&!active.has(row.uid))active.set(row.uid,row);
 const rendered=[];
 for(const [id,row] of state.animated){
  const input=active.get(id);
  try{refreshRig(row,input?.cf||hiddenCF,input?.pose||null,CFrame,RBXRenderer);if(input)rendered.push(id)}
  catch(e){note('Animated rig '+id+': '+e.message);row.outfit.destroy();state.animated.delete(id);}
 }
 // A partially compiled outfit must not appear in the middle of the pitch.
 const pending=state.active?.currentRig,root=pending?.FindFirstChild('HumanoidRootPart');
 if(root){root.setProperty('CFrame',new CFrame(...hiddenCF.slice(0,3)));pending.preRender();RBXRenderer.addInstance(pending,state.active.auth,scene);}
 if(!rendered.length)return null;
 const w=Math.max(1,Math.min(1600,Math.round(width))),h=Math.max(1,Math.min(1000,Math.round(height)));
 if(RBXRenderer.resolution[0]!==w||RBXRenderer.resolution[1]!==h)RBXRenderer.setRendererSize(w,h);
 const camera=scene.camera;camera.fov=fov;camera.near=.5;camera.far=10000;
 camera.position.set(...cam.pos);camera.up.set(...cam.up);camera.lookAt(...cam.pos.map((x,i)=>x+cam.forward[i]));camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 RBXRenderer.renderScene(scene);
 return {canvas:RBXRenderer.getRenderer().domElement,rendered};
}
if(animatedMode){
 window.BLRAnimatedOutfits=Object.freeze({
  async load(id){if(!validId(id))throw Error('Invalid public account ID');if(state.animated.size>=32&&!state.animated.has(id))throw Error('Animated roster limit');return enqueue(id);},
  render:drawAnimated,
  retain(ids){const allowed=new Set(ids);for(const [id,row] of state.animated)if(!allowed.has(id)){row.outfit.destroy();state.animated.delete(id);}},
 });
}
function show(result){
 let elevation=2,direction=4;
 const levels=document.createElement('div'),directions=document.createElement('div');
 levels.className=directions.className='view-group';
 levels.setAttribute('aria-label','Elevation');directions.setAttribute('aria-label','Horizontal direction');
 const refresh=()=>{
  $('preview').src=result.images[elevation*result.views+direction];
  [...levels.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===elevation)));
  [...directions.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===direction)));
 };
 result.elevations.forEach((rad,i)=>{const b=document.createElement('button');b.type='button';b.textContent=Math.round(rad*180/Math.PI)+'°';b.onclick=()=>{elevation=i;refresh()};levels.append(b)});
 for(let i=0;i<result.views;i++){const b=document.createElement('button');b.type='button';b.textContent=(i*360/result.views)+'°';b.onclick=()=>{direction=i;refresh()};directions.append(b)}
 const label=text=>{const el=document.createElement('small');el.textContent=text;return el};
 $('views').replaceChildren(label('Elevation · 0° level / 90° overhead'),levels,label('Horizontal direction'),directions);refresh();
 $('status').textContent='Rendered static R6 · '+result.userId+' · '+result.images.length+' cached views.'+(result.omitted?.length?' Partial outfit: '+result.omitted.join(', ')+' unavailable.':'');
}
$('load').onclick=async()=>{const id=$('uid').value.trim();$('load').disabled=true;failures.length=0;if($('diagnostics'))$('diagnostics').textContent='';say('Loading public outfit, rig, meshes and textures…');try{show(await enqueue(id))}catch(e){const previous=stage;say(previous+' — '+e.message);note(e.stack||e.message)}finally{$('load').disabled=false}};
window.addEventListener('message',async event=>{
 if(animatedMode||event.origin!==location.origin||event.source!==window.parent||window.parent===window)return;
 const data=event.data;if(data?.type!=='blr-r6-render'||!validId(data.userId)||typeof data.requestId!=='string')return;
 try{const result=await enqueue(data.userId);event.source.postMessage({type:'blr-r6-result',requestId:data.requestId,...result},event.origin)}
 catch(e){event.source.postMessage({type:'blr-r6-error',requestId:data.requestId,userId:data.userId,error:String(e.message).slice(0,200)},event.origin)}
});
const queryId=new URLSearchParams(location.search).get('userId');if(validId(queryId)&&window.parent===window){$('uid').value=queryId;$('load').click();}
if(window.parent!==window&&!animatedMode)window.parent.postMessage({type:'blr-r6-ready'},location.origin);
window.addEventListener('pagehide',()=>{state.active?.destroy();for(const row of state.animated.values())row.outfit.destroy();state.animated.clear();for(const u of state.objectUrls.values())URL.revokeObjectURL(u)});
