/* Offline Replay Studio overlays. No changes to match state or camera. */
globalThis.CaptureReview=(()=>{
'use strict';
const cache=new WeakMap();
function last(a,t){
 let l=0,h=a.length;
 while(l<h){const m=(l+h)>>>1;if(a[m].t<=t)l=m+1;else h=m}
 return l-1;
}
const valid=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<1e6);
function build(frames){
 if(cache.has(frames))return cache.get(frames);
 const ball=[],players=new Map(),boxes=new Map(),jump={ball:[],elapsed:[],player:[],box:[]};
 function push(map,k,e){if(!map.has(k))map.set(k,[]);map.get(k).push(e)}
 for(const f of frames){
  for(const e of Array.isArray(f.protectionEvents)?f.protectionEvents:[]){
   if(!Number.isFinite(e?.t))continue;
   if(e.kind==='ball'){
    const delta=e.state==='expiry'&&Number.isFinite(e.expiry)&&Number.isFinite(e.serverAt)?e.expiry-e.serverAt:null;
    ball.push({t:e.t,delta});
    if(delta!==null)jump[delta>0?'ball':'elapsed'].push(e);
   }else if(e.kind==='player'&&e.playerId!=null){
    push(players,String(e.playerId),e);
    if(e.state==='active')jump.player.push(e);
   }
  }
  for(const e of Array.isArray(f.hitboxEvents)?f.hitboxEvents:[]){
   if(!Number.isFinite(e?.t)||!Number.isSafeInteger(e.id))continue;
   if(e.state!=='end'&&(!['start','update'].includes(e.state)||!valid(e.cf,6)||!valid(e.size,3)||!e.size.every(x=>x>0&&x<1000)))continue;
   push(boxes,e.id,e);
   if(e.state==='start')jump.box.push(e);
  }
 }
 const sort=(a,b)=>a.t-b.t;
 for(const a of [ball,...players.values(),...boxes.values(),...Object.values(jump)])a.sort(sort);
 const starts=[...boxes.values()].filter(a=>a[0].state==='start').sort((a,b)=>sort(a[0],b[0]));
 const data={ball,players,starts,jump};cache.set(frames,data);return data;
}
function at(data,t){
 const b=data.ball[last(data.ball,t)];
 const remaining=b?.delta==null?null:Math.max(0,b.delta-(t-b.t));
 const active=new Set(),bounds=[];
 for(const [id,a] of data.players)if(a[last(a,t)]?.state==='active')active.add(id);
 for(const a of data.starts){
  if(a[0].t>t)break;
  if(a.at(-1).state==='end'&&a.at(-1).t<=t)continue;
  const e=a[last(a,t)];
  if(e&&e.state!=='end')bounds.push(e);
 }
 return {remaining,active,bounds};
}
function corners(e,basis){
 const {right,up,forward}=basis(e.cf);
 return Array.from({length:8},(_,i)=>[0,1,2].map(k=>e.cf[k]+
  ((i&1?1:-1)*right[k]*e.size[0]+(i&2?1:-1)*up[k]*e.size[1]-(i&4?1:-1)*forward[k]*e.size[2])/2));
}
function jumpTo(list,t,dir){
 const i=dir>0?last(list,t+.0005)+1:last(list,t-.0005);
 return list[i]?.t??null;
}
function connect($,redraw,seek){
 const panel=$('captureReview'),choice=$('capturePick'),ball=$('captureBall'),player=$('capturePlayer'),box=$('captureBox');
 let data=null,time=0;
 function move(dir){
  if(!data)return;
  const key=choice.value,next=jumpTo(data.jump[key],time,dir);
  if(next===null)return;
  (key==='box'?box:key==='player'?player:ball).checked=true;
  seek(next);
 }
 $('capturePrev').onclick=()=>move(-1);$('captureNext').onclick=()=>move(1);
 for(const el of [ball,player,box,choice])el.onchange=redraw;
 panel.ontoggle=redraw;
 return function draw({frames,t,offline,ctx,line,project,basis,actors,position,radius}){
  panel.hidden=!offline;
  if(!offline||!panel.open)return;
  const d=build(frames);
  if(d!==data){
   data=d;
   for(const opt of choice.options){
    const count=d.jump[opt.value].length;
    opt.textContent=opt.dataset.label+' ('+count+')';opt.disabled=!count;
   }
   choice.value=Object.keys(d.jump).find(k=>d.jump[k].length)||'ball';
   box.disabled=!d.starts.length;player.disabled=!d.players.size;ball.disabled=!d.ball.length;
   $('captureNote').textContent=(d.starts.length?'Orange outlines show recorded part bounds.':'No hitbox starts recorded.')+' Ball timing uses the recorded server clock. It cannot confirm a save or a steal.';
  }
  time=t;
  const list=d.jump[choice.value]||[];
  $('capturePrev').disabled=jumpTo(list,t,-1)===null;
  $('captureNext').disabled=jumpTo(list,t,1)===null;
  const {remaining,active,bounds}=at(d,t);
  const text=remaining==null?'Unknown':remaining>0?Math.ceil(remaining*1000)+' ms':'Elapsed';
  const status='Ball · '+text+'   /   Active players · '+(d.players.size?active.size:'—')+'   /   Bounds · '+(d.starts.length?bounds.length:'—');
  if($('captureState').textContent!==status)$('captureState').textContent=status;
  ctx.save();
  if(box.checked)for(const e of bounds){
   const v=corners(e,basis);
   for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit))line(v[i],v[i|bit],'#ffb451',1.6);
  }
  if(player.checked)for(const {p} of actors){
   if(!active.has(String(p.replaySessionId??p.id)))continue;
   const [x,y,z]=p.cf;
   for(let k=0;k<32;k++){
    const pt=i=>[x+2.5*Math.cos(i*Math.PI/16),y-2.8,z+2.5*Math.sin(i*Math.PI/16)];
    line(pt(k),pt(k+1),'#d396ff',3);
   }
  }
  const q=ball.checked&&!ball.disabled&&position&&project(position);
  if(q&&radius>0&&Number.isFinite(radius)){
   const [x,y]=q,r=Math.max(7,radius+4);
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=2.5;
   ctx.strokeStyle=remaining==null?'#bbc5cb':remaining>0?'#ff7078':'#62f1be';ctx.stroke();
   ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.lineWidth=4;
   ctx.strokeStyle='#111827';ctx.fillStyle='white';ctx.strokeText(text,x,y-r-6);ctx.fillText(text,x,y-r-6);
  }
  ctx.restore();
 };
}
return {build,at,corners,jumpTo,connect};
})();
