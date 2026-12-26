const $=id=>document.getElementById(id)
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
$('scene').innerHTML=`<svg viewBox="0 0 640 220" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="glow"><stop stop-color="#ffcf89" stop-opacity=".47"/><stop offset="1" stop-color="#ffc987" stop-opacity="0"/></radialGradient>
<linearGradient id="wood" x2="0" y2="1"><stop stop-color="#993e29"/><stop offset="1" stop-color="#ffc065"/></linearGradient>
<g id="pine"><path d="M0 0 -24 47 -15 45 -35 85 -23 83 -46 121Q0 112 46 121L23 83 35 85 15 45 24 47Z" fill="#0b3940"/><path d="M0 0 -24 47 -9 39 0 43 9 39 24 47ZM-23 60 -35 85 -10 74 1 79 23 73 35 85 21 56 21 67 -2 71Z" fill="#a8d5d8"/></g>
<g id="gift"><rect width="30" height="25" rx="2" fill="currentColor"/><path d="M0 6H30M15 0V25" stroke="#ffe4a1" stroke-width="4"/><path d="M15 0Q0-15 6-4L15 0Q28-16 25-4Z" fill="#ffe4a1"/></g></defs>
<circle cx="421" cy="132" r="187" fill="url(#glow)"/>
${repeat(12,i=>`<use href="#pine" transform="translate(${140+i*47} ${104+i*27%52}) scale(.75)" opacity=".54"/>`)}
<path d="M70 220Q180 151 338 186T640 161V220" fill="#6ca3af"/>
<use href="#pine" transform="translate(258 67) scale(1.12)"/><use href="#pine" transform="translate(594 32) scale(1.38)"/>
<use href="#pine" transform="translate(630 99) scale(.96)"/>
<path d="M140 220Q258 171 420 194T640 184V220" fill="#c6e2e4"/>
<g transform="translate(302 18)">
<path fill="url(#wood)" d="M16 182V60L116 3 216 60V182Z"/>
<path stroke="#a45435" opacity=".5" d="M16 91H216M16 104H216M16 117H216M16 130H216"/>
<path d="M18 71V180M214 71V180" stroke="#932d36" stroke-width="13"/>
<path d="M0 66 116 4 232 66" stroke="#bf3846" stroke-width="16" fill="none"/><path d="M-2 59 116-2 234 59" stroke="#fffae8" stroke-width="10" fill="none"/>
${repeat(11,i=>`<path d="M${6+i*20} 61h20v17a10 10 0 0 1-20 0Z" fill="${i%2?'#fff4de':'#ef4751'}"/>`)}
<circle cx="116" cy="37" r="15" fill="none" stroke="#125943" stroke-width="10" stroke-dasharray="5 1"/>
<path fill="#f74c43" d="M116 51l-11-6v13l11-6 11 6V45Z"/>
<path d="M24 89Q68 117 116 89Q158 117 208 89" fill="none" stroke="#62342b" stroke-width="2"/>
${repeat(12,i=>`<circle cx="${31+i*15.6}" cy="${90+12*Math.sin(Math.PI*((i%6)+.5)/6)}" r="3.6" fill="${['#fffada','#a5ffd8','#ff6858'][i%3]}"/>`)}
<path d="M14 146H218V183H14Z" fill="#b22b38"/><path d="M25 153H207V178H25Z" fill="#dc4146" stroke="#ffbe7a" stroke-width="2"/>
<path d="M19 146h194" stroke="#fffbde" stroke-width="10"/>
<use href="#gift" x="33" y="116" color="#12846b"/><use href="#gift" transform="translate(65 124) scale(.7)" color="#cb3048"/>
<use href="#gift" x="154" y="116" color="#df3650"/><use href="#gift" transform="translate(138 127) scale(.6)" color="#369987"/>
<path d="M95 140Q95 122 116 122T137 140" fill="#286c55"/><circle cx="116" cy="115" r="13" fill="#ffc18b"/>
<path d="M102 112Q114 80 136 108L123 105 130 112Z" fill="#d52436"/><path d="M103 111H129" stroke="#fffcde" stroke-width="5"/><circle cx="136" cy="108" r="4" fill="#fff"/>
<path d="M102 116Q116 123 130 116Q125 145 104 128Z" fill="#fff9df"/><path d="M112 115h1m7 0h1" stroke="#4b3437" stroke-width="3"/>
</g>
<path d="M230 220Q295 191 408 201T640 193V220" fill="#e6f2f3"/>
<use href="#gift" x="522" y="179" color="#14745d"/><use href="#gift" transform="translate(547 185) scale(.84)" color="#d4324a"/>
<g class="snow">${repeat(106,i=>`<circle cx="${(i*229)%640}" cy="${(i*i*7+i*73)%287-65}" r="${.8+i%4*.5}" fill="#fff" opacity=".63"/>`)}</g></svg>`
let current=slotAt(),view='now',offset=1,limit=36,saved=new Set()
try{saved=new Set(JSON.parse(localStorage.getItem('market-stars')||'[]'))}catch{}
const eventEnd=slotAt(Date.parse('2027-01-02T18:00Z'))
const spins=price=>Math.ceil(price/2000)+' spins'
const key=item=>item.g+'|'+item.name, money=n=>'¥'+n.toLocaleString('en-US')
const time=s=>new Date(s*quarter).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
const stamp=s=>new Date(s*quarter).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+' · '+time(s)
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`
const entries=groups.flatMap(({names},g)=>names.map(name=>({name,g})))
let schedule
function catalog(){
 if(!schedule){
   const first=new Map()
   for(let i=0;i<192&&current+i<eventEnd;i++)for(const item of offers(current+i))if(!first.has(key(item)))first.set(key(item),item)
   schedule=entries.map(e=>first.get(key(e))||e).sort((a,b)=>(a.slot??Infinity)-(b.slot??Infinity)||a.name.localeCompare(b.name))
 }
 return schedule
}
function render(){
 if(current>=eventEnd&&view!=='saved')view='all'
 const q=$('search').value.trim().toLowerCase(),g=+$('category').value
 const mode=q&&view!=='saved'?'search':view
 const list=['all','saved','search'].includes(mode)
 offset=Math.max(1,Math.min(offset,eventEnd-current-1))
 const slot=current+(mode==='future'?offset:0)
 const items=(list?catalog():slot<eventEnd?offers(slot):[]).filter(i=>(g===-1||i.g===g)&&(mode!=='saved'||saved.has(key(i)))&&i.name.toLowerCase().includes(q))
 if(current>=eventEnd){
   $('notice').textContent='The winter event has ended. The item catalog is still available.'
   $('pager').hidden=true
   document.querySelectorAll('[data-view=now],[data-view=future]').forEach(b=>b.disabled=true)
 }
 $('count').textContent=saved.size
 $('saved').classList.toggle('active',mode==='saved')
 $('saved').setAttribute('aria-pressed',mode==='saved')
 document.querySelectorAll('[data-view]').forEach(b=>{
   b.classList.toggle('active',mode===b.dataset.view)
   b.setAttribute('aria-pressed',mode===b.dataset.view)
 })
 $('pager').hidden=mode!=='future'
 $('prev').disabled=offset<=1
 $('next').disabled=offset>=191||slot+1>=eventEnd
 $('when').textContent=stamp(slot)+' – '+time(slot+1)
 const title={now:'Current rotation',future:'Upcoming rotation',saved:'Saved items',all:'All items',search:'Search results'}[mode]
 $('heading').innerHTML=title+' <small>'+(list?items.length+' · Next appearance':mode==='now'?time(slot)+' – '+time(slot+1):'Forecast')+'</small>'
 $('results').innerHTML=items.slice(0,limit).map(i=>{
 const id=entries.findIndex(e=>key(e)===key(i)),marked=saved.has(key(i)),group=groups[i.g]
 return `<article class="g${i.g}"><span class="icon">${icon('g'+i.g)}</span><div><div class="type">${group.label}</div><h3><button class="openTimes" data-index="${id}" aria-haspopup="dialog">${i.name}</button></h3><div class="info">${i.price?money(i.price):'¥'+group.low+'k–'+(group.low+100)+'k'} ${i.price?'<small>· '+spins(i.price)+'</small>':''} ${list?'<small>'+(i.slot===current?'In rotation':i.slot?stamp(i.slot):'Outside 48h')+'</small>':''}</div></div><button class="star" data-id="${id}" aria-pressed="${marked}" aria-label="Save ${i.name}">${icon('star')}</button></article>`
 }).join('')||'<div class="empty">'+(mode==='saved'&&!saved.size?'Star an item to track its next appearance.':'No matches. Try a different name or category.')+'</div>'
 $('more').hidden=items.length<=limit
}
function change(v){view=v;offset=1;limit=36;$('search').value='';$('category').value='-1';render()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>change(b.dataset.view))
$('saved').onclick=()=>change(view==='saved'?'now':'saved')
$('search').oninput=$('category').onchange=()=>{limit=36;render()}
$('more').onclick=()=>{limit+=36;render()}
$('prev').onclick=()=>{offset--;render()}
$('next').onclick=()=>{offset++;render()}
$('results').onclick=e=>{
 const trigger=e.target.closest('.openTimes')
 if(trigger){
   selected=entries[trigger.dataset.index]
   showTimes()
   $('times').showModal()
   return
 }
 const b=e.target.closest('.star')
 if(!b)return
 const id=key(entries[b.dataset.id])
 if(saved.has(id))saved.delete(id);else saved.add(id)
 try{localStorage.setItem('market-stars',JSON.stringify([...saved]))}catch{$('notice').textContent='Saved for this tab only. Browser storage is unavailable.'}
 if(view==='saved')render()
 else{b.setAttribute('aria-pressed',saved.has(id));$('count').textContent=saved.size}
}
let selected
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'Local time'
$('zone').textContent=$('localZone').textContent=zone
const localDay=s=>new Date(s*quarter).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})
function offsetLabel(s){
 const mins=-new Date(s*quarter).getTimezoneOffset()
 return 'UTC'+(mins<0?'−':'+')+Math.floor(Math.abs(mins)/60)+(mins%60?':'+String(Math.abs(mins)%60).padStart(2,'0'):'')
}
function appearanceList(item,start){
 const rows=[]
 for(let s=start;s<start+192&&s<eventEnd;s++){
   const offer=offers(s).find(o=>key(o)===key(item))
   if(offer)rows.push(offer)
 }
 return rows
}
function showTimes(){
 const rows=appearanceList(selected,current)
 const lowest=Math.min(...rows.map(r=>r.price))
 const changes=offsetLabel(current)!==offsetLabel(current+192)
 $('itemTitle').textContent=selected.name
 $('itemType').textContent=groups[selected.g].label
 $('localTime').textContent=zone+' · '+offsetLabel(current)+' · 24-hour clock'
 $('windows').innerHTML=rows.map(({slot:s,price})=>{
   const startDay=localDay(s),endDay=localDay(s+1)
   const end=(endDay===startDay?'':endDay+' ')+time(s+1)
   const best=price===lowest&&rows.length>1
   return `<div class="window ${best?'best':''}"><div><small>${startDay}${s===current?' · Available now':''}</small>
   <strong>${time(s)}${changes?' '+offsetLabel(s):''} – ${end}${changes?' '+offsetLabel(s+1):''}</strong></div>
   <div>${best?'<small>Lowest price</small>':''}<b>${money(price)}</b><small>${spins(price)}</small></div></div>`
 }).join('')||'<p>No appearances in the next 48 hours.</p>'
}
$('dismiss').onclick=()=>$('times').close()
$('times').onclick=e=>{
 if(e.target!==$('times'))return
 const r=e.target.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('times').close()
}
function tick(){
 const now=Date.now(),s=slotAt(now)
 if(s!==current){current=s;schedule=null;decks.clear();render();if($('times').open)showTimes()}
 if(s>=eventEnd){$('timer').textContent='Ended';$('progress').style.width='0%';return}
 const secs=Math.ceil((quarter-now%quarter)/1000)
 $('timer').textContent=[Math.floor(secs/60),secs%60].map(n=>String(n).padStart(2,'0')).join(':')
 $('progress').style.width=secs/9+'%'
}
render();tick();setInterval(tick,1000);document.addEventListener('visibilitychange',tick)
