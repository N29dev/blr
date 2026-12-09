/* Check only the published build; never reload without a user's action. */
(()=>{
 'use strict';
 if(window.top!==window.self||location.pathname.startsWith('/embed/'))return;
 const current=document.querySelector('meta[name="blr-build"]')?.content;
 if(!/^[a-f0-9]{40}$/i.test(current||''))return;
 let latest='',dismissed='',busy=false,toast=null;
 const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
 const control=make('div','');
 control.setAttribute('aria-label','Website version');
 control.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;padding:10px;font:12px system-ui;color:inherit';
 const status=make('span','Build '+current.slice(0,7));status.setAttribute('role','status');
 const checkButton=make('button','Check for updates');checkButton.type='button';
 const styleButton=el=>{el.style.cssText='font:inherit;color:inherit;border:1px solid currentColor;border-radius:7px;padding:7px 10px;background:transparent;cursor:pointer'};
 styleButton(checkButton);
 control.append(status,checkButton);
 const footer=document.querySelector('footer')||document.querySelector('.wiki-footer')||document.body;
 footer.append(control);
 function update(){
  if(!latest)return;
  const url=new URL(location.href);url.searchParams.set('__build',latest);
  location.replace(url.href);
 }
 function show(){
  if(toast||latest===dismissed)return;
  toast=make('section','');toast.setAttribute('aria-label','Website update available');
  toast.style.cssText='position:fixed;z-index:2147483000;bottom:calc(12px + env(safe-area-inset-bottom,0px));right:12px;left:auto;width:min(340px,calc(100vw - 24px));box-sizing:border-box;background:#151c27;color:#f4f7fb;border:1px solid #485468;border-radius:12px;padding:14px;box-shadow:0 8px 32px #0005;font:14px/1.4 system-ui';
  const heading=make('strong','Website update available');
  const detail=make('p',location.pathname.startsWith('/replays')?'Update when you finish watching or importing. Reloading clears loaded replays.':'A newer version of BL:R Hub is ready.');
  detail.style.margin='6px 0 12px';
  const actions=make('div','');actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
  const now=make('button','Update now'),later=make('button','Later');
  for(const el of [now,later]){el.type='button';styleButton(el)}
  now.style.background='#285fc1';now.style.borderColor='#285fc1';now.style.color='#fff';
  now.addEventListener('click',update);later.addEventListener('click',()=>{dismissed=latest;toast.remove();toast=null});
  actions.append(now,later);toast.append(heading,detail,actions);document.body.append(toast);
 }
 async function check(manual=false){
  if(busy||!manual&&document.hidden)return;
  busy=true;checkButton.disabled=true;
  if(manual)status.textContent='Checking…';
  try{
   const response=await fetch('/site-build.json?t='+Date.now(),{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw Error('Build unavailable');
   const data=await response.json();
   if(!/^[a-f0-9]{40}$/i.test(data.build||''))throw Error('Invalid build');
   if(data.build!==current){
    if(latest!==data.build&&toast){toast.remove();toast=null}
    latest=data.build;status.textContent='Update available';checkButton.textContent='Update now';show();
   }else{
    latest='';dismissed='';if(toast){toast.remove();toast=null}
    status.textContent='Build '+current.slice(0,7)+' · Up to date';checkButton.textContent='Check for updates';
   }
  }catch{if(manual)status.textContent='Could not check for updates. Try again.'}
  finally{busy=false;checkButton.disabled=false}
 }
 checkButton.addEventListener('click',()=>latest?update():check(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 window.addEventListener('online',()=>check());window.addEventListener('pageshow',()=>check());
 setInterval(()=>check(),30000);check();
})();
