import {createFlightView} from './flight-3d.mjs?v=19';
import {AIKU as defs,aikuCheck,aikuShot,motionPosition,dashStop,guided} from '../engine/styles/aiku.mjs?v=1';
import {previewControls,bindPreviewPlayback} from './preview-playback.mjs?v=1';
import {PHYSICS} from './physics-model.mjs?v=6';
// Local numerical interpretations of Aiku v480. Not a reconstruction of the server.
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
const rad=d=>d*Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const slug=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const fmt=n=>Number(n).toFixed(2);
function settings(root){const d=el('details');d.append(el('summary','Simulation settings'));root.append(d);d.open=true;return d;}
function range(root,label,min,max,value,step=1){const l=el('label'),i=el('input'),o=el('output');l.style.cssText='display:block;margin:7px 0;font-size:.8rem';i.type='range';i.min=min;i.max=max;i.value=value;i.step=step;i.setAttribute('aria-label',label);i.style.width='100%';l.append(el('span',label+' · '),o,i);const update=()=>o.value=String(i.value);i.addEventListener('input',update);update();root.append(l);return i;}
function select(root,label,items){const l=el('label'),i=el('select');l.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0;font-size:.8rem';i.setAttribute('aria-label',label);for(const [v,t] of items){const o=el('option',t);o.value=v;i.append(o);}l.append(el('span',label),i);root.append(l);return i;}
const accept=root=>select(root,'Response scenario',[['yes','Accepted'],['no','Rejected']]);
function renderPlan(root,name,d){
 const movement=d.kind==='movement',dash=name==='Total Clearance',lateral=name==='Snake Deflect',aerial=movement&&!dash,buff=d.kind==='buff';
 const cv=el('canvas');cv.width=760;cv.height=aerial?420:300;cv.style.cssText='display:block;width:100%;height:auto;border-radius:8px;background:#132e26;border:1px solid #38594b';cv.setAttribute('role','img');cv.setAttribute('aria-label',name+' numerical movement or ability-state diagram');root.append(cv);
 const status=el('p');status.setAttribute('role','status');status.style.fontWeight='600';root.append(status);
 const controls=previewControls(),scrub=el('input');scrub.type='range';scrub.min=0;scrub.step=.001;scrub.value=0;scrub.style.flex='1';scrub.setAttribute('aria-label','Elapsed time');controls.bar.append(scrub);root.append(controls.bar);
 const s=settings(root),side=lateral?select(s,'Selected side',[['1','Right'],['-1','Left']]):null,body=movement?range(s,'Body yaw (°)',-180,180,0):null,dist=dash?range(s,'Opponent distance (studs)',0,70,45,.1):name==='Forced Defense'?range(s,'Ball distance (studs)',0,30,12,.1):d.kind==='defense'?range(s,'Opponent distance (studs)',0,45,20,.1):null,bearing=dash?range(s,'Opponent bearing (°)',-180,180,0):null,outcome=!buff?accept(s):null,resp=aerial?range(s,'Response delay (scenario s)',.05,.5,.3,.01):null,adapted=name==='Serpentine Radar'?select(s,'Adaptation / flow',[['ready','Fully adapted, no flow'],['notready','Not adapted or in flow']]):null;
 const duration=d.time??1;
 scrub.max=duration;let t=0;
 const ctx=cv.getContext('2d');
 function render(time){t=clamp(time,0,duration);scrub.value=t;
  const requested=outcome?.value!=='no',angle=+(body?.value||0),distance=+(dist?.value||0),bearingValue=+(bearing?.value||0),response=+(resp?.value||.3),valid=!aikuCheck(name,{adapted:adapted?adapted.value==='ready':undefined,ballDistance:dist?distance:undefined,enemyDistance:dist?distance:undefined,side:side?+side.value:undefined}),stop=dash?dashStop(distance,bearingValue,angle):Infinity,found=dash&&(stop<d.moveTime||Math.hypot(distance*Math.cos(rad(bearingValue))-d.distance*Math.cos(rad(angle)),distance*Math.sin(rad(bearingValue))-d.distance*Math.sin(rad(angle)))<=d.range);
  const hit=requested&&valid&&(!dash||found),opts={side:+(side?.value||1),body:angle,hit,response,stop:found?stop:Infinity},p=movement?motionPosition(name,t,opts):[0,0,0];
  if(!ctx)return;const W=cv.width,H=cv.height,topH=aerial?255:H,scale=dash?Math.min(3.6,135/Math.max(28,distance)):movement?3.6:Math.min(5.8,135/Math.max(1,distance)),cx=W/2,cy=topH/2;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#132e26';ctx.fillRect(0,0,W,H);
  const line=(x,y,X,Y,col,w=1)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();};
  const dot=(x,y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  const label=(x,y,v,col='#d9e8e2')=>{ctx.font='13px system-ui';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,x,y);};
  const xy=q=>[cx+q[0]*scale,cy+q[1]*scale];
  for(let i=-20;i<=20;i++){line(cx+i*10*scale,0,cx+i*10*scale,topH,'#254a3c');line(0,cy+i*10*scale,W,cy+i*10*scale,'#254a3c');}
  label(85,20,'Top view · studs');
  if(movement){let prev=xy([0,0]);for(let i=1;i<=100;i++){const q=xy(motionPosition(name,duration*i/100,opts));line(...prev,...q,i/100*duration<=t?'#7bd4ff':'#426d77',2);prev=q;}
   const h=rad(angle);line(cx,cy,cx+Math.cos(h)*35,cy+Math.sin(h)*35,'#f1bc72',2);dot(cx,cy,4,'#688ca3');
  }
  const [px,py]=xy(p);dot(px,py,10,'#72baff');label(px,py-17,'Aiku');
  if(dist){const [ex,ey]=xy([distance*Math.cos(rad(bearingValue)),distance*Math.sin(rad(bearingValue))]);dot(ex,ey,9,'#ed8585');label(ex,ey-16,name==='Forced Defense'?'Ball holder / ball':'Opponent');if(name==='Forced Defense')dot(ex+5,ey+5,4,'#fff');
   const R=d.ballRange??d.range;ctx.beginPath();ctx.arc(px,py,R*scale,0,Math.PI*2);ctx.strokeStyle='#e6bd7b';ctx.lineWidth=1.5;ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([]);
  }
  if(aerial){line(0,topH,W,topH,'#658f7d');const ground=H-28,X=85,sc=Math.min(5,(H-topH-55)/Math.max(1,...Array.from({length:101},(_,i)=>motionPosition(name,duration*i/100,opts)[2])));label(85,topH+20,'Side view · height');line(10,ground,W-10,ground,'#87ab99');let old=[X,ground];for(let i=1;i<=100;i++){const q=motionPosition(name,duration*i/100,opts),now=[X+Math.hypot(q[0],q[1])*sc,ground-q[2]*sc];line(...old,...now,i/100*duration<=t?'#7bd4ff':'#426d77',2);old=now;}dot(X+Math.hypot(p[0],p[1])*sc,ground-p[2]*sc,8,'#72baff');label(630,topH+28,'Height '+fmt(p[2])+' studs');}
  if(buff){const active=valid&&t<duration;ctx.fillStyle='#29483b';ctx.fillRect(155,H-42,450,12);ctx.fillStyle=active?'#7dd9aa':'#65726f';ctx.fillRect(155,H-42,450*(active?1-t/duration:0),12);label(W/2,H-52,active?'ACTIVE · '+fmt(duration-t)+' s remaining':'INACTIVE');}
  const phase=buff?valid?(t<duration?'State active':'State expired'):'Activation rejected':!valid?'Activation rejected: outside range':dash?(found&&t>=stop?(hit?'Target found; request sent':'Target found; response rejected'):t>=.5?'No target found':'Dash / scan'):aerial?(t>=response?(hit?'Response accepted (outgoing velocity unresolved)':'No follow-up'):'Initial velocity'):t>=duration?(hit?'Request accepted (server result unresolved)':'Request rejected'):'Activation / request';
  status.textContent=fmt(t)+' / '+fmt(duration)+' s · '+phase+(movement?' · '+fmt(Math.hypot(p[0],p[1]))+' studs horizontal':'');
 }
 const playback=bindPreviewPlayback({...controls,host:root,duration:()=>duration,read:()=>t,render});
 scrub.addEventListener('input',()=>{playback.pause();render(+scrub.value);});s.addEventListener('input',()=>{playback.pause();render(0);});render(0);
}
function stationary(y,time,end){return {points:[{t:0,x:0,y,z:0},{t:Math.max(.001,time),x:0,y,z:0}],t:Math.max(.001,time),end};}
function prefix(result,delay,label){if(!delay)return {...result,launchLabel:label};const first=result.points[0],points=[{...first,t:0},...result.points.map(p=>({...p,t:p.t+delay}))];return {...result,points,t:result.t+delay,landing:result.landing?{...result.landing,t:result.landing.t+delay}:null,launchLabel:label};}
function renderBall(root,name,d){
 const pass=d.kind==='pass',view=createFlightView(root,{cameraAim:!pass}),s=settings(root),outcome=accept(s),target=pass?range(s,'Receiver separation (studs)',5,d.receiverRange,70):null,bearing=pass?range(s,'Receiver bearing (°)',-89,89,0):null,yaw=!pass?range(s,'Camera yaw (°)',-180,180,0):null,elev=!pass?range(s,'Camera elevation (°)',-45,75,15):null,height=range(s,'Launch world Y (studs)',name==='Snake Interception'||pass?14:10,60,pass||name==='Snake Interception'?20:12,.5),delay=d.time==null?range(s,'Response delay (scenario s)',0,d.cleanup??d.guideTime,.3,.05):null,dist=name==='Venom Clearance'?range(s,'Opponent distance (studs)',0,45,20,.1):null,chem=name==='Selfish Captain'?select(s,'Chemistry context',[['armed','Sae chemistry armed'],['unarmed','Not armed']]):null;
 const status=el('p');root.append(status);
 function update(){const y=+height.value,wait=d.time??+delay.value,valid=!aikuCheck(name,{enemyDistance:dist?+dist.value:undefined,chem:chem?chem.value==='armed':undefined}),ok=outcome.value==='yes'&&valid;
  status.textContent=!valid?'Activation conditions not met.':!ok?'Response rejected: no ball launch.':(d.time?'Configured cutscene duration, represented as stationary delay; actual cinematic omitted. ':'Response delay is a scenario, not measured startup. ')+(pass?'Guidance begins after interception.':'Launch shown only after accepted response.');
  if(!ok){view.setFlight(stationary(y,wait||.1,status.textContent));return;}
  if(pass){view.setFlight(guided(+target.value,+bearing.value,y,wait));return;}
  const result=aikuShot(name,{elevation:+elev.value,yaw:+yaw.value,launchY:y,postLanding:2});
  view.setFlight(prefix(result,wait,'Response / launch'));
 }
 s.addEventListener('input',update);update();
}
export function aikuEmbedOptions(entries,{ability,kit,variant,type}={}){
 const rows=[],seen=new Set();for(const entry of entries){
  const d=defs[entry.name];if(!d||ability&&slug(entry.name)!==slug(ability)||kit&&entry.kit!==kit||variant&&slug(entry.variant)!==slug(variant)||type&&d.kind!==type)continue;
  const id=['aiku',slug(entry.name),entry.kit,slug(entry.variant),d.kind,'1'].join('--');if(seen.has(id))continue;seen.add(id);
  const node=el('details');node.className='am-box';const label=d.kind==='shot'?'3D conditional clearance':d.kind==='pass'?'3D guided aerial clearance':d.kind==='movement'?'2D movement timeline':d.kind==='buff'?'State duration':'Defensive activation';
  node.append(el('summary',label),el('p',d.note),el('p','Cooldown: '+d.cd+' s · '+entry.input+' · '+entry.variant));let initialized=false;node.addEventListener('toggle',()=>{if(!node.open||initialized)return;initialized=true;if(d.kind==='shot'||d.kind==='pass')renderBall(node,entry.name,d);else renderPlan(node,entry.name,d);});
  rows.push({id,style:'aiku',ability:entry.name,kit:entry.kit,variant:entry.variant,kind:d.kind,label,node,branch:''});
 }return rows;
}

