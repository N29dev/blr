/* Optional offline replay avatars. Only explicit public account identifiers leave the browser. */
const ReplayAvatars=(()=>{
 const endpoint='https://glutony.scp343hey.workers.dev/api/replay/avatar';
 const results=new Map(),pending=new Map(),resolved=new Map(),images=new Map();
 const validId=v=>/^[1-9][0-9]{0,15}$/.test(String(v??''));
 const recordedId=info=>[info?.userId,info?.UserId,info?.robloxUserId].find(validId);
 const keyFor=info=>{const id=recordedId(info);if(id)return 'id:'+id;const name=info?.username;if(typeof name==='string'&&/^[A-Za-z0-9_]{3,20}$/.test(name))return 'name:'+name.toLowerCase();return null};
 let active=0;const queue=[];
 function pump(){while(active<3&&queue.length){active++;queue.shift()().finally(()=>{active--;pump()})}}
 function get(info,onChange){
  const original=keyFor(info);if(!original)return null;const key=resolved.get(original)||original;
  const cached=results.get(key);if(cached&&Date.now()-cached.time<cached.ttl)return cached.data;
  if(!pending.has(key)){
   pending.set(key,true);queue.push(async()=>{
    try{
     const [kind,value]=key.split(':');const response=await fetch(endpoint+'?'+(kind==='id'?'id=':'name=')+encodeURIComponent(value),{credentials:'omit',signal:AbortSignal.timeout(15000)});
     if(!response.ok)throw Error('lookup failed');
     const data=await response.json();if(!validId(data.userId)||(kind==='id'&&String(data.userId)!==value))throw Error('wrong identity');
     const idKey='id:'+data.userId;resolved.set(original,idKey);results.set(idKey,{data,time:Date.now(),ttl:3600000});
    }catch{results.set(key,{data:null,time:Date.now(),ttl:60000})}
    finally{pending.delete(key);onChange?.()}
   });pump();
  }
  return null;
 }
 function imageFor(data,onChange){
  const url=data?.image;if(typeof url!=='string'||!/^https:\/\/[a-z0-9-]+\.rbxcdn\.com\//i.test(url))return null;
  if(!images.has(url)){const im=new Image();im.referrerPolicy='no-referrer';im.onload=onChange;im.src=url;images.set(url,im)}
  const im=images.get(url);return im.complete&&im.naturalWidth?im:null;
 }
 // R6 rest offsets measured from BLR v483 Assets/UI/Rig. Head mesh profile
 // follows the standard rounded Roblox head, approximated with shared low-poly rings.
 const parts=[['head',0,1.5,0,1.5,1.503,1.5],['torso',0,0,0,2,2,1],['leftArm',-1.5,0,0,1,2,1],['rightArm',1.5,0,0,1,2,1],['leftLeg',-.5,-2,0,1,2,1],['rightLeg',.5,-2,0,1,2,1]];
 const nameMap={head:'Head',torso:'Torso',leftArm:'Left Arm',rightArm:'Right Arm',leftLeg:'Left Leg',rightLeg:'Right Leg'};
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)};
 const light=unit([-0.4,0.85,-0.45]);
 const boxVertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
 const boxFaces=[[3,2,1,0],[5,6,7,4],[1,5,4,0],[7,6,2,3],[2,6,5,1],[4,7,3,0]].map(indices=>({indices}));
 // 12-sided radial approximation of the reference head mesh profile.
 // Face plane centered on local -Z; front chord spans +/- sin(pi/12).
 const headSides=12,headOutline=Array.from({length:headSides},(_,i)=>{const a=(i-.5)*2*Math.PI/headSides;return [Math.sin(a),-Math.cos(a)]});
 const headProfile=[[-1,.50],[-.85,.85],[-.50,1],[.50,1],[.85,.85],[1,.50]];
 const headVertices=headProfile.flatMap(([y,r])=>headOutline.map(([x,z])=>[x*r,y,z*r]));
 const headFaces=[{indices:Array.from({length:headSides},(_,i)=>headSides-1-i)},{indices:Array.from({length:headSides},(_,i)=>(headProfile.length-1)*headSides+i)}];
 for(let ring=0;ring<headProfile.length-1;ring++)for(let k=0;k<headSides;k++){
  const j=(k+1)%headSides;
  headFaces.push({indices:[ring*headSides+k,ring*headSides+j,(ring+1)*headSides+j,(ring+1)*headSides+k],face:ring===2&&k===0});
 }
 const shadeCache=new Map();
 function shade(hex,f){
  const level=Math.round(f*32),key=hex+':'+level;
  if(shadeCache.has(key))return shadeCache.get(key);
  if(shadeCache.size>1024)shadeCache.clear();
  const color='#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*level/32))).toString(16).padStart(2,'0')).join('');
  shadeCache.set(key,color);return color
 }
 // BLR v483 Assets/UI/Rig has uniform RGB 127 gray. Team rings identify outfield players.
 const fallback=(part,team,npc)=>!npc?'#7f7f7f':part==='torso'&&/^#[0-9a-f]{6}$/i.test(team||'')?team:part.endsWith('Leg')?'#34465b':'#04afec';
 // Face is deliberately generic, not an approximation of the player's actual face.
 const faceInk='#3d3432';
 const faceMarks=[
  [[-.21,.12],[-.135,.12],[-.135,.28],[-.21,.28]],
  [[.135,.12],[.21,.12],[.21,.28],[.135,.28]],
  [[-.23,-.12],[-.15,-.20],[0,-.25],[.15,-.20],[.23,-.12],[.19,-.10],[.11,-.15],[0,-.19],[-.11,-.15],[-.19,-.10]]
 ];
 function drawRig({actor,colors,team,poly,view,pose=null,camera=null,top=false,pixelsPerStud=0,npc=actor.kind==='npc'}){
  const [x,y,z]=actor.cf,angle=Number.isFinite(actor.cf[4])?actor.cf[4]:0,c=Math.cos(angle),s=Math.sin(angle);
  const point=(a,b,d)=>[x+a*c+d*s,y+b,z-a*s+d*c],surfaces=[];
  const animated=pose&&globalThis.ReplayMotion?ReplayMotion.transforms(pose):null;
  const detailed=pixelsPerStud>=8,visibleOnly=top||Array.isArray(camera?.pos);
  for(const [part,px,py,pz,w,h,d] of parts){
   const color=/^#[0-9a-f]{6}$/i.test(colors?.[part]||'')?colors[part]:fallback(part,team,npc);
   const tr=animated?.[nameMap[part]],local=(a,b,e)=>tr?point(...ReplayMotion.point(tr,a*w/2,b*h/2,e*d/2)):point(px+a*w/2,py+b*h/2,pz+e*d/2);
   const rounded=part==='head'&&detailed,verts=rounded?headVertices:boxVertices,faces=rounded?headFaces:boxFaces;
   const vs=verts.map(v=>local(...v)),center=local(0,0,0),depths=vs.map(v=>view(v)[2]);
   for(const f of faces){
    const ps=f.indices.map(j=>vs[j]),mid=ps.reduce((a,p)=>[a[0]+p[0]/ps.length,a[1]+p[1]/ps.length,a[2]+p[2]/ps.length],[0,0,0]);
    let n=unit(cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])));if(dot(n,sub(mid,center))<0)n=n.map(x=>-x);
    const toward=top?[0,1,0]:camera?.pos?sub(camera.pos,mid):null;
    if(visibleOnly&&toward&&dot(n,toward)<=0)continue;
    const factor=.75+.26*Math.max(0,dot(n,light))+.06*Math.max(0,n[1]);
    const fill=shade(color,factor),depth=f.indices.reduce((v,j)=>v+depths[j],0)/ps.length;
    const marks=f.face&&!top&&pixelsPerStud>=12&&(!toward||dot(n,unit(toward))>.35)?faceMarks.map(shape=>shape.map(([a,b])=>local(a,b,-Math.cos(Math.PI/headSides)-.003))):null;
    surfaces.push({ps,depth,color:fill,marks});
   }
  }
  // No dark wireframe strokes; shaded faces and tiny same-color seams avoid the
  // old black grid at distant zoom levels. Only visible faces need to be painted.
  surfaces.sort((a,b)=>b.depth-a.depth);
  for(const f of surfaces){poly(f.ps,f.color,f.color,.35);if(f.marks)for(const mark of f.marks)poly(mark,npc?'#7c252e':faceInk)}
 }
 return {get,imageFor,drawRig,recordedId};
})();
