// v490 workspace updateTimer. This module is imported only by wiki pages.
const until=Date.parse('2027-01-02T18:00:00Z')
const storageKey='n29-winter-2026'
function startWinter(){
 const host=document.querySelector('.kb-main')
 const heading=host?.querySelector('.kb-heading,.flow-hero')
 if(!host||!heading||Date.now()>=until)return
 const style=document.createElement('link')
 style.rel='stylesheet'
 style.href='/wiki/winter.css?v=1'
 document.head.append(style)
 const toggle=document.createElement('button')
 toggle.type='button'
 toggle.className='winter-switch'
 toggle.setAttribute('aria-label','Christmas theme')
 const bar=document.createElement('div')
 bar.className='winter-controls'
 bar.append(toggle)
 const home=location.pathname==='/'
 if(home){
   const promo=document.createElement('div')
   promo.className='winter-feature'
   promo.innerHTML=`<div><small>WINTER UPDATE</small><a href="/styles/chris-prince/">Chris Prince <span>↗</span></a></div>
   <div class="winter-links"><a href="/flows/master-striker/">Master Striker</a><a href="/codes/">New codes</a></div>
   <a class="winter-clock" href="/market/"><span>Santa’s Black Market</span><small>Next rotation in <b></b></small></a>`
   bar.prepend(promo)
 }
 heading.after(bar)
 const clock=bar.querySelector('b')
 const flakes=document.createElement('div')
 flakes.className='winter-sky'
 flakes.setAttribute('aria-hidden','true')
 document.body.prepend(flakes)
 let enabled=true
 try{enabled=localStorage.getItem(storageKey)!=='off'}catch{}
 function apply(){
   document.documentElement.classList.toggle('winter-on',enabled)
   toggle.setAttribute('aria-pressed',String(enabled))
   toggle.textContent=enabled?'❄ Xmas on':'❄ Xmas off'
 }
 toggle.onclick=()=>{
   enabled=!enabled
   try{localStorage.setItem(storageKey,enabled?'on':'off')}catch{}
   apply()
 }
 function tick(){
   const now=Date.now()
   if(now>=until){
     document.documentElement.classList.remove('winter-on')
     bar.remove();flakes.remove();style.remove()
     clearInterval(timer)
     document.removeEventListener('visibilitychange',tick)
     return
   }
   if(clock&&!document.hidden){
     const left=900-Math.floor(now/1000)%900
     clock.textContent=[Math.floor(left/60),left%60].map(x=>String(x).padStart(2,'0')).join(':')
   }
 }
 const timer=setInterval(tick,home?1000:60000)
 document.addEventListener('visibilitychange',tick)
 apply();tick()
}
if(document.body.dataset.page==='wiki' && !/^\/(servers|replays|customs|tech|scripts|tools)(\/|$)/.test(location.pathname))startWinter()
