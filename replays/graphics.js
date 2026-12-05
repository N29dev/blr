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
function horizonGround(ctx,w,h,cam,focal,mode,ground,background){
 if(background!=='stadium')return;
 const near='#285a3d',far='#526d63';
 if(mode==='top'){ctx.fillStyle=near;ctx.fillRect(0,0,w,h);return;}
 if(!cam||!(focal>0)||!(cam.pos[1]>ground))return;
 // The sign of a camera ray's vertical component determines whether it
 // intersects an infinite horizontal plane. Clip in screen space, not
 // against a huge world-space mesh (which could overflow near-plane projection).
 const nx=cam.right[1],ny=-cam.up[1],offset=cam.forward[1]*focal;
 const distance=([x,y])=>nx*(x-w/2)+ny*(y-h/2)+offset;
 const corners=[[0,0],[w,0],[w,h],[0,h]],out=[];
 for(let j=0;j<4;j++){
  const a=corners[j],b=corners[(j+1)%4],da=distance(a),db=distance(b);
  if(da<=0)out.push(a);
  if((da<0&&db>0)||(da>0&&db<0)){const u=da/(da-db);out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}
 }
 if(out.length<3)return;
 const n=Math.hypot(nx,ny);
 ctx.fillStyle=near;
 if(n>1e-6){
  const x=w/2-nx*offset/(n*n),y=h/2-ny*offset/(n*n),span=focal*.65/n;
  const grad=ctx.createLinearGradient(x,y,x-nx/n*span,y-ny/n*span);
  grad.addColorStop(0,far);grad.addColorStop(.25,'#3d6650');grad.addColorStop(1,near);ctx.fillStyle=grad;
 }
 ctx.beginPath();out.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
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
// A spherical football mesh: 12 pentagons and 20 hexagons from a truncated
// icosahedron. Project and clip its curved panels every frame, not a flat sprite.
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit3=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n);};
const mix3=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function footballMesh(){
 const phi=(1+Math.sqrt(5))/2,verts=[];
 for(const a of [-1,1])for(const b of [-phi,phi])verts.push([0,a,b],[a,b,0],[b,0,a]);
 const near=(i,j)=>Math.abs(Math.hypot(...verts[i].map((x,k)=>x-verts[j][k]))-2)<1e-6;
 const cut=(i,j)=>unit3(mix3(verts[i],verts[j],1/3));
 const faces=[];
 function add(corners,dark){
  const points=[];
  for(let i=0;i<corners.length;i++)for(let j=0;j<5;j++)points.push(unit3(mix3(corners[i],corners[(i+1)%corners.length],j/5)));
  faces.push({dark,points});
 }
 for(let i=0;i<verts.length;i++){
  const n=unit3(verts[i]),u=unit3(cross3(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),v=cross3(n,u);
  const pts=verts.map((_,j)=>j).filter(j=>near(i,j)).map(j=>cut(i,j));
  pts.sort((a,b)=>Math.atan2(dot3(a,v),dot3(a,u))-Math.atan2(dot3(b,v),dot3(b,u)));add(pts,true);
 }
 for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(near(i,j)&&near(j,k)&&near(k,i))add([cut(i,j),cut(j,i),cut(j,k),cut(k,j),cut(k,i),cut(i,k)],false);
 return faces;
}
const footballFaces=footballMesh();
const worldBasis={right:[1,0,0],up:[0,1,0],forward:[0,0,-1]};
function ballView(cam,position,top){
 if(top)return {right:[1,0,0],up:[0,0,-1],toward:[0,1,0]};
 if(!cam)return {right:[1,0,0],up:[0,1,0],toward:[0,0,1]};
 const delta=cam.pos.map((x,i)=>x-position[i]),toward=Math.hypot(...delta)>1e-6?unit3(delta):cam.forward.map(x=>-x);
 const parallel=dot3(cam.right,toward),side=cam.right.map((x,i)=>x-parallel*toward[i]);
 const right=Math.hypot(...side)>1e-6?unit3(side):unit3(cross3(cam.up,toward));
 return {right,up:unit3(cross3(toward,right)),toward};
}
function surfacePoint(p,orientation,view){
 const v=orientation.right.map((x,i)=>x*p[0]+orientation.up[i]*p[1]-orientation.forward[i]*p[2]);
 return [dot3(v,view.right),dot3(v,view.up),dot3(v,view.toward)];
}
function visiblePanel(points){
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],av=a[2]>=0,bv=b[2]>=0;
  if(av)out.push(a);
  if(av!==bv)out.push(unit3(mix3(a,b,a[2]/(a[2]-b[2]))));
 }
 return out;
}
function ball(ctx,x,y,r,s,orientation=null,view=null){
 if(!(r>0)||![x,y,r].every(Number.isFinite))return;
 if(s.ball==='simple'){
  if(r<2){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.strokeStyle='#ffffff60';ctx.lineWidth=.8;ctx.stroke();}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();return;
 }
 const R=Math.max(2.75,r);
 // The sphere center and world-size projection are unchanged; minimum visual radius aids readability.
 ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.clip();
 ctx.fillStyle='#e7edf1';ctx.fillRect(-R,-R,R*2,R*2);
 if(R>=2.75){
  const o=orientation||worldBasis,v=view||{right:[1,0,0],up:[0,1,0],toward:[0,0,1]};
  ctx.lineJoin='round';ctx.lineWidth=Math.min(.8,Math.max(.25,R*.025));ctx.strokeStyle='#78848e';
  for(const f of footballFaces){
   if(R<6&&!f.dark)continue;
   const surface=R<6?f.points.filter((_,i)=>i%5===0):f.points;
   const pts=visiblePanel(surface.map(p=>surfacePoint(p,o,v)));
   if(pts.length<3)continue;
   ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0]*R,-p[1]*R):ctx.moveTo(p[0]*R,-p[1]*R));ctx.closePath();
   if(f.dark){ctx.fillStyle='#25303a';ctx.fill();}if(R>=6)ctx.stroke();
  }
 }
 const shade=ctx.createRadialGradient(-R*.33,-R*.38,R*.03,0,0,R*1.05);
 shade.addColorStop(0,'#ffffff70');shade.addColorStop(.38,'#ffffff12');shade.addColorStop(.7,'#14233113');shade.addColorStop(1,'#07111dbf');
 ctx.fillStyle=shade;ctx.fillRect(-R,-R,R*2,R*2);ctx.restore();
 ctx.beginPath();ctx.arc(x,y,R,0,Math.PI*2);ctx.strokeStyle='#101b26';ctx.lineWidth=Math.min(.8,R*.12);ctx.stroke();
}
root.BLRReplayGraphics=Object.freeze({settings,attach,defaults,normalize,sky,horizonGround,environment,grass,shadow,ball,ballView});
})(globalThis);
