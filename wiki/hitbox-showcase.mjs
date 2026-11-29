// v480 community runtime observations, derived geometry only. No raw replay or player identity.
const rows=[["aiku","Serpent Interception","GDHitbox",[12,12,8],[0,6,2],[0.658,0.675],2],["bunny","Rabbit Trap","DiveHitbox",[11.999,11.159,8.349],[0,0,0],[1.756,1.756],1],["charles","Contrarian Defense","GDHitbox",[12,12,8],[0,6,2],[1.008,1.008],1],["don-lorenzo","Golden Defense","GDHitbox",[12,12,8],[0,6,2],[0.541,0.658],2],["gagamaru","Scorpion Kick","DiveHitbox",[11,13,11],[0,0,0],[0.416,0.509],2,"Outfield"],["gagamaru","Diving Header","DiveHitbox",[11,11,11],[0,2,-1],[0.514,0.516],2,"Outfield"],["gagamaru","Instincts Reaction","DiveHitbox",[45,20,11],[0,0,0],[0.608,0.616],6,"Goalkeeper"],["gagamaru","Scorpion Kick","DiveHitbox",[45,20,11],[0,0,0],[0.517,0.525],3,"Goalkeeper"],["hiori","Absolute Zero Defense","SWHitbox",[15,13,11],[0,2.5,0],[0.566,0.567],2],["isagi","Vision Stoppage","SWHitbox",[13,11,9],[0,2.5,0],[0.817,0.867],2],["karasu","Crow Theft","DiveHitbox",[25,5,15],[0,0,-5],[3.017,3.017],1],["karasu","Crow Deflect","SWHitbox",[13,11,9],[0,2.5,0],[0.817,0.819],2],["kiyora","Twister Pass","SWHitbox",[15,13,11],[0,2.5,0],[0.7,0.7],1,"Interception branch"],["kunigami","Crushing Header","SWHitbox",[15,13,11],[0,2.5,0],[0.55,0.558],2],["lavinho","Butterfly Counter","DiveHitbox",[11.999,11.159,8.349],[0,0,0],[1.14,1.14],1],["loki","Swift Intercept","SWHitbox",[13,11,9],[0,2.5,0],[1,1],2],["ness","Mirror Shield","SWHitbox",[18,15,13],[0,2.5,0],[0.808,0.825],2],["niko","Extermination","GDHitbox",[12,12,8],[0,6,2],[0.708,0.708],1],["niko","Trap Tower","GDHitbox",[12,12,8],[0,6,2],[0.658,0.658],1],["raichi","Stoppage","DiveHitbox",[25,5,15],[0,0,-5],[3.016,3.016],2],["sendou","Line Clearance","GDHitbox",[12,12,8],[0,6,2],[0.658,0.658],1],["shidou","Dragonic Volley","SWHitbox",[15,13,11],[0,2.5,0],[0.807,0.825],2],["shidou","Dragon Drive","SWHitbox",[15,13,11],[0,2.5,0],[0.783,0.817],2],["snuffy","Rational Interception","GDHitbox",[12,12,8],[0,6,2],[0.617,0.617],1],["snuffy","Rational Defense","GDHitbox",[12,12,8],[0,6,2],[0.617,0.617],1,"Off-ball branch"],["subzero-loki","Frost Counter","DiveHitbox",[11.999,11.159,8.349],[0,0,0],[2,2],1],["igaguri","Malicia (variant unresolved)","GDHitbox",[12,12,8],[0,6,2],[1.016,1.016],1],["gk","Standard dive","DiveHitbox",[11.999,11.159,8.349],[0,3,0],[0.508,0.718],15,"Representative elevated position; other orientations/offsets observed"],["player","Main body hitbox","Hitbox",[4.84,5.75,4.7],null,null,null,"Baseline part; placement not modeled"]];
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;return n;};
const num=n=>String(Math.round(n*100)/100);
const lifetime=r=>!r[5]?'Persistent baseline':(r[5][0]===r[5][1]?'≈'+num(r[5][0]):num(r[5][0])+'–'+num(r[5][1]))+' s observed';
function diagram(r,view){
 const [,,,size,offset]=r, ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 340 200');svg.setAttribute('role','img');svg.setAttribute('aria-label',view+' view, observed part dimensions');
 svg.style.cssText='display:block;width:100%;max-width:480px;margin:auto;background:#101923;border-radius:8px';
 const add=(tag,attrs,txt)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(txt!=null)n.textContent=txt;svg.append(n);return n;};
 const [a,b]=view==='Front'?[0,1]:view==='Side'?[2,1]:[0,2],o=offset||[0,0,0],extA=Math.max(4,Math.abs(o[a])+size[a]/2),extB=Math.max(4,Math.abs(o[b])+size[b]/2),scale=Math.min(10,155/extA,76/extB),cx=170,cy=99,px=x=>cx+x*scale,py=y=>cy-y*scale;
 for(let v=-50;v<=50;v+=5){if(Math.abs(v*scale)<165)add('line',{x1:px(v),x2:px(v),y1:16,y2:180,stroke:'#26374b','stroke-width':.6});if(Math.abs(v*scale)<82)add('line',{x1:5,x2:335,y1:py(v),y2:py(v),stroke:'#26374b','stroke-width':.6});}
 add('line',{x1:5,x2:335,y1:cy,y2:cy,stroke:'#52677a','stroke-dasharray':'3 4'});add('line',{x1:cx,x2:cx,y1:16,y2:180,stroke:'#52677a','stroke-dasharray':'3 4'});
 const rect=(x,y,w,h,fill,stroke)=>add('rect',{x:px(x-w/2),y:py(y+h/2),width:w*scale,height:h*scale,fill,stroke,'stroke-width':1});
 rect(o[a],o[b],size[a],size[b],'#459cf333','#69b5ff');
 // Schematic R6 reference centred on root, not recorded limb pose.
 if(view==='Top')rect(0,0,4,1,'#93a8b5','#cad7df');
 else{rect(0,1.5,view==='Front'?2:1,1,'#93a8b5','#cad7df');rect(0,0,view==='Front'?2:1,2,'#93a8b5','#cad7df');rect(0,-2,view==='Front'?2:1,2,'#93a8b5','#cad7df');if(view==='Front'){rect(-1.5,0,1,2,'#93a8b5','#cad7df');rect(1.5,0,1,2,'#93a8b5','#cad7df');}}
 add('circle',{cx,cy,r:2.5,fill:'#ffe083'});add('text',{x:8,y:12,fill:'#d3e2f0','font-size':10},view+' · '+'XYZ'[a]+' / '+'XYZ'[b]);
 add('text',{x:170,y:194,fill:'#d3e2f0','font-size':11,'text-anchor':'middle'},num(size[a])+' × '+num(size[b])+' studs · '+(offset?'recorded centre':'centred for size only'));
 return svg;
}
function panel(matches){
 const d=el('details'),s=el('summary','Hitbox showcase · observed');d.append(s);d.style.cssText='margin:8px 0';
 const content=el('div');content.style.cssText='padding:10px 0';d.append(content);
 const choose=el('select'),view=el('select');choose.setAttribute('aria-label','Hitbox variant');view.setAttribute('aria-label','View direction');
 matches.forEach((r,i)=>{const o=el('option',(new Set(matches.map(x=>x[0])).size>1?r[0].split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ')+' · ':'')+r[1]+(r[7]?' · '+r[7]:''));o.value=i;choose.append(o);});
 ['Front','Side','Top'].forEach(v=>{const o=el('option',v);o.value=v;view.append(o);});
 const tools=el('div');tools.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px';if(matches.length>1)tools.append(choose);tools.append(view);
 const info=el('p'),draw=el('div'),note=el('p','v480 private-test observation. Box presence/lifetime is not the server’s acceptance window. R6 pose is schematic. Relative placement is sampled near creation, not a complete animation.');note.style.cssText='font-size:.8rem;opacity:.8';
 function render(){const r=matches[+choose.value]||matches[0];info.textContent=r[2]+' · '+r[3].map(num).join(' × ')+' studs · '+lifetime(r)+(r[6]?' · '+r[6]+' sample'+(r[6]===1?'':'s'):'')+(r[7]?' · '+r[7]:'');draw.replaceChildren(diagram(r,view.value));}
 choose.addEventListener('change',render);view.addEventListener('change',render);content.append(tools,info,draw,note);render();return d;
}
export function renderHitboxShowcase(slug,name){const matches=rows.filter(r=>r[0]===slug&&r[1]===name);return matches.length?panel(matches):null;}
export function mountHitboxLab(root){if(!root)return;const variants=rows.filter(r=>r[0]==='gk'||r[0]==='player'||r[0]==='gagamaru');const g=panel(variants);g.open=true;g.querySelector('summary').textContent='Goalkeeper & player geometry';root.append(g);const all=panel(rows.filter(r=>!['gk','player'].includes(r[0])));all.querySelector('summary').textContent='All measured ability hitboxes';root.append(all);}
