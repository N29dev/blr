/* Independent offline ball display. Never reads avatar mode, rotation or animation. */
(function(root){
"use strict";
const RADIUS=.775; // BLR snapshot: 1.55-stud diameter.
function transform(ball,visual=false){
 const valid=cf=>Array.isArray(cf)&&cf.length>=3&&cf.slice(0,3).every(Number.isFinite);
 return visual&&valid(ball?.visualCF)?ball.visualCF:valid(ball?.cf)?ball.cf:null;
}
const position=(b,visual=false)=>transform(b,visual)?.slice(0,3)??null;
function compatible(a,b,dt,visual=false){
 if(!a||!b||!(dt>0&&dt<=.15)||a.state!==b.state||String(a.owner??'')!==String(b.owner??''))return false;
 const p=position(a,visual),q=position(b,visual);
 return !!p&&!!q&&Math.hypot(...p.map((v,i)=>q[i]-v))<=Math.max(4,400*dt);
}
function at(frames,i,t,visual=false){
 const f=frames[i],next=frames[i+1],p=position(f?.ball,visual);
 if(!p){
  const prev=frames[i-1],dt=next?.t-prev?.t;
  if(!(dt<=.10&&compatible(prev?.ball,next?.ball,dt,visual))||!Number.isFinite(t))return null;
  const a=position(prev.ball,visual),b=position(next.ball,visual),u=Math.max(0,Math.min(1,(t-prev.t)/dt));
  return a.map((x,j)=>x+(b[j]-x)*u);
 }
 const dt=next?.t-f.t;
 if(!compatible(f.ball,next?.ball,dt,visual)||!Number.isFinite(t))return p;
 const q=position(next.ball,visual),u=Math.max(0,Math.min(1,(t-f.t)/dt));
 return p.map((x,j)=>x+(q[j]-x)*u);
}
// Ball orbit uses the carrier root while held. Do not use the ball's
// intra-character movement as a camera target. Interpolate only within the
// same actor and continuous samples; do not interpolate a possession transfer.
function carrier(f){
 if(f?.ball?.state==='free')return null;
 const players=f?.players||[],valid=p=>p&&Array.isArray(p.cf)&&p.cf.length>=3&&p.cf.slice(0,3).every(Number.isFinite);
 if(f?.ball?.state==='held'&&f.ball.owner!=null){
  const p=players.find(p=>String(p.id)===String(f.ball.owner));
  if(valid(p))return p;
 }
 const holders=players.filter(p=>p.hasBall===true&&valid(p));
 return holders.length===1?holders[0]:null;
}
function orbitTarget(frames,i,t,f=frames[i]){
 const p=carrier(f);
 if(!p)return at(frames,i,t);
 const a=p.cf.slice(0,3),next=frames[i+1],q=carrier(next),dt=next?.t-f.t;
 if(!q||String(q.id)!==String(p.id)||!(dt>0&&dt<=.15)||!Number.isFinite(t))return a;
 const b=q.cf.slice(0,3);
 if(Math.hypot(...b.map((v,j)=>v-a[j]))>Math.max(5,85*dt))return a;
 const u=Math.max(0,Math.min(1,(t-f.t)/dt));
 return a.map((v,j)=>v+(b[j]-v)*u);
}
function radius(scale,focal,depth,top){
 return top?RADIUS*scale:depth>RADIUS?focal*RADIUS/Math.sqrt(depth*depth-RADIUS*RADIUS):0;
}
// Cosmetic ground rolling for held balls. Integrate the owner's horizontal
// displacement in replay time, rather than wall time or camera movement.
// Checkpoint cache is tied to the frame array, so pause/seek/speed are deterministic.
const rollCache=new WeakMap();
const identity=[0,0,0,1];
const defaultBasis={right:[1,0,0],up:[0,1,0],forward:[0,0,-1]};
function heldOwner(f){
 if(f?.ball?.state!=='held'||f.ball.owner==null)return null;
 const id=String(f.ball.owner),p=f.players?.find(p=>String(p.id)===id);
 return p&&p.hasBall!==false&&Array.isArray(p.cf)&&p.cf.slice(0,3).length===3&&p.cf.slice(0,3).every(Number.isFinite)?p:null;
}
function rollStep(a,b){
 const p=heldOwner(a),q=heldOwner(b),dt=b?.t-a?.t;
 if(!p||!q||String(p.id)!==String(q.id)||!(dt>0&&dt<=.15))return null;
 const dx=q.cf[0]-p.cf[0],dz=q.cf[2]-p.cf[2],dy=q.cf[1]-p.cf[1],distance=Math.hypot(dx,dz);
 // Do not animate teleports, dropped samples, or implausibly large jumps.
 if(distance>Math.min(12,150*dt+1)||Math.abs(dy)>Math.min(8,100*dt+1))return null;
 return {dx,dz,distance,dt};
}
function multiply(a,b){
 const [x,y,z,w]=a,[u,v,k,s]=b;
 const q=[w*u+x*s+y*k-z*v,w*v-x*k+y*s+z*u,w*k+x*v-y*u+z*s,w*s-x*u-y*v-z*k];
 const n=Math.hypot(...q)||1;return q.map(x=>x/n);
}
function advance(q,step,fraction=1){
 if(!step||step.distance<1e-5||fraction<=0)return q;
 // Angular speed = horizontal owner speed / physical ball radius.
 const angle=step.distance/RADIUS*Math.min(1,fraction),sin=Math.sin(angle/2),d=step.distance;
 return multiply([step.dz/d*sin,0,-step.dx/d*sin,Math.cos(angle/2)],q);
}
function rotate(v,q){
 const [x,y,z,w]=q,[a,b,c]=v;
 const u=2*(y*c-z*b),k=2*(z*a-x*c),l=2*(x*b-y*a);
 return [a+w*u+y*l-z*k,b+w*k+z*u-x*l,c+w*l+x*k-y*u];
}
function recordedBasis(f,basis){
 const cf=f?.ball?.cf;return Array.isArray(cf)&&cf.length>=6&&cf.slice(0,6).every(Number.isFinite)?basis(cf):null;
}
function rollingBasis(frames,i,t,basis){
 const f=frames[i],raw=recordedBasis(f,basis);
 if(!heldOwner(f))return raw;
 let cache=rollCache.get(frames);
 if(!cache){cache=new Map();rollCache.set(frames,cache);}
 if(!cache.has(i)){
  let start=i;
  while(start>0&&!cache.has(start)&&rollStep(frames[start-1],frames[start]))start--;
  if(!cache.has(start))cache.set(start,{q:identity,base:recordedBasis(frames[start],basis)||defaultBasis});
  for(let j=start+1;j<=i;j++){
   const previous=cache.get(j-1),step=rollStep(frames[j-1],frames[j]);
   cache.set(j,step&&previous?{q:advance(previous.q,step),base:previous.base}:{q:identity,base:recordedBasis(frames[j],basis)||defaultBasis});
  }
 }
 const entry=cache.get(i),step=rollStep(f,frames[i+1]),fraction=step&&Number.isFinite(t)?Math.max(0,Math.min(1,(t-f.t)/step.dt)):0,q=advance(entry.q,step,fraction);
 return {right:rotate(entry.base.right,q),up:rotate(entry.base.up,q),forward:rotate(entry.base.forward,q)};
}
root.BLRBallVisual=Object.freeze({at,transform,orbitTarget,carrier,radius,RADIUS,rollingBasis});
})(globalThis);
