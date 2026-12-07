/* Offline v480 trajectory-line reference. No game/network access. */
(function(root){
"use strict";
const vec=v=>Array.isArray(v)&&v.length>=3&&v.slice(0,3).every(n=>Number.isFinite(n)&&Math.abs(n)<100000);
const free=b=>b&&b.state!=='held'&&b.owner==null&&vec(b.cf);
// Ignore CFrame rotation/spin; align past vertical velocities to the current time.
function verticalAcceleration(a,b,gravity){
 const y=(a[1]+b[1])/2;
 return -gravity+(y>8&&y<27?1.3666666746139526*60:0);
}
function compatible(a,b){
 const speed=Math.max(Math.hypot(...a),Math.hypot(...b));
 return Math.hypot(...a.map((x,i)=>x-b[i]))<=Math.max(10,speed*.16);
}
function velocity(frames,index,gravity=142){
 const f=frames[index],b=f?.ball;if(!free(b))return null;
 if(!Number.isFinite(gravity)||gravity<=0||gravity>1000)gravity=142;
 const recorded=vec(b.velocity);
 let current=null;
 if(recorded)current=b.velocity.slice(0,3);
 else {
  const p=frames[index-1],dt=f.t-p?.t;if(!free(p?.ball)||!(dt>=.004&&dt<=.15))return null;
  current=b.cf.slice(0,3).map((x,i)=>(x-p.ball.cf[i])/dt);
  current[1]+=verticalAcceleration(p.ball.cf,b.cf,gravity)*dt*.5;
 }
 if(!vec(current)||Math.hypot(...current)>=1500)return null;
 // A short past-only window damps small fluctuations; large changes,
 // possession changes or missing samples end the window immediately.
 const sum=current.map(x=>x*2);let weight=2,used=0,accel=0,last=f;
 for(let j=index-1;j>=Math.max(0,index-4);j--){
  const p=frames[j],age=f.t-p?.t,dt=last.t-p?.t;
  if(!free(p?.ball)||!(age>0&&age<=.14&&dt>=.004&&dt<=.10))break;
  accel+=verticalAcceleration(p.ball.cf,last.ball.cf,gravity)*dt;
  let v;
  if(recorded){if(!vec(p.ball.velocity))break;v=p.ball.velocity.slice(0,3);v[1]+=accel;}
  else{
   const q=frames[j-1],span=p.t-q?.t;
   if(!free(q?.ball)||!(span>=.004&&span<=.10))break;
   v=p.ball.cf.slice(0,3).map((x,i)=>(x-q.ball.cf[i])/span);
   v[1]+=verticalAcceleration(q.ball.cf,p.ball.cf,gravity)*span*.5+accel;
  }
  if(!vec(v)||!compatible(current,v))break;
  const w=1-age/.16;
  for(let k=0;k<3;k++)sum[k]+=v[k]*w;
  weight+=w;used++;last=p;
 }
 return {v:sum.map(x=>x/weight),estimated:!recorded,stabilized:used>0};
}
function trajectory(position,velocity,gravity=142){
 if(!vec(position)||!vec(velocity)||!Number.isFinite(gravity)||gravity<=0||gravity>1000||position[1]<=9.5||Math.hypot(...velocity)<=5)return [];
 const p=position.slice(0,3),v=velocity.slice(0,3),points=[p.slice()];let damping=.999;const dt=1/60;
 // Source: Passive_LandingMetavision, normal ballistic branch, 180 steps.
 for(let i=0;i<180;i++){
  for(let j=0;j<3;j++)p[j]+=v[j]*dt;
  v[1]-=gravity*dt;
  if(p[1]<=18){damping-=1/3000;v[0]*=damping;v[2]*=damping}
  if(p[1]<27&&p[1]>8)v[1]+=1.3666666746139526;
  points.push(p.slice());if(p[1]<8)break;
 }
 return points;
}
function observedMarker(frame){return vec(frame?.gkPrediction)?frame.gkPrediction.slice(0,3):null}
// Offline reconstruction of the ordinary v480 Predict model. Height controls
// scale, not flight time. Actual activation is not recorded, so use airborne
// samples as a proxy, with no extrapolation across missing or held-ball frames.
function groundIndicator(frame,position=frame?.ball?.cf){
 if(!free(frame?.ball)||!vec(position)||position[1]<=10)return null;
 const scale=Math.max(.1,Math.min(3,(position[1]-8.5)/20));
 return {position:[position[0],8.5,position[2]],scale};
}
root.BLRReplayFlight=Object.freeze({velocity,trajectory,observedMarker,groundIndicator});
})(globalThis);
