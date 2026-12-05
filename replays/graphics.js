/* Replay presentation only. No physics, recording, camera or analytics changes. */
(function(root){
'use strict';
const KEY='blr.replay.graphics.v1';
const presets={performance:{quality:'performance',background:'none',ball:'sphere',shadows:false,lighting:false},hd:{quality:'hd',background:'stadium',ball:'sphere',shadows:true,lighting:true}};
function normalize(v,fallback){return {quality:['performance','hd','custom'].includes(v?.quality)?v.quality:fallback.quality,background:['none','stadium','city'].includes(v?.background)?v.background:fallback.background,ball:['simple','sphere'].includes(v?.ball)?v.ball:fallback.ball,shadows:typeof v?.shadows==='boolean'?v.shadows:fallback.shadows,lighting:typeof v?.lighting==='boolean'?v.lighting:fallback.lighting};}
function defaults(touch){return {...presets[touch?'performance':'hd']};}
let state=defaults(typeof matchMedia==='function'&&matchMedia('(any-pointer:coarse),(max-width:760px)').matches);
try{state=normalize(JSON.parse(localStorage.getItem(KEY)||'null'),state);}catch{}
const settings=()=>state;
function attach(get,redraw){
 const quality=get('graphicsQuality'),background=get('graphicsBackground'),ball=get('graphicsBall'),shadows=get('graphicsShadows'),lighting=get('graphicsLighting');
 function sync(){quality.value=state.quality;background.value=state.background;ball.value=state.ball;shadows.checked=state.shadows;lighting.checked=state.lighting;}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}sync();redraw();}
 quality.addEventListener('change',()=>{if(quality.value==='custom')return;state={...presets[quality.value]};save();});
 for(const el of [background,ball,shadows,lighting])el.addEventListener('change',()=>{state=normalize({quality:'custom',background:background.value,ball:ball.value,shadows:shadows.checked,lighting:lighting.checked},state);save();});
 sync();
}
let skyCache=null;
function sky(ctx,w,h,s){
 const key=[w,h,s.background,s.lighting].join(':');
 if(!skyCache||skyCache.key!==key){
  const c=document.createElement('canvas');c.width=Math.max(1,Math.min(1200,Math.round(w)));c.height=Math.max(1,Math.min(800,Math.round(h)));const g=c.getContext('2d'),W=c.width,H=c.height;
  if(s.background==='none'&&!s.lighting){g.fillStyle='#172431';g.fillRect(0,0,W,H);}
  else{
   const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#091321');grad.addColorStop(.5,s.background==='city'?'#32405a':'#253d53');grad.addColorStop(1,'#101c29');g.fillStyle=grad;g.fillRect(0,0,W,H);
   const glow=g.createRadialGradient(W*.5,H*.19,0,W*.5,H*.19,Math.max(W,H)*.72);glow.addColorStop(0,s.background==='city'?'#9da4d429':'#b1dfff33');glow.addColorStop(1,'#07111c00');g.fillStyle=glow;g.fillRect(0,0,W,H);
   if(s.lighting){const shade=g.createRadialGradient(W*.5,H*.45,Math.min(W,H)*.16,W*.5,H*.45,Math.max(W,H)*.73);shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#03081099');g.fillStyle=shade;g.fillRect(0,0,W,H);}
  }
  skyCache={key,canvas:c};
 }
 ctx.drawImage(skyCache.canvas,0,0,w,h);
}
// Stylized surroundings are world-space geometry, not a reconstructed Roblox map.
let envCache=null;
function environment(poly,view,X,Z,G,L,W,mode,background){
 if(background==='none')return;
 const key=[X,Z,G,L,W,background].join(':');
 if(!envCache||envCache.key!==key){
  const faces=[],face=(pts,color,stroke)=>faces.push({pts,color,stroke,center:pts.reduce((a,p)=>a.map((v,i)=>v+p[i]/pts.length),[0,0,0])});
  const pt=(x,z,y=0)=>[X+x,G+y,Z+z];
  const quad=(x1,z1,x2,z2,y,color)=>face([pt(x1,z1,y),pt(x2,z1,y),pt(x2,z2,y),pt(x1,z2,y)],color);
  const hx=L/2,hz=W/2,margin=42;
  quad(-hx-115,-hz-115,hx+115,hz+115,-.12,'#273745');
  // Four rings of sloping spectator terraces with open corners and bright aisle bands.
  if(background==='stadium'){
   for(let side=0;side<4;side++){
    const alongX=side<2,sign=side%2?1:-1,extent=alongX?hx:hz,edge=(alongX?hz:hx)+margin;
    const p=(u,d,y)=>alongX?pt(u,sign*(edge+d),y):pt(sign*(edge+d),u,y);
    for(let tier=0;tier<5;tier++){
     const d=tier*19,y=tier*7,outer=d+19;
     face([p(-extent,d,y),p(extent,d,y),p(extent,outer,y+7),p(-extent,outer,y+7)],tier%2?'#334657':'#415568','#192b3b');
     for(let i=1;i<6;i++){const a=-extent+2*extent*i/6;face([p(a-1.3,d,y+.05),p(a+1.3,d,y+.05),p(a+1.3,outer,y+7.05),p(a-1.3,outer,y+7.05)],'#74899b');}
    }
    face([p(-extent,95,35),p(extent,95,35),p(extent,95,39),p(-extent,95,39)],'#a0c9dc');
   }
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*(hx+95),z=sz*(hz+95),y=85;
    face([pt(x-3,z),pt(x+3,z),pt(x+3,z,y),pt(x-3,z,y)],'#657c8f');
    face([pt(x,z-3),pt(x,z+3),pt(x,z+3,y),pt(x,z-3,y)],'#536c7f');
    face([pt(x-17,z,y),pt(x+17,z,y),pt(x+17,z,y+12),pt(x-17,z,y+12)],'#d8efff','#7c9faf');
    face([pt(x,z-17,y),pt(x,z+17,y),pt(x,z+17,y+12),pt(x,z-17,y+12)],'#cce4f3','#7c9faf');
   }
  }else{
   // A deterministic skyline ring, with simple lit windows on the taller buildings.
   for(let side=0;side<4;side++)for(let i=0;i<9;i++){
    const alongX=side<2,sign=side%2?1:-1,extent=(alongX?hx:hz)+125,edge=(alongX?hz:hx)+155;
    const u=-extent+(i+.5)*extent*2/9,span=extent*2/9*.73,d=28+(i%3)*9,height=34+((i*37+side*23)%90);
    const x=alongX?u:sign*edge,z=alongX?sign*edge:u,dx=alongX?span/2:d/2,dz=alongX?d/2:span/2;
    const x1=x-dx,x2=x+dx,z1=z-dz,z2=z+dz;
    face([pt(x1,z1),pt(x2,z1),pt(x2,z1,height),pt(x1,z1,height)],'#273b53');
    face([pt(x2,z2),pt(x1,z2),pt(x1,z2,height),pt(x2,z2,height)],'#273b53');
    face([pt(x1,z2),pt(x1,z1),pt(x1,z1,height),pt(x1,z2,height)],'#1c2c40');
    face([pt(x2,z1),pt(x2,z2),pt(x2,z2,height),pt(x2,z1,height)],'#33465b');
    quad(x1,z1,x2,z2,height,'#43566a');
    const fz=alongX?(sign>0?z1-.15:z2+.15):null,fx=!alongX?(sign>0?x1-.15:x2+.15):null;
    for(let j=0;j<3;j++)for(let row=0;row<3;row++){if((i+j+row)%3===0)continue;const y=height*(.2+.24*row),hh=Math.min(5,height*.10),a=u-span*.32+span*.32*j,b=a+span*.11;
     face(alongX?[pt(a,fz,y),pt(b,fz,y),pt(b,fz,y+hh),pt(a,fz,y+hh)]:[pt(fx,a,y),pt(fx,b,y),pt(fx,b,y+hh),pt(fx,a,y+hh)],(i+j+row)%2?'#cbb77a':'#779bb6');}
   }
  }
  envCache={key,faces};
 }
 const [ground,...faces]=envCache.faces;
 if(ground)poly(ground.pts,ground.color,ground.stroke,.7);
 const order=mode==='top'?faces:faces.map(f=>({f,depth:view(f.center)[2]})).sort((a,b)=>b.depth-a.depth).map(x=>x.f);
 for(const f of order)poly(f.pts,f.color,f.stroke,.7);
}
function grass(s){return s.lighting?{base:'#205637',stripes:['#347f49','#27663e'],lines:'#edf7ed'}:{base:'#1b5135',stripes:['#2c7744','#22643a'],lines:'#e5efe5'};}
// Ground-plane soft footprint: projected world ellipse rather than screen-space offset.
function shadow(poly,p,ground,radius,air=0,ball=false){
 if(!p||!p.every(Number.isFinite)||!Number.isFinite(ground))return;
 const height=Math.max(0,air),fade=1/(1+height/(ball?12:18)),spread=radius*(1+Math.min(2,height/18)*.32);
 for(let k=3;k>=1;k--){
  const r=spread*(.5+k*.29),a=(ball ? .15 : .13)*fade;
  poly(Array.from({length:16},(_,i)=>{const angle=i*Math.PI/8;return [p[0]+r*Math.cos(angle),ground+.045,p[2]+r*.8*Math.sin(angle)];}),'rgba(4,12,18,'+a.toFixed(3)+')');
 }
}
let sprite=null;
function makeBall(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=60,x=64,y=64;
 g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip();
 g.fillStyle='#e7edf1';g.fillRect(0,0,128,128);
 const polygon=(cx,cy,rad,n,angle,fill)=>{g.beginPath();for(let i=0;i<n;i++){const a=angle+2*Math.PI*i/n,X=cx+rad*Math.cos(a),Y=cy+rad*Math.sin(a);i?g.lineTo(X,Y):g.moveTo(X,Y);}g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='#71818e';g.lineWidth=1.5;g.stroke();};
 const patches=[[64,61,18,-Math.PI/2],[18,22,19,.1],[109,20,20,.6],[118,83,19,.5],[66,121,22,.1],[10,83,19,.7]];
 g.strokeStyle='#7c8995';g.lineWidth=2;for(const [px,py] of patches.slice(1)){g.beginPath();g.moveTo(64,61);g.lineTo(px,py);g.stroke();}
 for(const [px,py,rad,ang] of patches)polygon(px,py,rad,5,ang,'#273441');
 const light=g.createRadialGradient(43,35,3,64,64,65);light.addColorStop(0,'#ffffff87');light.addColorStop(.42,'#ffffff12');light.addColorStop(.75,'#0d1b2917');light.addColorStop(1,'#081421b5');g.fillStyle=light;g.fillRect(0,0,128,128);
 g.restore();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle='#142231';g.lineWidth=2;g.stroke();return c;
}
function ball(ctx,x,y,r,s){
 if(!(r>0)||![x,y,r].every(Number.isFinite))return;
 if(s.ball==='simple'){
  if(r<2){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.strokeStyle='#ffffff60';ctx.lineWidth=.8;ctx.stroke();}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();return;
 }
 // Readability floor is display-only; actual sphere size and projected center are unchanged.
 const visible=Math.max(2.75,r);if(!sprite)sprite=makeBall();
 const size=visible*128/60;ctx.drawImage(sprite,x-size/2,y-size/2,size,size);
}
root.BLRReplayGraphics=Object.freeze({settings,attach,defaults,normalize,sky,environment,grass,shadow,ball});
})(globalThis);
