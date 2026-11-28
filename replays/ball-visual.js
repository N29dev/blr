/* Independent offline ball display. Never reads avatar mode, rotation or animation. */
(function(root){
"use strict";
const RADIUS=.775; // BLR snapshot: 1.55-stud diameter.
const position=b=>Array.isArray(b?.cf)&&b.cf.length>=3&&b.cf.slice(0,3).every(Number.isFinite)?b.cf.slice(0,3):null;
function compatible(a,b,dt){
 if(!a||!b||!(dt>0&&dt<=.15)||a.state!==b.state||String(a.owner??'')!==String(b.owner??''))return false;
 const p=position(a),q=position(b);
 return !!p&&!!q&&Math.hypot(...p.map((v,i)=>q[i]-v))<=Math.max(4,400*dt);
}
function at(frames,i,t){
 const f=frames[i],next=frames[i+1],p=position(f?.ball);
 if(!p){
  // Fill one isolated missing frame only when its neighbors agree.
  const prev=frames[i-1],dt=next?.t-prev?.t;
  if(!(dt<=.10&&compatible(prev?.ball,next?.ball,dt))||!Number.isFinite(t))return null;
  const a=position(prev.ball),b=position(next.ball),u=Math.max(0,Math.min(1,(t-prev.t)/dt));
  return a.map((x,j)=>x+(b[j]-x)*u);
 }
 const dt=next?.t-f.t;
 if(!compatible(f.ball,next?.ball,dt)||!Number.isFinite(t))return p;
 const q=position(next.ball),u=Math.max(0,Math.min(1,(t-f.t)/dt));
 return p.map((x,j)=>x+(q[j]-x)*u);
}
function radius(scale,focal,depth,top){
 return top?RADIUS*scale:depth>RADIUS?focal*RADIUS/Math.sqrt(depth*depth-RADIUS*RADIUS):0;
}
root.BLRBallVisual=Object.freeze({at,radius,RADIUS});
})(globalThis);
