(()=>{
'use strict';
const $=id=>document.getElementById(id),root='/api/match-archive/',type=document.body.dataset.archive,id=new URLSearchParams(location.search).get('id'),content=$('content'),filters=$('filters');
const modes=[['','All modes'],['main','Main'],['pro','Pro'],['8v8','8v8'],['customs','Customs'],['competitive','Competitive'],['og','OG'],['unknown','Unknown']];
const nameMode=v=>modes.find(x=>x[0]===v)?.[1]||v;
const el=(tag,value,cls)=>{const x=document.createElement(tag);if(value!==undefined)x.textContent=String(value??'—');if(cls)x.className=cls;return x;};
const link=(label,url)=>{const a=el('a',label);a.href=url;return a;};
const matchLink=(m)=>link(m.home_score+' – '+m.away_score,'/matches/?id='+encodeURIComponent(m.id));
const date=t=>new Date(t).toLocaleString();
const duration=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const status=(msg,error=false)=>{$('status').textContent=msg;$('status').className=error?'error':'muted';};
async function api(path){const r=await fetch(root+path,{headers:{Accept:'application/json'},cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error==='not_found'?'Not found or no longer public.':'Archive unavailable.');return d;}
function table(headers){const wrap=el('div',undefined,'table-wrap'),t=el('table'),head=el('thead'),tr=el('tr');for(const h of headers)tr.append(el('th',h));head.append(tr);const body=el('tbody');t.append(head,body);wrap.append(t);return {wrap,body};}
function row(body,values){const tr=el('tr');for(const v of values){const td=el('td');if(v instanceof Node)td.append(v);else td.textContent=v??'—';tr.append(td);}body.append(tr);}
function selector(label,options){const l=el('label',label),s=el('select');for(const [v,n] of options){const o=el('option',n);o.value=v;s.append(o);}l.append(s);filters.append(l);return s;}
let offset=0,generation=0,loading=false;
async function browse(path,headers,makeRow,reset=true){if(!reset&&loading)return;const gen=reset?++generation:generation;loading=true;$('more').disabled=true;if(reset){content.replaceChildren();offset=0;status('Loading…');}
try{const separator=path.includes('?')?'&':'?',data=await api(path+separator+'limit=25&offset='+offset);if(gen!==generation)return;let body=content.querySelector('tbody');if(!body){const t=table(headers);content.append(t.wrap);body=t.body;}for(const m of data.items)row(body,makeRow(m));offset=data.nextOffset;$('more').hidden=offset===null;status(body.children.length?body.children.length+' results':'No published records yet.');}
catch(e){if(gen===generation)status(e.message,true);}finally{if(gen===generation){loading=false;$('more').disabled=false;}}}
function matches(){const mode=selector('Game mode',modes);const run=(reset=true)=>browse('matches?mode='+encodeURIComponent(mode.value),['Date','Mode','Score','Duration'],m=>[date(m.started_at),nameMode(m.mode),matchLink(m),duration(m.duration_ms)],reset);mode.onchange=()=>run();$('more').onclick=()=>run(false);run();}
async function match(){const d=await api('matches/'+encodeURIComponent(id)),m=d.match;$('heading').textContent='Match details';$('intro').textContent='Publisher-reviewed recording · '+nameMode(m.mode)+' · '+date(m.started_at);const top=el('section',undefined,'panel');const h=el('div',undefined,'score-head');h.append(el('strong','HOME'),el('span',duration(m.duration_ms),'muted'),el('strong','AWAY'));top.append(h,el('div',m.home_score+' : '+m.away_score,'score'),el('p','Near-full recorded candidate. Original replay remains private unless separately approved.','note'));if(d.replays.length){const actions=el('div',undefined,'row');for(const replay of d.replays){const watch=link('▶ Watch replay','/replays/?matchId='+encodeURIComponent(m.id)+'&replayId='+encodeURIComponent(replay.id));watch.className='match-link';actions.append(watch,link('Download ZIP','/api/match-archive/matches/'+encodeURIComponent(m.id)+'/replays/'+encodeURIComponent(replay.id)));}top.append(actions);}content.append(top);
for(const team of ['home','away','both']){const ps=d.players.filter(p=>p.team===team);if(!ps.length)continue;const box=el('section',undefined,'panel');box.append(el('h2',team==='home'?'Home':team==='away'?'Away':'Team changed'));const t=table(['Player','Styles','Goals','Assists','Saves','Steals','Points','Coverage']);for(const p of ps)row(t.body,[link(p.username,'/players/?id='+encodeURIComponent(p.roblox_id)),d.styles.filter(s=>s.roblox_id===p.roblox_id).map(s=>s.style).join(', ')||'—',p.goals,p.assists,p.saves,p.steals,p.points,p.stats_quality==='final_observed'?'Final observed':p.stats_quality==='left_early'?'Left early':'Unconfirmed']);box.append(t.wrap);content.append(box);}
content.append(el('p','Early-leaver counters are last observations, not verified final totals, and are excluded from career totals. Missing counters are shown as —.','note'));status('');}
function players(){const l=el('label','Username or Roblox ID'),q=el('input');q.type='search';q.placeholder='Search players';q.maxLength=50;l.append(q);filters.append(l);const run=(reset=true)=>browse('players?q='+encodeURIComponent(q.value.trim()),['Username','Roblox ID'],p=>[link(p.username,'/players/?id='+encodeURIComponent(p.roblox_id)),p.roblox_id],reset);let timer;q.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>run(),250);};$('more').onclick=()=>run(false);run();}
function metricCard(label,value,detail){const box=el('div',undefined,'metric');box.append(el('small',label),el('strong',value??'—'));if(detail)box.append(el('small',detail));return box;}
function outcome(m){if(m.stats_quality!=='final_observed'||!['home','away'].includes(m.team))return ['Unconfirmed','neutral'];const own=m.team==='home'?m.home_score:m.away_score,other=m.team==='home'?m.away_score:m.home_score;return own>other?['Win','win']:own<other?['Loss','loss']:['Draw','neutral'];}
function historyCard(m){
 const [result,kind]=outcome(m),box=el('article',undefined,'history-card '+kind);
 const top=el('div',undefined,'history-top');top.append(el('span',result,'result '+kind),el('small',nameMode(m.mode)+' · '+date(m.started_at)),el('span',duration(m.duration_ms),'muted'));box.append(top);
 const mid=el('div',undefined,'history-mid'),score=el('div',undefined,'history-score');score.append(el('small','HOME · AWAY'),matchLink(m),el('small','Played for '+m.team));const style=el('div',undefined,'history-style');style.append(el('small','Styles'),el('strong',(m.styles||[]).join(' · ')||'Unknown'));mid.append(score,style);box.append(mid);
 const stats=el('div',undefined,'history-stats');for(const [label,key] of [['Goals','goals'],['Assists','assists'],['Saves','saves'],['Steals','steals'],['Points','points']])stats.append(metricCard(label,m[key]));box.append(stats);
 const actions=el('div',undefined,'row history-actions');actions.append(link('Match details','/matches/?id='+encodeURIComponent(m.id)));if(m.replay_id)actions.append(link('▶ Watch replay','/replays/?matchId='+encodeURIComponent(m.id)+'&replayId='+encodeURIComponent(m.replay_id)));if(m.stats_quality!=='final_observed')actions.append(el('small','Partial observation · excluded from career totals'));box.append(actions);return box;
}
function trendChart(matches,key){
 const wrap=el('div',undefined,'trend-wrap'),data=matches.slice().reverse(),known=data.map(m=>m.stats_quality==='final_observed'&&Number.isFinite(m[key])?m[key]:null);
 if(!known.some(v=>v!==null)){wrap.append(el('p','No confirmed '+key+' observations in these matches.'));return wrap;}
 const max=Math.max(1,...known.filter(v=>v!==null)),bars=el('div',undefined,'trend-bars');
 data.forEach((m,i)=>{const v=known[i],bar=link('', '/matches/?id='+encodeURIComponent(m.id));bar.className='trend-bar';bar.title=date(m.started_at)+' · '+(v===null?'Unknown':v+' '+key);bar.setAttribute('aria-label',bar.title);const track=el('div',undefined,'trend-track'),fill=el('div',undefined,v===null?'trend-fill unknown':'trend-fill');fill.style.height=v===null?'4px':Math.max(3,v/max*100)+'%';track.append(fill);bar.append(el('strong',v??'—'),track,el('small',String(i+1)));bars.append(bar);});
 wrap.append(bars,el('small','Oldest → newest · select a bar to open its match. Unknown observations are not zero.'));return wrap;
}
async function profile(){
 const d=await api('players/'+encodeURIComponent(id));
 $('heading').textContent=d.player.display_name||d.player.username;$('intro').textContent='@'+d.player.username+' · Roblox ID '+d.player.roblox_id;
 const roblox=link('View Roblox profile ↗','https://www.roblox.com/users/'+encodeURIComponent(d.player.roblox_id)+'/profile');$('intro').after(roblox);
 const summary=el('section',undefined,'panel'),summaryTitle=el('h2','Overview'),summaryBody=el('div');summary.append(summaryTitle,summaryBody);filters.before(summary);
 const modeOptions=modes.filter(x=>x[0]&&d.stats.some(s=>s.mode===x[0]));
 const mode=selector('Game mode',modeOptions.length?modeOptions:[['unknown','Unknown']]);
 const sort=selector('Sort matches',[['recent','Recent'],['saves','Most saves'],['goals','Most goals'],['assists','Most assists']]);
 const historyHead=el('h2','Match history');filters.before(historyHead);
 const trend=el('section',undefined,'panel'),trendHead=el('div',undefined,'row'),trendBody=el('div'),trendSelect=el('select');trendSelect.setAttribute('aria-label','Performance metric');for(const key of ['saves','goals','assists','steals','points']){const opt=el('option',key[0].toUpperCase()+key.slice(1));opt.value=key;trendSelect.append(opt);}trendHead.append(el('h2','Last 10 matches'),trendSelect);trend.append(trendHead,trendBody);filters.before(trend);trend.after(historyHead);
 let trendData=[],trendGeneration=0;
 function overview(){
  summaryBody.replaceChildren();summaryTitle.textContent=nameMode(mode.value)+' overview';
  const stats=d.stats.find(s=>s.mode===mode.value);if(!stats){summaryBody.append(el('p','No matches in this mode.'));return;}
  const grid=el('div',undefined,'cards');grid.append(metricCard('Appearances',stats.matches),metricCard('Win rate',stats.known_results?Math.round(100*stats.wins/stats.known_results)+'%':'—',stats.known_results+' known results'));
  for(const key of ['goals','assists','saves','steals'])grid.append(metricCard(key[0].toUpperCase()+key.slice(1),stats[key],(stats['known_'+key]??0)+' known matches'));
  summaryBody.append(grid,el('p','Career totals include final-observed counters only. Early leavers and unknown counters are excluded.','note'));
  const records=(d.records||[]).filter(r=>r.mode===mode.value);if(records.length){summaryBody.append(el('h2','Personal records'));const recordGrid=el('div',undefined,'cards');for(const key of ['saves','goals','assists','steals','points']){const r=records.find(x=>x.metric===key);if(!r)continue;const card=metricCard('Most '+key,r.value);card.append(link('View match','/matches/?id='+encodeURIComponent(r.id)));recordGrid.append(card);}summaryBody.append(recordGrid);}
 }
 async function loadTrend(){const gen=++trendGeneration;trendBody.replaceChildren(el('p','Loading recent matches…'));try{const result=await api('players/'+encodeURIComponent(id)+'/matches?mode='+encodeURIComponent(mode.value)+'&sort=recent&limit=10');if(gen!==trendGeneration)return;trendData=result.items;trendBody.replaceChildren(trendChart(trendData,trendSelect.value));}catch(e){if(gen===trendGeneration)trendBody.replaceChildren(el('p',e.message));}}
 trendSelect.onchange=()=>trendBody.replaceChildren(trendChart(trendData,trendSelect.value));
 let pageOffset=0,historyGen=0,busy=false;
 async function history(reset=true){if(!reset&&(busy||pageOffset===null))return;const gen=reset?++historyGen:historyGen;busy=true;$('more').disabled=true;if(reset){content.replaceChildren();pageOffset=0;$('more').hidden=true;status('Loading…');}
 try{const result=await api('players/'+encodeURIComponent(id)+'/matches?mode='+encodeURIComponent(mode.value)+'&sort='+encodeURIComponent(sort.value)+'&limit=25&offset='+pageOffset);if(gen!==historyGen)return;for(const m of result.items)content.append(historyCard(m));pageOffset=result.nextOffset;$('more').hidden=pageOffset===null;status(content.children.length?content.children.length+' matches shown':'No published matches yet.');}catch(e){if(gen===historyGen)status(e.message,true);}finally{if(gen===historyGen){busy=false;$('more').disabled=false;}}}
 mode.onchange=()=>{overview();loadTrend();history();};sort.onchange=()=>history();$('more').onclick=()=>history(false);overview();loadTrend();history();
}
function leaderboard(){
 const mode=selector('Game mode',modes.filter(x=>x[0]));mode.value='main';
 const metric=selector('Rank by',[['saves','Saves'],['goals','Goals'],['assists','Assists'],['steals','Steals'],['points','Points'],['wins','Wins']]);
 const min=selector('Minimum known matches',[['1','1 match'],['3','3 matches'],['5','5 matches'],['10','10 matches'],['20','20 matches']]);
 const run=(reset=true)=>browse('leaderboard?mode='+encodeURIComponent(mode.value)+'&metric='+encodeURIComponent(metric.value)+'&minMatches='+encodeURIComponent(min.value),['Rank','Player','Total','Known / observed matches'],p=>[p.rank,link(p.username,'/players/?id='+encodeURIComponent(p.roblox_id)),p.total,p.known_matches+' / '+p.observed_matches],reset);
 mode.onchange=metric.onchange=min.onchange=()=>run();$('more').onclick=()=>run(false);run();
}
(async()=>{try{if(type==='leaderboard'){leaderboard();return;}if(type==='matches'){if(id)await match();else matches();}else{if(id)await profile();else players();}}catch(e){status(e.message,true);}})();
})();