/* Offline animated outfit adapter. One isolated renderer; no live replay access. */
const ReplayAnimatedAvatars=(()=>{
 let frame=null,api=null,generation=0,loading=null,allowed=new Set(),loaded=new Map(),failed=new Map(),notify=null,timer=null;
 const valid=id=>/^[1-9][0-9]{0,15}$/.test(id)&&Number.isSafeInteger(Number(id));
 function report(){
  const el=document.getElementById('animatedAvatarStatus');if(!el)return;
  const next=frame?'Animated outfits: '+[...allowed].filter(id=>loaded.has(id)).length+'/'+allowed.size+' ready'+(loading?' · loading '+loading:'')+(failed.size?' · '+failed.size+' unavailable; using basic rigs':'')+(api?'':' · starting renderer'):'';
  if(el.textContent!==next)el.textContent=next;
 }
 function dispose(){generation++;clearTimeout(timer);timer=null;frame?.remove();frame=null;api=null;loading=null;allowed=new Set();loaded.clear();failed.clear();report()}
 function begin(){
  const g=++generation;frame=document.createElement('iframe');frame.title='Offline animated R6 renderer';frame.hidden=true;frame.referrerPolicy='no-referrer';frame.src='/replays/avatar-lab/index.html?animated=1&v=16';
  document.body.append(frame);
  const started=Date.now();
  const check=()=>{if(g!==generation)return;try{api=frame.contentWindow.BLRAnimatedOutfits||null}catch{}
   if(api){timer=null;pump();report();notify?.();return}
   if(Date.now()-started>45000){timer=null;for(const id of allowed)failed.set(id,'Renderer initialization timed out');report();return}
   timer=setTimeout(check,250);
  };check();
 }
 function pump(){
  if(!api||loading)return;
  const id=[...allowed].find(id=>!loaded.has(id)&&!failed.has(id));if(!id)return;
  loading=id;const g=generation,service=api;report();
  service.load(id).then(result=>{if(g!==generation)return;if(allowed.has(id))loaded.set(id,result);else service.retain([...allowed]);})
  .catch(e=>{if(g===generation&&allowed.has(id))failed.set(id,String(e.message||e).slice(0,160))})
  .finally(()=>{if(g!==generation)return;loading=null;report();notify?.();pump()});
 }
 function prepare(ids,onChange){
  notify=onChange;const next=new Set(ids.map(String).filter(valid).slice(0,32));
  const changed=next.size!==allowed.size||[...next].some(id=>!allowed.has(id));allowed=next;
  if(changed){for(const id of loaded.keys())if(!allowed.has(id))loaded.delete(id);for(const id of failed.keys())if(!allowed.has(id))failed.delete(id);api?.retain([...allowed]);}
  if(!frame&&allowed.size)begin();report();pump();
 }
 function draw(rows,cam,w,h,fov){
  if(!api||!loaded.size)return null;
  try{return api.render(rows.filter(r=>loaded.has(r.uid)),cam,w,h,fov)}
  catch(e){for(const id of loaded.keys())failed.set(id,String(e.message||e).slice(0,160));loaded.clear();api.retain([]);report();return null}
 }
 function retry(){const ids=[...allowed],callback=notify;dispose();prepare(ids,callback)}
 return {prepare,draw,dispose,retry};
})();
