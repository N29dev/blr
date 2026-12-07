/* Optional local v28 particle rendering. Approximate visuals; no gameplay inference. */
globalThis.ReplayParticles=(()=>{
"use strict";
const approved=new Set(["94057850298946","121387908700877","112149466636658","75480735597957","128968808274859","71368035384151","110243778873019","77457178437573","84386182302017","127828914727993","86039320950884","93499680810325","79983848818222","119191010599945","81537091579837","119165337729837","100531707775489","138814759358067","86688720553559","133357141836024","97128149942255","81602067825969","76257021126850","72176448398485","13802408466","91717715273892","111518636252519"]),cache=new Map(),models=new WeakMap();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),num=(x,d=0)=>Number.isFinite(x)?x:d;
const vec=(x,n)=>Array.isArray(x)&&x.length>=n&&x.slice(0,n).every(Number.isFinite);
const asset=x=>String(x||"").match(/(?:rbxassetid:\/\/|[?&]id=)(\d+)/)?.[1]||"";
const range=(v,u,d=0)=>Array.isArray(v)?num(v[0],d)+(num(v[1],d)-num(v[0],d))*u:num(v,d);
function curve(v,u,defaults){if(!Array.isArray(v)||!Array.isArray(v[0]))return defaults;let a=v[0],b=a;for(const x of v.slice(1)){if(!Array.isArray(x))continue;b=x;if(u<=num(b[0]))break;a=b}const f=clamp((u-num(a[0]))/Math.max(.0001,num(b[0])-num(a[0])),0,1);return defaults.map((d,i)=>num(a[i+1],d)+(num(b[i+1],d)-num(a[i+1],d))*f)}
function random(id,k,j){let x=Math.imul(id,73856093)^Math.imul(k,19349663)^Math.imul(j,83492791);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296}
function build(side){
 const defs=new Map(),anchors=new Map(),emitters=new Map();
 const events=side.chunks.flatMap(c=>c.events);if(events.length>25000)throw Error("VFX event limit");
 for(const e of events)if(e?.type==="definition"&&Number.isSafeInteger(e.id))defs.set(e.id,e.properties||{});
 for(const e of events){if(!e||!Number.isSafeInteger(e.id)||!Number.isFinite(e.t)||e.t<0||e.t>3600)continue;
  const p=e.properties||{};
  if(e.type==="add"||e.type==="baseline"){
   if(e.class==="Part"&&vec(p.CFrame,12))anchors.set(e.id,{samples:[{t:e.t,m:p.CFrame}],end:Infinity});
   if(e.class==="ParticleEmitter"&&Number.isSafeInteger(e.parent?.id)){
    const base={...defs.get(e.definitionId),...p};
    const life=clamp(Math.max(range(base.Lifetime,0,1),range(base.Lifetime,1,1)),.001,15);
    emitters.set(e.id,{id:e.id,anchor:e.parent.id,start:e.t,end:Infinity,base,name:e.name,life,changes:[],intervals:[]});
   }
  }else if(e.type==="update"){
   const a=anchors.get(e.id),o=emitters.get(e.id);if(a&&vec(p.CFrame,12))a.samples.push({t:e.t,m:p.CFrame});
   if(o&&(typeof p.Enabled==="boolean"||Number.isFinite(p.Rate)))o.changes.push({t:e.t,p});
  }else if(e.type==="remove"){const a=anchors.get(e.id),o=emitters.get(e.id);if(a)a.end=e.t;if(o)o.end=e.t}
 }
 const buckets=new Map(),tracks=[];
 for(const a of anchors.values())a.samples.sort((a,b)=>a.t-b.t);
 const duration=clamp(num(side.meta?.duration),0,3600);
 for(const o of emitters.values()){
  if(!anchors.has(o.anchor)||o.start>duration)continue;
  o.end=Math.min(o.end,duration);o.changes.sort((a,b)=>a.t-b.t);
  let enabled=o.base.Enabled!==false,start=o.start;
  for(const c of o.changes){if(typeof c.p.Enabled!=="boolean"||enabled===c.p.Enabled)continue;if(enabled&&c.t>start)o.intervals.push([start,c.t]);start=c.t;enabled=c.p.Enabled}
  if(enabled&&o.end>start)o.intervals.push([start,o.end]);
  const h=o.base.emissionHints||{},at=o.start+clamp(num(h.EmitDelay),0,10),length=clamp(num(h.EmitDuration),0,15);
  if(length>0){if(o.changes.some(c=>typeof c.p.Enabled==="boolean"))o.intervals=o.intervals.map(([a,b])=>[a,Math.min(b,at+length)]).filter(([a,b])=>b>a);else o.intervals=at<o.end?[[at,Math.min(o.end,at+length)]]:[];}
  o.burst=length<=0?clamp(Math.floor(num(h.EmitCount)),0,100):0;o.burstAt=at;
  const life=o.life/clamp(num(o.base.TimeScale,1),.01,10);
  if(o.intervals.length===0&&!o.burst)continue;
  tracks.push(o);
  for(let b=Math.floor(o.start);b<=Math.ceil(Math.min(duration,o.end+life));b++){if(!buckets.has(b))buckets.set(b,[]);buckets.get(b).push(o)}
 }
 return {anchors,tracks,buckets};
}
function getModel(side){if(!side)return null;if(!models.has(side)){try{models.set(side,build(side))}catch(e){console.warn("Replay particle data skipped:",e);models.set(side,null)}}return models.get(side)}
function matrix(a,t){const s=a.samples;let l=0,r=s.length-1;while(l<r){const m=Math.ceil((l+r)/2);if(s[m].t<=t)l=m;else r=m-1}const x=s[l],y=s[Math.min(l+1,s.length-1)],u=clamp((t-x.t)/Math.max(.001,y.t-x.t),0,1);return x.m.map((v,i)=>i<3?v+(y.m[i]-v)*u:v)}
const localTextures=new Map();let localPixels=0;
function texture(id,redraw){if(localTextures.has(id))return localTextures.get(id);if(!approved.has(id))return null;let entry=cache.get(id);if(!entry){const img=new Image();entry={img,ready:false};cache.set(id,entry);img.onload=()=>{entry.ready=img.naturalWidth>0&&img.naturalWidth*img.naturalHeight<=16*1024*1024;if(entry.ready)redraw?.()};img.onerror=()=>{entry.ready=false;redraw?.()};img.src="/replays/assets/textures/"+id+".png"}return entry.ready?entry.img:null}
function textureIds(side){return [...new Set((side?.chunks||[]).flatMap(c=>(c.events||[]).map(e=>asset(e?.properties?.Texture))).filter(Boolean))].sort()}
function coverage(side){const ids=textureIds(side),available=ids.filter(id=>approved.has(id)||localTextures.has(id));return {total:ids.length,available:available.length,loaded:ids.filter(id=>localTextures.has(id)||cache.get(id)?.ready).length,missing:ids.filter(id=>!approved.has(id)&&!localTextures.has(id))}}
async function importTextures(files){let added=0;for(const file of files){const id=file.name.match(/^(\d+)\.(?:png|jpe?g|webp|gif)$/i)?.[1];if(!id||file.size>16*1024*1024)continue;const url=URL.createObjectURL(file),img=new Image();try{await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});const pixels=img.naturalWidth*img.naturalHeight,previous=localTextures.get(id),previousPixels=previous?previous.naturalWidth*previous.naturalHeight:0;if(!pixels||pixels>16*1024*1024||localPixels-previousPixels+pixels>48*1024*1024)continue;localTextures.set(id,img);localPixels+=pixels-previousPixels;added++}catch{}finally{URL.revokeObjectURL(url)}}return added}

let tintCanvas,tintCtx;
function draw(ctx,side,t,project,pixelsPerStud,redraw,budget=1800){
 const m=getModel(side);if(!m||!Number.isFinite(t))return 0;
 const active=m.buckets.get(Math.floor(t))||[],particles=[];
 for(let i=active.length-1;i>=0&&particles.length<budget;i--){const o=active[i],p=o.base;if(t<o.start||t>o.end+o.life/clamp(num(p.TimeScale,1),.01,10))continue;
  let rate=num(p.Rate);for(const c of o.changes){if(c.t>t)break;if(Number.isFinite(c.p.Rate))rate=c.p.Rate}
  rate=clamp(rate,0,300);
  const scale=clamp(num(p.TimeScale,1),.01,10),births=[],max=100;
  if(rate>0)for(const [a,b] of o.intervals){if(a>t||b<t-o.life/scale)continue;const first=Math.max(0,Math.ceil((t-o.life/scale-a)*rate)),last=Math.min(Math.floor((t-a)*rate),Math.ceil((b-a)*rate)-1);for(let k=last;k>=first&&births.length<max;k--)births.push([a+k/rate,k+Math.round(a*1000)])}
  if(o.burst&&o.burstAt<=t&&o.burstAt<=o.end&&t-o.burstAt<=o.life/scale)for(let k=0;k<Math.min(o.burst,max)&&births.length<max;k++)births.push([o.burstAt,100000+k]);
  for(const [b,k] of births){if(particles.length>=budget)break;const life=clamp(range(p.Lifetime,random(o.id,k,1),1),.001,15),age=(t-b)*scale;if(age<0||age>=life)continue;const u=age/life,anchor=matrix(m.anchors.get(o.anchor),p.LockedToPart?t:b);
   const dir=({Top:[0,1,0],Bottom:[0,-1,0],Front:[0,0,-1],Back:[0,0,1],Left:[-1,0,0],Right:[1,0,0]})[String(p.EmissionDirection).split(".").pop()]||[0,1,0];
   const spread=vec(p.SpreadAngle,2)?p.SpreadAngle:[0,0],tangent=Math.abs(dir[1])>.5?[1,0,0]:[0,1,0],side=[dir[1]*tangent[2]-dir[2]*tangent[1],dir[2]*tangent[0]-dir[0]*tangent[2],dir[0]*tangent[1]-dir[1]*tangent[0]],ax=(random(o.id,k,2)*2-1)*spread[0]*Math.PI/180,ay=(random(o.id,k,3)*2-1)*spread[1]*Math.PI/180,v=dir.map((d,i)=>d*Math.cos(ax)*Math.cos(ay)+tangent[i]*Math.sin(ax)+side[i]*Math.sin(ay)),norm=1,velocity=range(p.Speed,random(o.id,k,5)),drag=Math.max(0,num(p.Drag)),travel=drag?(1-Math.exp(-drag*age))/drag:age,acc=vec(p.Acceleration,3)?p.Acceleration:[0,0,0];
   const pos=anchor.slice(0,3).map((x,i)=>x+(anchor[3+i*3]*v[0]+anchor[4+i*3]*v[1]+anchor[5+i*3]*v[2])/norm*velocity*travel+.5*acc[i]*age*age);
   const q=project(pos);if(!q||!vec(q,3))continue;
   const size=clamp(curve(p.Size,u,[1])[0]*pixelsPerStud(q,pos),.3,Math.max(ctx.canvas.width,ctx.canvas.height)*2),alpha=clamp(1-curve(p.Transparency,u,[0])[0],0,1);
   if(alpha<=.002)continue;const col=curve(p.Color,u,[1,1,1]).map(x=>Math.round(clamp(x,0,1)*255));
   particles.push({q,p,u,size,alpha,col,id:o.id,k,name:o.name});
  }
 }
 particles.sort((a,b)=>b.q[2]-a.q[2]);
 ctx.save();
 for(const a of particles){const {q,p,u,size,alpha,col,id,k,name}=a;const img=texture(asset(p.Texture),redraw);
  ctx.save();ctx.translate(q[0],q[1]);ctx.rotate((range(p.Rotation,random(id,k,7))+range(p.RotSpeed,random(id,k,9))*u*range(p.Lifetime,.5,1))*Math.PI/180);ctx.globalAlpha=alpha;ctx.globalCompositeOperation=num(p.LightEmission)>.5?"lighter":"source-over";
  const squash=clamp(curve(p.Squash,u,[0])[0],-2,2);ctx.scale(Math.pow(2,squash),Math.pow(2,-squash));
  if(img){
   const n=/Grid8x8/.test(p.FlipbookLayout)?8:/Grid4x4/.test(p.FlipbookLayout)?4:/Grid2x2/.test(p.FlipbookLayout)?2:1;
   let f=String(p.FlipbookMode).includes("OneShot")?Math.min(n*n-1,Math.floor(u*n*n)):Math.floor(u*range(p.Lifetime,.5,1)*range(p.FlipbookFramerate,.5,1));if(p.FlipbookStartRandom)f+=Math.floor(random(id,k,8)*n*n);f=((f%(n*n))+n*n)%(n*n);
   const w=img.naturalWidth/n,h=img.naturalHeight/n;
   if(col.every(c=>c===255)){ctx.drawImage(img,(f%n)*w,Math.floor(f/n)*h,w,h,-size/2,-size/2,size,size)}
   else{
    if(!tintCanvas){tintCanvas=document.createElement("canvas");tintCtx=tintCanvas.getContext("2d")}
    const sw=Math.min(256,Math.max(1,Math.round(w))),sh=Math.min(256,Math.max(1,Math.round(h)));
    tintCanvas.width=sw;tintCanvas.height=sh;tintCtx.drawImage(img,(f%n)*w,Math.floor(f/n)*h,w,h,0,0,sw,sh);
    tintCtx.globalCompositeOperation="multiply";tintCtx.fillStyle="rgb("+col.join(",")+")";tintCtx.fillRect(0,0,sw,sh);
    tintCtx.globalCompositeOperation="destination-in";tintCtx.drawImage(img,(f%n)*w,Math.floor(f/n)*h,w,h,0,0,sw,sh);
    ctx.drawImage(tintCanvas,-size/2,-size/2,size,size);
   }
  }else{
   const n=String(name||"").toLowerCase(),rgb=col.join(",");
   if(/wind|^w$|slash|streak|^sh/.test(n)){ctx.strokeStyle="rgba("+rgb+",.72)";ctx.lineWidth=Math.max(.6,size*.055);ctx.beginPath();ctx.ellipse(0,0,size*.46,size*.19,0,-2.5,.8);ctx.stroke();ctx.strokeStyle="rgba("+rgb+",.25)";ctx.lineWidth=Math.max(.6,size*.12);ctx.stroke()}
   else if(/star|spark/.test(n)){ctx.fillStyle="rgba("+rgb+",.85)";ctx.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4,r=size*(j%2?.09:.48);if(j)ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill()}
   else{const g=ctx.createRadialGradient(0,0,0,0,0,size/2);g.addColorStop(0,"rgba("+rgb+",.85)");g.addColorStop(.4,"rgba("+rgb+",.4)");g.addColorStop(1,"rgba("+rgb+",0)");ctx.fillStyle=g;ctx.fillRect(-size/2,-size/2,size,size)}
  }
  ctx.restore();
 }ctx.restore();return particles.length;
}
return {draw,getModel,coverage,importTextures};
})();
