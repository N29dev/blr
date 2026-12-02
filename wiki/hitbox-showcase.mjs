// v480 community runtime observations, derived geometry only. No raw replay or player identity.
const rows=[["aiku","Serpent Interception","GDHitbox",[12,12,8],[0,6,2],[0.658,0.675],2],["bunny","Rabbit Trap","DiveHitbox",[11.999,11.159,8.349],[0,0,0],[1.756,1.756],1],["charles","Contrarian Defense","GDHitbox",[12,12,8],[0,6,2],[1.008,1.008],1],["don-lorenzo","Golden Defense","GDHitbox",[12,12,8],[0,6,2],[0.541,0.658],2],["gagamaru","Scorpion Kick","DiveHitbox",[11,13,11],[0,0,0],[0.416,0.509],2,"Outfield"],["gagamaru","Diving Header","DiveHitbox",[11,11,11],[0,2,-1],[0.514,0.516],2,"Outfield"],["gagamaru","Instincts Reaction","DiveHitbox",[45,20,11],[0,0,0],[0.608,0.616],6,"Goalkeeper"],["gagamaru","Scorpion Kick","DiveHitbox",[45,20,11],[0,0,0],[0.517,0.525],3,"Goalkeeper"],["hiori","Absolute Zero Defense","SWHitbox",[15,13,11],[0,2.5,0],[0.566,0.567],2],["isagi","Vision Stoppage","SWHitbox",[13,11,9],[0,2.5,0],[0.817,0.867],2],["karasu","Crow Theft","DiveHitbox",[25,5,15],[0,0,-5],[3.017,3.017],1],["karasu","Crow Deflect","SWHitbox",[13,11,9],[0,2.5,0],[0.817,0.819],2],["kiyora","Twister Pass","SWHitbox",[15,13,11],[0,2.5,0],[0.7,0.7],1,"Interception branch"],["kunigami","Crushing Header","SWHitbox",[15,13,11],[0,2.5,0],[0.55,0.558],2],["lavinho","Butterfly Counter","DiveHitbox",[11.999,11.159,8.349],[0,0,0],[1.14,1.14],1],["loki","Swift Intercept","SWHitbox",[13,11,9],[0,2.5,0],[1,1],2],["ness","Mirror Shield","SWHitbox",[18,15,13],[0,2.5,0],[0.808,0.825],2],["niko","Extermination","GDHitbox",[12,12,8],[0,6,2],[0.708,0.708],1],["niko","Trap Tower","GDHitbox",[12,12,8],[0,6,2],[0.658,0.658],1],["raichi","Stoppage","DiveHitbox",[25,5,15],[0,0,-5],[3.016,3.016],2],["sendou","Line Clearance","GDHitbox",[12,12,8],[0,6,2],[0.658,0.658],1],["shidou","Dragonic Volley","SWHitbox",[15,13,11],[0,2.5,0],[0.807,0.825],2],["shidou","Dragon Drive","SWHitbox",[15,13,11],[0,2.5,0],[0.783,0.817],2],["snuffy","Rational Interception","GDHitbox",[12,12,8],[0,6,2],[0.617,0.617],1],["snuffy","Rational Defense","GDHitbox",[12,12,8],[0,6,2],[0.617,0.617],1,"Off-ball branch"],["subzero-loki","Frost Counter","DiveHitbox",[11.999,11.159,8.349],[0,0,0],[2,2],1],["igaguri","Malicia (variant unresolved)","GDHitbox",[12,12,8],[0,6,2],[1.016,1.016],1],["gk","Jump","DiveHitbox",[11.999,11.159,8.349],[0,2.8,0],[0.508,0.718],12,"GoalieJump · elevated centre"],["gk","Side dive (right)","DiveHitbox",[11.999,11.159,8.349],[3.4,-1.1,0],[0.65,0.658],2,"DiveR · representative right offset"],["gk","Side dive (left)","DiveHitbox",[11.999,11.159,8.349],[-3.4,-1.1,0],null,null,"Mirrored right-dive illustration; not independently measured"],["gk","Front dive","DiveHitbox",[8.349,11.159,11.999],[0,-1.1,-2.7],[0.676,0.676],1,"DiveF · physical box rotated 90° about Y; dimensions shown in root axes"],["player","Main body hitbox","Hitbox",[4.84,5.75,4.7],null,null,null,"Baseline part; placement not modeled"]];
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;return n;};
const num=n=>String(Math.round(n*100)/100);
const lifetime=r=>!r[5]?(r[0]==='player'?'Persistent baseline':'Lifetime unmeasured'):(r[5][0]===r[5][1]?'≈'+num(r[5][0]):num(r[5][0])+'–'+num(r[5][1]))+' s observed';

// Lightweight orthographic 3D scene. All world coordinates are in studs.
// The archived records contain representative centres and sizes, not full rotations.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palettes=[{fill:'#4b9ffc',edge:'#78c0ff'},{fill:'#f5a44a',edge:'#ffbf70'}];
function viewer(container,primary,secondary,settings,state){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),W=560,H=340;
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');svg.setAttribute('aria-label','Interactive three-dimensional schematic of measured hitbox geometry');
 svg.style.cssText='display:block;width:100%;height:auto;max-width:900px;margin:auto;background:#101923;border:1px solid #35465b;border-radius:10px;touch-action:none;cursor:grab;user-select:none';
 container.replaceChildren(svg);
 const add=(tag,attrs,txt)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(txt!=null)n.textContent=txt;svg.append(n);return n;};
 const boxes=[primary,secondary].filter(Boolean);
 const extent=Math.max(6,...boxes.flatMap(r=>r[3].map((n,i)=>n/2+Math.abs((r[4]||[0,0,0])[i]))));
 const gridSize=Math.ceil((extent+3)/5)*5,scale=Math.min(23,126/extent)*state.zoom;
 const project=([x,y,z])=>{
  const c=Math.cos(state.yaw),s=Math.sin(state.yaw),ce=Math.cos(state.pitch),se=Math.sin(state.pitch);
  const h=x*c-z*s,d=x*s+z*c;
  return [W/2+h*scale,H/2+8-(y*ce-d*se)*scale,y*se+d*ce];
 };
 const line=(a,b,stroke,width=1,dash)=>{const p=project(a),q=project(b);add('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke,'stroke-width':width,...(dash?{'stroke-dasharray':dash}:{})});};
 const label=(v,txt,color)=>{const p=project(v);add('text',{x:p[0],y:p[1],fill:color,'font-size':11,'text-anchor':'middle','paint-order':'stroke',stroke:'#101923','stroke-width':2},txt);};
 if(settings.grid){for(let i=-gridSize;i<=gridSize;i+=5){line([i,-3,-gridSize],[i,-3,gridSize],'#283b50',.7);line([-gridSize,-3,i],[gridSize,-3,i],'#283b50',.7);}line([-gridSize,-3,0],[gridSize,-3,0],'#3c526a',1.1);line([0,-3,-gridSize],[0,-3,gridSize],'#3c526a',1.1);}
 const faces=[],edges=[];
 function box(center,size,fill,edge,opacity,wire=false){
  const v=[];for(let i=0;i<8;i++)v.push(project(center.map((n,j)=>n+((i&(1<<j))?1:-1)*size[j]/2)));
  const fs=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
  const es=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  fs.forEach((ids,i)=>{const p=ids.map(j=>v[j]);faces.push({depth:p.reduce((a,b)=>a+b[2],0)/4,points:p.map(a=>a.slice(0,2).join(',')).join(' '),fill,opacity:opacity*(i%3===0?.72:1),edge:wire?'none':edge});});
  if(wire)es.forEach(([a,b])=>edges.push({a:v[a],b:v[b],edge}));
 }
 if(settings.player){
  const skin='#c5cdd7',cloth='#637e9d',edge='#b2c4d6';
  box([0,1.5,0],[2,1,1],skin,edge,1);
  box([0,0,0],[2,2,1],cloth,edge,1);
  for(const x of [-1.5,1.5])box([x,0,0],[1,2,1],skin,edge,1);
  for(const x of [-.5,.5])box([x,-2,0],[1,2,1],cloth,edge,1);
 }
 boxes.forEach((r,i)=>box(r[4]||[0,0,0],r[3],palettes[i].fill,palettes[i].edge,.105,true));
 faces.sort((a,b)=>a.depth-b.depth).forEach(f=>add('polygon',{points:f.points,fill:f.fill,'fill-opacity':f.opacity,stroke:f.edge,'stroke-width':.65,'stroke-linejoin':'round'}));
 edges.forEach(({a,b,edge})=>add('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:edge,'stroke-width':1.25,'stroke-opacity':.92}));
 if(settings.ball){const p=project([0,-2.225,-5]);add('circle',{cx:p[0],cy:p[1],r:.775*scale,fill:'#f1f5f9',stroke:'#74889a','stroke-width':1});if(settings.labels)label([0,-.9,-5],'Reference ball','#e1e8ee');}
 if(settings.labels){
  const p=project([0,0,0]);add('circle',{cx:p[0],cy:p[1],r:3,fill:'#ffe083'});label([0,-3.7,0],'Root origin','#ffe083');
  boxes.forEach((r,i)=>{const o=r[4]||[0,0,0];label([o[0],o[1]+r[3][1]/2+.7,o[2]],r[3].map(num).join(' × ')+' studs',palettes[i].edge);});
 }
 const ruler=5*scale;add('line',{x1:16,y1:H-22,x2:16+ruler,y2:H-22,stroke:'#aec2d6','stroke-width':2});for(const x of [16,16+ruler])add('line',{x1:x,y1:H-26,x2:x,y2:H-18,stroke:'#aec2d6','stroke-width':1});add('text',{x:16+ruler/2,y:H-30,fill:'#aec2d6','font-size':10,'text-anchor':'middle'},'5 studs');
 const a=project([0,0,0]),origin=[W-44,H-42];
 for(const [axis,v,color] of [['X',[1,0,0],'#ff8585'],['Y',[0,1,0],'#94df9d'],['Z',[0,0,1],'#8fbbff']]){const p=project(v),x=origin[0]+(p[0]-a[0])/scale*22,y=origin[1]+(p[1]-a[1])/scale*22;add('line',{x1:origin[0],y1:origin[1],x2:x,y2:y,stroke:color,'stroke-width':2});add('text',{x,y:y-3,fill:color,'font-size':10},axis);}
 add('text',{x:12,y:19,fill:'#aec2d6','font-size':11},'3D · drag to orbit');
 return svg;
}
const styleName=r=>r[0].split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ');
const titleFor=r=>styleName(r)+' · '+r[1]+(r[7]?' · '+r[7]:'');
function panel(matches,{compare=false}={}){
 const d=el('details'),s=el('summary','3D hitbox showcase · observed');d.append(s);d.style.cssText='margin:8px 0';
 const content=el('div');content.style.cssText='padding:10px 0';d.append(content);
 const choose=el('select'),other=el('select'),view=el('select'),zoom=el('input');
 choose.setAttribute('aria-label','Primary hitbox');other.setAttribute('aria-label','Compare with');view.setAttribute('aria-label','Camera preset');
 const option=(parent,value,label)=>{const o=el('option',label);o.value=value;parent.append(o);};
 matches.forEach((r,i)=>option(choose,i,titleFor(r)));
 // Prefer the goalkeeper observation when a Gagamaru move has multiple role variants.
 const preferred=matches.findIndex(r=>r[0]==="gagamaru"&&r[7]==="Goalkeeper");if(!compare&&preferred>=0)choose.value=String(preferred);
 option(other,'none','No comparison');if(compare)matches.forEach((r,i)=>option(other,i,titleFor(r)));
 ['Orbit','Front','Side','Top'].forEach(v=>option(view,v,v));
 zoom.type='range';zoom.min='.55';zoom.max='2';zoom.step='.05';zoom.value='1';zoom.setAttribute('aria-label','Zoom');zoom.style.cssText='width:110px;max-width:100%';
 const tools=el('div');tools.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px';if(matches.length>1)tools.append(choose);if(compare)tools.append(other);tools.append(view,zoom);
 const toggles=el('div');toggles.style.cssText='display:flex;flex-wrap:wrap;gap:12px;font-size:.86rem;margin:6px 0';
 const settings={player:true,grid:true,ball:false,labels:true},state={yaw:.7,pitch:.34,zoom:1};
 const info=el('div'),draw=el('div'),note=el('p','v480 observed part geometry. Representative root-relative centre and axis-aligned dimensions; the GK front dive quarter-turn is included. Full animated movement and other rotations are not reconstructed. Dummy and optional 1.55-stud ball are reference geometry. Box lifetime is not proof of the server acceptance window.');note.style.cssText='font-size:.8rem;opacity:.8';
 for(const [key,label] of [['player','Player'],['grid','Grid'],['ball','Reference ball'],['labels','Labels']]){const l=el('label'),i=el('input');i.type='checkbox';i.checked=settings[key];l.style.cssText='display:inline-flex;gap:5px;align-items:center';l.append(i,document.createTextNode(label));i.addEventListener('change',()=>{settings[key]=i.checked;paint();});toggles.append(l);}
 const reset=el('button','Reset camera');reset.type='button';toggles.append(reset);
 const selected=()=>matches[Number(choose.value)]||matches[0];
 const compared=()=>compare&&other.value!=='none'&&other.value!==choose.value?matches[Number(other.value)]:null;
 let drag=null;
 function paint(){viewer(draw,selected(),compared(),settings,state);}
 function describe(){info.replaceChildren();if(matches.some(r=>r[0]==='gagamaru'&&r[7]==='Goalkeeper')){const hint=el('p','Goalkeeper and outfield samples are different. Select the role above when available. The 45 × 20 × 11-stud goalkeeper observation is a part size, not a measured swept reach or guarantee of server acceptance. Later manual testing estimated roughly 26 studs of effective reach; the axis, distance convention and server acceptance are unverified, so the raw part dimensions remain unchanged. The camera auto-fits the selected volume.');hint.style.cssText='font-size:.8rem;opacity:.85;margin:5px 0';info.append(hint);}[selected(),compared()].filter(Boolean).forEach((r,i)=>{const p=el('p');p.style.cssText='margin:5px 0;font-size:.87rem';const name=el('strong',titleFor(r));name.style.color=palettes[i].edge;p.append(name,document.createTextNode(' · '+r[2]+' · '+r[3].map(num).join(' × ')+' studs · '+lifetime(r)+(r[6]?' · '+r[6]+' sample'+(r[6]===1?'':'s'):'')+(r[4]?' · centre ['+r[4].map(num).join(', ')+']':' · centre unknown')));info.append(p);});paint();}
 function preset(){const p={Orbit:[.7,.34],Front:[0,0],Side:[Math.PI/2,0],Top:[0,Math.PI/2]}[view.value]||[.7,.34];[state.yaw,state.pitch]=p;paint();}
 // Pointer capture stays on the stable wrapper while the SVG is redrawn.
 draw.style.touchAction='none';
 draw.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};draw.setPointerCapture(e.pointerId);});
 draw.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;state.yaw+=(e.clientX-drag.x)*.008;state.pitch=clamp(state.pitch+(e.clientY-drag.y)*.008,-1.5,1.57);drag.x=e.clientX;drag.y=e.clientY;view.value='Orbit';paint();});
 const stop=e=>{if(drag?.id===e.pointerId)drag=null;};draw.addEventListener('pointerup',stop);draw.addEventListener('pointercancel',stop);draw.addEventListener('lostpointercapture',stop);
 choose.addEventListener('change',describe);other.addEventListener('change',describe);view.addEventListener('change',preset);zoom.addEventListener('input',()=>{state.zoom=Number(zoom.value);paint();});reset.addEventListener('click',()=>{view.value='Orbit';zoom.value='1';state.zoom=1;preset();});
 content.append(tools,toggles,info,draw,note);
 // Defer rendering closed move cards; all controls use the same retained state.
 let initialized=false;d.addEventListener('toggle',()=>{if(d.open&&!initialized){initialized=true;describe();}});
 if(compare){const idx=matches.findIndex(r=>r[0]==='gagamaru'&&r[1]==='Instincts Reaction'&&r[7]==='Goalkeeper');const standard=matches.findIndex(r=>r[0]==='gk'&&r[1]==='Jump');const front=matches.findIndex(r=>r[0]==='gk'&&r[1]==='Front dive');if(standard>=0)choose.value=String(standard);if(front>=0)other.value=String(front);else if(idx>=0)other.value=String(idx);initialized=true;describe();}
 return d;
}
export function renderHitboxShowcase(slug,name){const matches=rows.filter(r=>r[0]===slug&&r[1]===name);return matches.length?panel(matches):null;}
export function mountHitboxLab(root){if(!root)return;const variants=rows.filter(r=>r[0]==='gk'||r[0]==='player'||r[0]==='gagamaru');const g=panel(variants,{compare:true});g.open=true;g.querySelector('summary').textContent='3D goalkeeper & player comparison';root.append(g);const all=panel(rows.filter(r=>!['gk','player'].includes(r[0])),{compare:true});all.querySelector('summary').textContent='3D measured ability hitboxes';root.append(all);}
