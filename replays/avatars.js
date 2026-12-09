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
 // Shared low-poly R6 geometry. Keep all original part pivots and sizes so
 // existing animation matrices, foot rings and camera framing stay compatible.
 const parts=[['head',0,2,0,1.3,1.25,1.3],['torso',0,.5,0,2,2,1],['leftArm',-1.5,.5,0,1,2,1],['rightArm',1.5,.5,0,1,2,1],['leftLeg',-.5,-1.5,0,1,2,1],['rightLeg',.5,-1.5,0,1,2,1]];
 const nameMap={head:'Head',torso:'Torso',leftArm:'Left Arm',rightArm:'Right Arm',leftLeg:'Left Leg',rightLeg:'Right Leg'};
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)};
 const light=unit([-0.4,0.85,-0.45]);
 const boxVertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
 const boxFaces=[[3,2,1,0],[5,6,7,4],[1,5,4,0],[7,6,2,3],[2,6,5,1],[4,7,3,0]].map(indices=>({indices}));
 const headOutline=[[-.71,-1],[.71,-1],[1,-.71],[1,.71],[.71,1],[-.71,1],[-1,.71],[-1,-.71]];
 const headVertices=[[-1,.79],[-.77,1],[.77,1],[1,.79]].flatMap(([y,r])=>headOutline.map(([x,z])=>[x*r,y,z*r]));
 const headFaces=[{indices:[7,6,5,4,3,2,1,0]},{indices:[24,25,26,27,28,29,30,31]}];
 for(let ring=0;ring<3;ring++)for(let k=0;k<8;k++){
  const j=(k+1)%8;
  headFaces.push({indices:[ring*8+k,ring*8+j,(ring+1)*8+j,(ring+1)*8+k],face: ring===1&&k===0});
 }
 const shadeCache=new Map();
 function shade(hex,f){
  const level=Math.round(f*32),key=hex+':'+level;
  if(shadeCache.has(key))return shadeCache.get(key);
  if(shadeCache.size>1024)shadeCache.clear();
  const color='#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*level/32))).toString(16).padStart(2,'0')).join('');
  shadeCache.set(key,color);return color
 }
 const fallback=(part,team)=>part==='torso'&&/^#[0-9a-f]{6}$/i.test(team||'')?team:part.endsWith('Leg')?'#34465b':'#c9baa9';
 // Face is deliberately generic, not an approximation of the player's actual face.
 const faceInk='#3d3432';
 const faceMarks=[
  [[-.245,.16],[-.135,.16],[-.135,.33],[-.245,.33]],
  [[.135,.16],[.245,.16],[.245,.33],[.135,.33]],
  [[-.28,-.13],[-.18,-.23],[0,-.28],[.18,-.23],[.28,-.13],[.23,-.11],[.14,-.17],[0,-.21],[-.14,-.17],[-.23,-.11]]
 ];
 function drawRig({actor,colors,team,poly,view,pose=null,camera=null,top=false,pixelsPerStud=0}){
  const [x,y,z]=actor.cf,angle=Number.isFinite(actor.cf[4])?actor.cf[4]:0,c=Math.cos(angle),s=Math.sin(angle);
  const point=(a,b,d)=>[x+a*c+d*s,y+b,z-a*s+d*c],surfaces=[];
  const animated=pose&&globalThis.ReplayMotion?ReplayMotion.transforms(pose):null;
  const detailed=pixelsPerStud>=8,visibleOnly=top||Array.isArray(camera?.pos);
  for(const [part,px,py,pz,w,h,d] of parts){
   const color=/^#[0-9a-f]{6}$/i.test(colors?.[part]||'')?colors[part]:fallback(part,team);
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
    const marks=f.face&&!top&&pixelsPerStud>=12&&(!toward||dot(n,unit(toward))>.35)?faceMarks.map(shape=>shape.map(([a,b])=>local(a,b,-1.002))):null;
    surfaces.push({ps,depth,color:fill,marks});
   }
  }
  // No dark wireframe strokes; shaded faces and tiny same-color seams avoid the
  // old black grid at distant zoom levels. Only visible faces need to be painted.
  surfaces.sort((a,b)=>b.depth-a.depth);
  for(const f of surfaces){poly(f.ps,f.color,f.color,.35);if(f.marks)for(const mark of f.marks)poly(mark,faceInk)}
 }
 return {get,imageFor,drawRig,recordedId};
})();
