/* Offline v480 trajectory-line reference. No game/network access. */
(function(root){
"use strict";
const vec=v=>Array.isArray(v)&&v.length>=3&&v.slice(0,3).every(n=>Number.isFinite(n)&&Math.abs(n)<100000);
const free=b=>b&&b.state!=='held'&&b.owner==null&&vec(b.cf);
function velocity(frames,index){
 const f=frames[index],b=f?.ball;if(!free(b))return null;
 if(vec(b.velocity))return {v:b.velocity.slice(0,3),estimated:false};
 // Past-only estimate for older replay files; never use future positions.
 const p=frames[index-1],dt=f.t-p?.t;if(!free(p?.ball)||!(dt>=.004&&dt<=.15))return null;
 const v=b.cf.slice(0,3).map((x,i)=>(x-p.ball.cf[i])/dt);
 return vec(v)&&Math.hypot(...v)<1500?{v,estimated:true}:null;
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
root.BLRReplayFlight=Object.freeze({velocity,trajectory,observedMarker});
})(globalThis);
