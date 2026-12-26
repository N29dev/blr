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
 // Keep the original R6 joint offsets for recorded poses and idle rigs.
 const parts=[['head',0,1.5,0,1.5,1.503,1.5],['torso',0,0,0,2,2,1],['leftArm',-1.5,0,0,1,2,1],['rightArm',1.5,0,0,1,2,1],['leftLeg',-.5,-2,0,1,2,1],['rightLeg',.5,-2,0,1,2,1]];
 const nameMap={head:'Head',torso:'Torso',leftArm:'Left Arm',rightArm:'Right Arm',leftLeg:'Left Leg',rightLeg:'Right Leg'};
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)};
 const light=unit([-0.4,0.85,-0.45]);
 // Profiles in joint-local studs. Each band owns its color, so sleeves,
 // socks and boots never need a second coplanar layer.
 const profiles={
  head:[[-.55,.29,.34],[-.50,.49,.50],[-.26,.56,.57],[.21,.57,.58],[.48,.51,.51],[.59,.34,.34],[.63,.15,.15]],
  torso:[[-1,.77,.40],[-.87,.85,.46],[-.46,.84,.43],[.53,1.04,.51],[.82,1.01,.46],[.98,.66,.37],[1.04,.36,.32]],
  arm:[[-.98,.19,.19],[-.87,.29,.28],[-.64,.26,.26],[-.12,.34,.34],[.24,.38,.38,'team'],[.34,.41,.42,'trim'],[.72,.43,.43,'team'],[.92,.35,.35,'team'],[1,.17,.18,'team']],
  leg:[[-1,.31,.49,'boot',-.14],[-.88,.37,.57,'boot',-.14],[-.71,.32,.36,'boot'],[-.55,.29,.30,'sock'],[-.21,.35,.36,'sock'],[-.12,.35,.36,'team'],[.26,.38,.39],[.36,.43,.43,'team'],[.88,.47,.46,'short'],[1.07,.40,.40,'short']]
 };
 function mesh(kind,sides,lod){
  const rings=profiles[kind],vertices=[],faces=[];
  const keep=lod===0?{head:[0,2,3,5],torso:[0,3,5],arm:[0,4,7],leg:[0,2,5,9]}[kind]:
   lod===1?{head:[0,1,2,3,4,5],torso:[0,2,3,5],arm:[0,1,4,6,7],leg:[0,2,5,6,8,9]}[kind]:rings.map((_,i)=>i);
  const curve=t=>kind==='torso'?Math.sign(t)*Math.pow(Math.abs(t),.64):t;
  function face(ids,mat){
   const [a,b,c]=ids.map(i=>vertices[i]);
   let normal=unit(cross(sub(b,a),sub(c,a)));
   if(normal[0]*a[0]+normal[2]*a[2]<-1e-6||ids.length>4&&normal[1]*a[1]<0)normal=normal.map(x=>-x);
   faces.push({ids,mat,normal});
  }
  keep.forEach((id,i)=>{
   const [y,w,d,mat,z=0]=rings[id],base=i*sides;
   for(let j=0;j<sides;j++){
    const t=(j+.5)*Math.PI*2/sides;
    vertices.push([curve(Math.sin(t))*w,y,curve(-Math.cos(t))*d+z]);
   }
   if(i===0||i===keep.length-1)face(Array.from({length:sides},(_,j)=>base+j),mat);
   if(i)for(let j=0;j<sides;j++){
    const a=base+j,b=base+(j+1)%sides;
    face([a-sides,b-sides,b,a],kind==='leg'&&lod===0&&id===9?'short':mat);
   }
  });
  return {vertices,faces};
 }
 const rigs=[6,8,12].map((sides,lod)=>Object.fromEntries(Object.keys(profiles).map(k=>[k,mesh(k,sides,lod)])));
 const shadeCache=new Map();
 function shade(hex,f){
  const level=Math.round(f*32),key=hex+':'+level;
  if(shadeCache.has(key))return shadeCache.get(key);
  if(shadeCache.size>1024)shadeCache.clear();
  const color='#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*level/32))).toString(16).padStart(2,'0')).join('');
  shadeCache.set(key,color);return color
 }
 // Gray BLR dummy, team-colored jersey and distinct cyan AI keeper skin.
 const fallback=(part,team,npc)=>part==='torso'&&/^#[0-9a-f]{6}$/i.test(team||'')?team:npc?(part.endsWith('Leg')?'#34465b':'#04afec'):'#7f7f7f';
 // The replay draws on Canvas2D. Partition intersecting parts by visible
 // face planes, painting the far side first. Keep the original rigPoly
 // callback so ball occlusion and near-plane clipping still work.
 function paint(list,poly,budget){
  if(!list.length)return;
  const pivot=list[0];
  if(budget.left<=0||!list.some(f=>f.part!==pivot.part)){
   list.sort((a,b)=>b.depth-a.depth);
   for(const f of list)poly(f.ps,f.color,f.color,.65);
   return;
  }
  budget.left--;
  const far=[],near=[],n=pivot.n,k=dot(n,pivot.ps[0]);
  for(let i=1;i<list.length;i++){
   const f=list[i],ps=f.ps;
   let lo=Infinity,hi=-Infinity;
   for(const p of ps){const d=dot(n,p)-k;lo=Math.min(lo,d);hi=Math.max(hi,d)}
   if(hi<.00001){far.push(f);continue}
   if(lo>-.00001){near.push(f);continue}
   const a=[],b=[];
   for(let j=0;j<ps.length;j++){
    const p=ps[j],q=ps[(j+1)%ps.length],u=dot(n,p)-k,v=dot(n,q)-k;
    if(u<=0)a.push(p);
    if(u>=0)b.push(p);
    if(u*v<0){
     const t=u/(u-v),cut=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
     a.push(cut);b.push(cut);
    }
   }
   far.push({...f,ps:a});near.push({...f,ps:b});
  }
  paint(far,poly,budget);
  poly(pivot.ps,pivot.color,pivot.color,.65);
  paint(near,poly,budget);
 }
 function drawRig({actor,colors,team,poly,view,pose=null,camera=null,top=false,pixelsPerStud=0,npc=actor.kind==='npc'}){
  const [x,y,z]=actor.cf,angle=actor.cf[4]||0,c=Math.cos(angle),s=Math.sin(angle);
  const animated=pose&&globalThis.ReplayMotion?ReplayMotion.transforms(pose):null;
  const lod=pixelsPerStud<5?0:pixelsPerStud<17?1:2,faces=[];
  const kit={team:fallback('torso',team,npc),trim:'#f3f7ff',short:'#27344b',sock:'#e7edf7',boot:'#192536'};
  for(const [part,px,py,pz] of parts){
   const kind=part.endsWith('Leg')?'leg':part.endsWith('Arm')?'arm':part;
   const skin=npc||!/^#[0-9a-f]{6}$/i.test(colors?.[part]||'')?fallback(part,team,npc):colors[part];
   const tr=animated?.[nameMap[part]],shape=rigs[lod][kind];
   const rotate=(a,b,d)=>[a*c+d*s,b,-a*s+d*c];
   const vs=shape.vertices.map(([a,b,d])=>{
    // Blend sleeves into the shoulders without shifting the hand path.
    if(kind==='arm')a+=(part==='leftArm'?1:-1)*(.10+.18*Math.max(0,b));
    const [u,v,w]=tr?ReplayMotion.point(tr,a,b,d):[px+a,py+b,pz+d];
    return [x+u*c+w*s,y+v,z-u*s+w*c];
   });
   const depths=vs.map(p=>top?-p[1]:view(p)[2]);
   for(const {ids,mat,normal} of shape.faces){
    const [a,b,d]=normal,n=tr?rotate(tr[3]*a+tr[4]*b+tr[5]*d,tr[6]*a+tr[7]*b+tr[8]*d,tr[9]*a+tr[10]*b+tr[11]*d):rotate(a,b,d);
    if(top?n[1]<=0:camera?.pos&&dot(n,sub(camera.pos,vs[ids[0]]))<=0)continue;
    const color=shade(kind==='torso'?kit.team:kit[mat]||skin,.76+.26*Math.max(0,dot(n,light))+.06*Math.max(0,n[1]));
    const depth=ids.reduce((v,i)=>v+depths[i],0)/ids.length;
    faces.push({ps:ids.map(i=>vs[i]),color,depth,n,part});
   }
  }
  paint(faces,poly,{left:[4,14,32][lod]});
 }
 return {get,imageFor,drawRig,recordedId};
})();
