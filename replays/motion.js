/* Local-only R6 animation reference importer; no asset requests or uploads. */
globalThis.ReplayMotion=(()=>{
 const names=['Torso','Head','Left Arm','Right Arm','Left Leg','Right Leg'];
 const identity=[0,0,0,1,0,0,0,1,0,0,0,1];
 const ID=Object.freeze({idle:'18708846381',walk:'18668804075',run:'72668568236405',shoot:'18668827116',slide:'18668814876',jump:'18908607940',fall:'18908617808',land:'18908620181',header:'18908622474',diveLeft:'18694489186',diveRight:'18694492159',diveForward:'18694494525',gkIdle:'121578069672153',catch:'97121751593499',throw:'131615442938117',stand:'18678636598',request:'134862602137681'});
 let clips=new Map();
 const label=id=>id===ID.walk?'walk / backward walk':Object.keys(ID).find(k=>ID[k]===id)||'Clip '+id;
 const validCF=a=>Array.isArray(a)&&a.length===12&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1000);
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function quaternion(a){
  const m00=a[3],m01=a[4],m02=a[5],m10=a[6],m11=a[7],m12=a[8],m20=a[9],m21=a[10],m22=a[11],trace=m00+m11+m22;let q;
  if(trace>0){const s=2*Math.sqrt(trace+1);q=[(m21-m12)/s,(m02-m20)/s,(m10-m01)/s,s/4];}
  else if(m00>m11&&m00>m22){const s=2*Math.sqrt(Math.max(1e-12,1+m00-m11-m22));q=[s/4,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s];}
  else if(m11>m22){const s=2*Math.sqrt(Math.max(1e-12,1+m11-m00-m22));q=[(m01+m10)/s,s/4,(m12+m21)/s,(m02-m20)/s];}
  else{const s=2*Math.sqrt(Math.max(1e-12,1+m22-m00-m11));q=[(m02+m20)/s,(m12+m21)/s,s/4,(m10-m01)/s];}
  const n=Math.hypot(...q)||1;return q.map(v=>v/n);
 }
 function slerp(a,b,t){let d=a.reduce((n,v,i)=>n+v*b[i],0);if(d<0){b=b.map(v=>-v);d=-d;}d=clamp(d,-1,1);let q;if(d>.9995)q=a.map((v,i)=>v+(b[i]-v)*t);else{const theta=Math.acos(d),s=Math.sin(theta),u=Math.sin((1-t)*theta)/s,v=Math.sin(t*theta)/s;q=a.map((x,i)=>x*u+b[i]*v);}const n=Math.hypot(...q)||1;return q.map(v=>v/n);}
 function matrix(p,q){const [x,y,z,w]=q;return [...p,1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];}
 function interpolate(a,b,u){return matrix(a.p.map((v,i)=>v+(b.p[i]-v)*u),slerp(a.q,b.q,u));}
 function load(data){
  if(!data||!Array.isArray(data.clips)||data.clips.length>256)throw Error('Expected BLR motion reference JSON (up to 256 clips).');
  const next=new Map();let skipped=0,total=0;
  for(const c of data.clips){
   const id=String(c?.id||'');if(!/^\d{1,16}$/.test(id)||!Array.isArray(c.frames)||c.frames.length>12000||!Number.isFinite(c.duration)||c.duration<=0||c.duration>120){skipped++;continue;}
   total+=c.frames.length;if(total>100000)throw Error('Too many motion frames.');
   const tracks=Object.fromEntries(names.map(n=>[n,[]]));
   for(const f of c.frames){
    if(!Number.isFinite(f?.time)||f.time<0||f.time>c.duration+.1||!Array.isArray(f.poses))continue;
    const stack=[...f.poses];let count=0;while(stack.length&&count++<128){const p=stack.pop();if(!p||typeof p!=='object')continue;
     if(Object.hasOwn(tracks,p.name)&&validCF(p.cframe)&&p.weight!==0)tracks[p.name].push({t:f.time,p:p.cframe.slice(0,3),q:quaternion(p.cframe)});
     if(Array.isArray(p.children))stack.push(...p.children.slice(0,64));
    }
   }
   if(!tracks.Torso.length){skipped++;continue;}
   for(const arr of Object.values(tracks))arr.sort((a,b)=>a.t-b.t);
   next.set(id,{id,duration:c.duration,loop:c.loop===true,tracks});
  }
  if(!next.size)throw Error('No supported R6 character animation clips.');
  clips=next;return {count:clips.size,skipped};
 }
 function sample(id,time,repeat=false){const c=clips.get(String(id));if(!c||!Number.isFinite(time))return null;const t=repeat||c.loop?((time%c.duration)+c.duration)%c.duration:clamp(time,0,c.duration),pose={};
  for(const name of names){const a=c.tracks[name];if(!a.length)continue;let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m].t<=t)l=m+1;else h=m;}const p=a[Math.max(0,l-1)],n=a[Math.min(l,a.length-1)],u=p===n?0:clamp((t-p.t)/Math.max(1e-9,n.t-p.t),0,1);pose[name]=interpolate(p,n,u);}
  return pose;
 }
 function list(){return [...clips.values()].map(c=>({id:c.id,label:label(c.id),duration:c.duration})).sort((a,b)=>a.label.localeCompare(b.label));}
 function mul(a,b){const out=[0,0,0];for(let i=0;i<3;i++){out[i]=a[i]+a[3+i*3]*b[0]+a[4+i*3]*b[1]+a[5+i*3]*b[2];for(let j=0;j<3;j++)out[3+i*3+j]=a[3+i*3]*b[3+j]+a[4+i*3]*b[6+j]+a[5+i*3]*b[9+j];}return out;}
 function inv(a){const b=[0,0,0,a[3],a[6],a[9],a[4],a[7],a[10],a[5],a[8],a[11]];for(let i=0;i<3;i++)b[i]=-(b[3+i*3]*a[0]+b[4+i*3]*a[1]+b[5+i*3]*a[2]);return b;}
 const cf=(p,r)=>[...p,...r],rootRot=[-1,0,0,0,0,1,0,1,0],rightRot=[0,0,1,0,1,0,-1,0,0],leftRot=[0,0,-1,0,1,0,1,0,0];
 // Standard R6 Motor6D rest offsets, not measured custom rig offsets.
 const joints=[['Torso','root',cf([0,0,0],rootRot),cf([0,0,0],rootRot)],['Head','Torso',cf([0,1,0],rootRot),cf([0,-.5,0],rootRot)],['Right Arm','Torso',cf([1,.5,0],rightRot),cf([-.5,.5,0],rightRot)],['Left Arm','Torso',cf([-1,.5,0],leftRot),cf([.5,.5,0],leftRot)],['Right Leg','Torso',cf([1,-1,0],rightRot),cf([.5,1,0],rightRot)],['Left Leg','Torso',cf([-1,-1,0],leftRot),cf([-.5,1,0],leftRot)]];
 function transforms(pose={}){const world={root:pose[rootTilt]||identity};for(const [name,parent,c0,c1] of joints)world[name]=mul(mul(mul(world[parent],c0),pose[name]||identity),inv(c1));return world;}
 function point(a,x,y,z){return [a[0]+a[3]*x+a[4]*y+a[5]*z,a[1]+a[6]*x+a[7]*y+a[8]*z,a[2]+a[9]*x+a[10]*y+a[11]*z];}
 // Older lite recordings contain root positions, not Humanoid.WalkSpeed or
 // the sprint input. Infer gait using the midpoint of BLR's base walk/run
 // speeds (20/30 with ball, 23/33 without) with a small hysteresis band.
 function gait(actor,previous,dt,ground,prior,slideEvent=false){
  const a=actor?.cf,b=previous?.cf;
  if(!a||a.length<3||!a.slice(0,3).every(Number.isFinite))return {mode:'idle',id:ID.idle,rate:1,speed:0};
  // Explicit replicated state is preferred. Older full recordings may store
  // Sliding under states or carry a slide rising-edge event.
  const sliding=typeof actor.sliding==='boolean'?actor.sliding:typeof actor.states?.Sliding==='boolean'?actor.states.Sliding:null;
  const continued=sliding===null&&prior?.mode==='slide'&&prior.slideInferred&&dt>0&&dt<=.25&&prior.phase+dt<(clips.get(ID.slide)?.duration??1);
  if(sliding===true||(sliding===null&&(slideEvent||continued)))return {mode:'slide',id:ID.slide,rate:1,speed:0,slideInferred:sliding===null};
  const usable=b&&b.length>=3&&b.slice(0,3).every(Number.isFinite)&&dt>0&&dt<=.25;
  const dx=usable?a[0]-b[0]:0,dz=usable?a[2]-b[2]:0,vy=usable?(a[1]-b[1])/dt:0,raw=usable?Math.hypot(dx,dz)/dt:0;
  if(a[1]>ground+4.2){
   const mode=vy>3?'jump':'fall';return {mode,id:ID[mode],rate:1,speed:0};
  }
  // Do not translate teleports or cutscene gaps into running cycles.
  if(raw>85||!usable)return {mode:'idle',id:ID.idle,rate:1,speed:0};
  const moving=prior&&['walk','back','run'].includes(prior.mode);
  if(raw<1.5&&(!moving||(prior.quiet??0)+dt>=.12))return {mode:'idle',id:ID.idle,rate:1,speed:0};
  const speed=prior&&['walk','back','run'].includes(prior.mode)?prior.speed+(raw-prior.speed)*(1-Math.exp(-dt/.13)):raw;
  const threshold=actor.hasBall?25:28;
  const running=prior?.mode==='run'?speed>=threshold-1.5:speed>=threshold+1.5;
  const yaw=Number.isFinite(a[4])?a[4]:0;
  const backwards=raw<1.5?prior?.mode==='back':(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/Math.max(1e-9,Math.hypot(dx,dz))>.1;
  const mode=running?'run':backwards?'back':'walk',id=running?ID.run:ID.walk;
  const divisor=running?32:backwards?24:14;
  // Observed displacement is a proxy for WalkSpeed; cap unusually fast
  // motion (dashes, lag corrections) to avoid exaggerated limb playback.
  return {mode,id,rate:clamp(speed/divisor,.1,running?1.35:1.9),speed,quiet:raw<1.5?(prior?.quiet??0)+dt:0};
 }
 // A per-recording phase integrator. Store sparse immutable checkpoints to
 // make arbitrary seeks deterministic without retaining every actor-frame.
 let timelineFrames=null,timelineGround=null,cursor=-1,current=new Map(),checkpoints=new Map();
 function resetTimeline(){observedFrames=null;observed=new Map();timelineFrames=null;timelineGround=null;cursor=-1;current=new Map();checkpoints=new Map();}
 function statesAt(frames,index,ground){
  if(timelineFrames!==frames||timelineGround!==ground||cursor>=frames.length){resetTimeline();timelineFrames=frames;timelineGround=ground;}
  observedIndex(frames);
  index=Math.min(index,frames.length-1);if(index<0)return new Map();
  if(index<cursor){
   let best=-1;for(const k of checkpoints.keys())if(k<=index&&k>best)best=k;
   cursor=best;current=best<0?new Map():checkpoints.get(best);
  }
  while(cursor<index){
   const i=cursor+1,f=frames[i],prev=frames[i-1],dt=f.t-(prev?.t??f.t),prevActors=new Map((prev?.players||[]).map(p=>[String(p.id),p])),next=new Map();
   const slideIds=new Set((Array.isArray(f.events)?f.events:[]).filter(e=>e?.type==='slide'&&e.source==='state'&&Number.isFinite(e.t)&&Math.abs(e.t-f.t)<=.1).map(e=>String(e.playerId)));
   for(const actor of f.players||[]){
    const key=String(actor.id),old=current.get(key),g=gait(actor,prevActors.get(key),dt,ground,old,slideIds.has(key));
    const contiguous=old&&dt>0&&dt<=.25,phase=contiguous&&old.id===g.id?old.phase+dt*(old.rate+g.rate)/2:0;
    const changed=contiguous&&old.id!==g.id;
    const fade=changed?(g.mode==='slide'?.055:.16):old?.fade??.16;
    const from=changed?{id:old.id,phase:old.phase+dt*old.rate,rate:old.rate,t:f.t}:contiguous&&old.from&&f.t-old.from.t<fade?old.from:null;
    const state={...g,phase,t:f.t,from,fade};
    const prior=contiguous&&prevActors.get(key)?.team===actor.team?old.fall:null;
    if(actor.ragdoll===true){
     state.fall={start:prior&&prior.end==null?prior.start:f.t,pitch:actor.cf[3]||0,roll:actor.cf[5]||0};
    }else if(prior){
     const end=prior.end??f.t;
     if(f.t-end<.9)state.fall=prior.end==null?{...prior,end}:prior;
    }
    next.set(key,state);
   }
   cursor=i;current=next;
   if(i%120===0){checkpoints.set(i,next);if(checkpoints.size>256)checkpoints.delete(checkpoints.keys().next().value);}
  }
  return current;
 }
 function inferredPoseAt(states,actor,time){
  const g=states.get(String(actor.id));if(!g)return sample(ID.idle,0,true);
  const target=sample(g.id,g.phase+clamp(time-g.t,0,.25)*g.rate);if(!target||!g.from)return target;
  const elapsed=clamp(time-g.from.t,0,g.fade),u=elapsed/g.fade;if(u>=1)return target;
  const source=sample(g.from.id,g.from.phase+elapsed*g.from.rate);if(!source)return target;
  const w=u*u*(3-2*u),out={};
  for(const name of names){const a=source[name]||identity,b=target[name]||identity;out[name]=interpolate({p:a.slice(0,3),q:quaternion(a)},{p:b.slice(0,3),q:quaternion(b)},w);}
  return out;
 }

 // Sparse, seekable observed animation history. No guessed event attribution.
 const PRIORITY={Core:0,Idle:1,Movement:2,Action:3,Action2:4,Action3:5,Action4:6};
 let observedFrames=null,observed=new Map();
 function observedIndex(frames){
  if(observedFrames===frames)return;
  observedFrames=frames;observed=new Map();const tracks=new Map();let count=0;
  scan: for(const f of frames){
   if(!Array.isArray(f.animationEvents))continue;
   for(const e of f.animationEvents){
    if(++count>100000)break scan;
    if(!e||typeof e.trackId!=='string'||e.trackId.length>64||!Number.isFinite(e.t)||Math.abs(e.t-f.t)>.5)continue;
    const key=e.trackId;
    if(e.type==='play'){
     const id=String(e.actorId??''),aid=String(e.animationId??'');
     if(!id||id.length>100||!/^\d{1,16}$/.test(aid)||tracks.has(key)||!Number.isFinite(e.position)||e.position<0||!Number.isFinite(e.speed)||Math.abs(e.speed)>64||!Number.isFinite(e.weight))continue;
     const entry={id,aid,start:e.t,end:Infinity,updates:[{t:e.t,position:e.position,speed:e.speed,weight:clamp(e.weight,0,1),priority:Object.hasOwn(PRIORITY,e.priority)?PRIORITY[e.priority]:0,loop:e.loop===true}]};
     tracks.set(key,entry);if(!observed.has(id))observed.set(id,[]);observed.get(id).push(entry);
    }else{
     const entry=tracks.get(key);if(!entry||e.t<entry.updates.at(-1).t||entry.end!==Infinity)continue;
     if(e.type==='stop'){entry.end=e.t;continue}
     if(e.type==='update'&&Number.isFinite(e.position)&&e.position>=0&&Number.isFinite(e.speed)&&Math.abs(e.speed)<=64&&Number.isFinite(e.weight)){
      entry.updates.push({t:e.t,position:e.position,speed:e.speed,weight:clamp(e.weight,0,1),priority:Object.hasOwn(PRIORITY,e.priority)?PRIORITY[e.priority]:0,loop:e.loop===true});
     }
    }
   }
  }
  // Sort once and add a prefix maximum end time for fast backward interval queries.
  for(const rows of observed.values()){rows.sort((a,b)=>a.start-b.start);let end=-Infinity;for(const row of rows){end=Math.max(end,row.end);row.prefixEnd=end}}
 }
 function activeObserved(actor,time){
  const rows=observed.get(String(actor.id));if(!rows?.length)return [];
  let l=0,h=rows.length;while(l<h){const m=(l+h)>>1;if(rows[m].start<=time)l=m+1;else h=m}
  const active=[];for(let i=l-1;i>=0&&rows[i].prefixEnd>time;i--){const row=rows[i];if(row.end<=time||!clips.has(row.aid))continue;
   const a=row.updates;let j=0,k=a.length;while(j<k){const m=(j+k)>>1;if(a[m].t<=time)j=m+1;else k=m}const u=a[Math.max(0,j-1)];
   if(u.weight<=.001)continue;const c=clips.get(row.aid);let pos=u.position+(time-u.t)*u.speed;if(row.end===Infinity&&!u.loop&&u.speed>0&&pos>c.duration+.25)continue;
   if(u.loop)pos=((pos%c.duration)+c.duration)%c.duration;else pos=clamp(pos,0,c.duration);
   const pose=sample(row.aid,pos,u.loop);if(pose)active.push({pose,weight:u.weight,priority:u.priority});
   if(active.length>=32)break;
  }
  return active.sort((a,b)=>a.priority-b.priority);
 }
 function recordedPose(base,actor,time){
  const active=activeObserved(actor,time);if(!active.length)return base;
  const out={};for(const name of names){let current=base?.[name]||identity;
   for(let p=0;p<active.length;){let q=p+1;while(q<active.length&&active[q].priority===active[p].priority)q++;
    let mix=null,weight=0;for(let j=p;j<q;j++){const a=active[j],target=a.pose[name];if(!target)continue;const w=a.weight;
     if(!mix)mix=target;else mix=interpolate({p:mix.slice(0,3),q:quaternion(mix)},{p:target.slice(0,3),q:quaternion(target)},w/(weight+w));weight+=w;
    }
    if(mix)current=interpolate({p:current.slice(0,3),q:quaternion(current)},{p:mix.slice(0,3),q:quaternion(mix)},Math.min(1,weight));p=q;
   }out[name]=current;
  }return out;
 }

 // Only the root is measured. Approximate joint swing with a damped response
 // evaluated at replay time so scrubbing never advances a second physics clock.
 const rootTilt=Symbol('R6 root tilt');
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function tilt(x,z){
  const a=Math.sin(x),b=Math.cos(x),c=Math.sin(z),d=Math.cos(z);
  return [0,0,0,d,-c,0,b*c,b*d,-a,a*c,a*d,b];
 }
 function mixPose(a,b,w){
  if(w<=0)return {...a};
  if(w>=1)return {...b};
  const out={};
  for(const name of names){
   const u=a?.[name]||identity,v=b?.[name]||identity;
   out[name]=interpolate({p:u.slice(0,3),q:quaternion(u)},{p:v.slice(0,3),q:quaternion(v)},w);
  }
  return out;
 }
 function loosePose(age,pitch,roll){
  const out={},gravity=tilt(pitch,roll);
  // Transform local angular offsets into each R6 joint's own coordinate basis.
  for(const [name,,c0] of joints){
   if(name==='Torso')continue;
   const side=name.startsWith('Left')?-1:1,arm=name.endsWith('Arm'),neck=name==='Head';
   const freq=neck?13:arm?10:8,decay=Math.exp(-(neck?6:4)*age);
   const swing=decay*Math.sin(freq*age),settle=1-decay*Math.cos(freq*age);
   const pitchOffset=(neck?-.14:arm?.29:.14)*gravity[8]*settle+side*(neck?.1:arm?.65:.36)*swing;
   const spread=side*(neck?0:arm?.57:.16)*settle+side*(arm?.48:.12)*swing-gravity[6]*(arm?.26:.1);
   const basis=c0.slice();basis[0]=basis[1]=basis[2]=0;
   out[name]=mul(inv(basis),mul(tilt(pitchOffset,spread),basis));
  }
  return out;
 }
 // R6 joints can bend on impact even while the measured root is still
 // inclined. Flatten the simulated torso near the pitch, then resolve any
 // remaining contact in joint space. Never move the recorded root itself.
 function contact(pose,actor,weight){
  const height=actor.cf[1]-timelineGround;
  if(!Number.isFinite(height)||height>4||height< -1||weight<=0)return;
  const root=pose[rootTilt],basis=joints[0][2];
  const rotate=delta=>{
   const offset=mul(inv(basis),mul(delta,basis));
   pose.Torso=mul(offset,pose.Torso||identity);
  };
  const pitch=actor.cf[3]||0;
  const flatten=weight*smooth((2.8-height)/1.85)*smooth(Math.abs(pitch)/.65);
  if(flatten>0){
   const correction=mul(inv(root),tilt(Math.sign(pitch)*Math.PI/2,0));
   rotate(matrix([0,0,0],slerp([0,0,0,1],quaternion(correction),flatten)));
  }
  const world=transforms(pose);
  let lowest=0;
  for(const name of names){
   const p=world[name];
   const extent=name==='Head'?.75:Math.abs(p[6])*(name==='Torso'?1:.5)+Math.abs(p[7])+Math.abs(p[8])*.5;
   lowest=Math.min(lowest,height+p[1]-extent);
  }
  if(lowest<0){
   const lift=Math.min(2,-lowest)*weight;
   const delta=identity.slice();
   for(let i=0;i<3;i++)delta[i]=root[6+i]*lift;
   rotate(delta);
  }
 }
 function poseAt(states,actor,time){
  const base=recordedPose(inferredPoseAt(states,actor,time),actor,time);
  const fall=states.get(String(actor.id))?.fall;
  if(!fall)return base;
  const pitch=actor.cf[3]||0,roll=actor.cf[5]||0;
  const age=Math.max(0,(fall.end??time)-fall.start);
  let pose=loosePose(age,fall.end==null?pitch:fall.pitch,fall.end==null?roll:fall.roll);
  if(fall.end==null)pose=mixPose(base,pose,smooth(age/.075));
  else{
   const elapsed=Math.max(0,time-fall.end);
   const duration=clamp(clips.get(ID.stand)?.duration??.65,.25,.9);
   if(elapsed>=duration)return base;
   const stand=sample(ID.stand,elapsed,false);
   // When no stand clip is loaded, release the limbs as the recorded root rises.
   if(stand)pose=mixPose(pose,stand,smooth(elapsed/.10));
   pose=mixPose(pose,base,smooth((elapsed-(stand?duration*.68:0))/(stand?duration*.32:duration)));
  }
  // Basic rigs apply yaw externally. Outfits already apply all three axes
  // and consume only the six joint channels.
  pose[rootTilt]=tilt(pitch,roll);
  contact(pose,actor,fall.end==null?1:1-smooth((time-fall.end)/.15));
  return pose;
 }

 function visualActor(actor,next,alpha,dt){
  if(!next||!Array.isArray(actor?.cf)||!Array.isArray(next.cf)||actor.cf.length<6||next.cf.length<6||!(dt>0&&dt<=.25)||actor.team!==next.team||!actor.cf.slice(0,6).every(Number.isFinite)||!next.cf.slice(0,6).every(Number.isFinite))return actor;
  const a=actor.cf,b=next.cf;if(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])>Math.max(5,85*dt))return actor;
  const u=clamp(alpha,0,1),cf=a.slice();
  for(let i=0;i<3;i++)cf[i]=a[i]+(b[i]-a[i])*u;
  for(let i=3;i<6;i++)cf[i]=a[i]+Math.atan2(Math.sin(b[i]-a[i]),Math.cos(b[i]-a[i]))*u;
  return {...actor,cf};
 }
 return {load,sample,list,transforms,point,gait,statesAt,poseAt,visualActor,resetTimeline,ID,hasObserved:(actor,time)=>activeObserved(actor,time).length>0,hasClips:()=>clips.size>0};
})();
