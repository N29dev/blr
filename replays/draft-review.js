/* Browser-only draft review. Candidates are observations, never authoritative publication data. */
(()=>{
'use strict';
const counterKeys=['Goals','Assists','Saves','Steals','Points'];
function integer(v){if(typeof v==='string'&&/^\d{1,6}$/.test(v))v=Number(v);return Number.isSafeInteger(v)&&v>=0&&v<=1000000?v:null;}
function clock(v){const m=typeof v==='string'&&v.trim().match(/^(\d{1,3}):([0-5]\d)$/);return m?Number(m[1])*60+Number(m[2]):null;}
function sample(f){const s=f.scoreboard;if(!s)return null;const home=integer(s.home),away=integer(s.away),timer=clock(s.timer);return home===null||away===null?null:{t:f.t,home,away,timer};}
function analyze(frames,roster,meta={}){
 if(!Array.isArray(frames)||!frames.length)return [];
 const knownSixMinute=String(meta.placeId)==='18668065416';
 const candidates=[];let first=null,last=null,boards=new Map(),styles=new Map(),lastBoardTime=null,lastBoardIds=new Set(),issues=new Set(),waiting=false;
 function clear(){first=null;last=null;boards=new Map();styles=new Map();lastBoardTime=null;lastBoardIds=new Set();issues=new Set();}
 function finish(resetTime=null,reason='end_of_recording'){
  if(!first||!last||last.t-first.t<15)return;
  const startNear=knownSixMinute&&first.home===0&&first.away===0&&first.timer!==null&&first.timer>=350&&first.timer<=360;
  const players=[...boards].map(([id,b])=>{const info=roster?.[id]||{};const recordedUserId=String(info.userId||info.robloxId||'');return {id,username:typeof info.username==='string'?info.username:null,recordedUserId:/^\d{1,20}$/.test(recordedUserId)?recordedUserId:null,team:b.team,style:[...(styles.get(id)||[])],at:b.at,counters:b.counters,lastSnapshot:lastBoardIds.has(id),counterReset:b.counterReset};}).sort((a,b)=>a.team.localeCompare(b.team)||(b.counters.Points??-1)-(a.counters.Points??-1));
  const warnings=[...issues];
  if(!startNear)warnings.push('Start is partial or unconfirmed (not a near-start 0–0 six-minute clock).');
  if(reason!=='score_reset')warnings.push('No recognized end-of-match reset.');
  if(!meta.complete)warnings.push('Recorder did not mark the recording complete.');
  if(players.some(p=>!p.lastSnapshot))warnings.push('Some players left before the last scoreboard sample; their latest observations may be incomplete.');
  if(players.some(p=>p.counterReset))warnings.push('Some player counters decreased; do not sum or treat them as final totals.');
  if(players.some(p=>!p.recordedUserId))warnings.push('Permanent Roblox IDs are absent for some players; usernames require resolution.');
  if(lastBoardTime===null||last.t-lastBoardTime>3)warnings.push('No recent pre-reset player scoreboard sample.');
  candidates.push({start:first,end:last,resetTime,reason,coverage:startNear&&reason==='score_reset'?'near_full_candidate':'partial_or_unconfirmed',lastBoardTime,players,warnings});
 }
 for(const f of frames){
  const s=sample(f);
  if(s){
   if(first&&last){
    const drops=s.home<last.home||s.away<last.away||(s.home===0&&s.away===0&&last.home===0&&last.away===0&&last.timer!==null&&last.timer<=5&&s.timer!==null&&s.timer>=20&&s.timer<=35);
    const reset=drops&&s.home===0&&s.away===0&&s.timer!==null&&s.timer>=20&&s.timer<=35;
    if(reset){finish(s.t,'score_reset');clear();waiting=true;continue;}
    if(drops){issues.add('Score decreased outside a recognized lobby reset.');finish(s.t,'ambiguous_score_decrease');clear();}
   }
   if(waiting){
    if(s.home===0&&s.away===0&&s.timer!==null&&s.timer<=35)continue;
    if(s.timer===null)continue;
    waiting=false;
   }
   if(!first){
    // Avoid treating the initial 30-second lobby countdown as a match.
    if(s.home===0&&s.away===0&&s.timer!==null&&s.timer<=35){waiting=true;continue;}
    first=s;
   }
   last=s;
  }
  if(!first||waiting)continue;
  for(const p of f.players||[]){const id=String(p.id);if(p.kind==='npc'||roster?.[id]?.kind==='npc'||typeof p.style!=='string'||!p.style||p.style.length>80)continue;if(!styles.has(id))styles.set(id,new Set());styles.get(id).add(p.style);}
  if(Array.isArray(f.playerScoreboard)&&f.playerScoreboard.length){
   lastBoardTime=f.t;lastBoardIds=new Set();
   for(const row of f.playerScoreboard){
    const id=String(row.id);if(!['Home','Away'].includes(row.team)||roster?.[id]?.kind==='npc'||lastBoardIds.has(id))continue;lastBoardIds.add(id);
    const counters={};for(const k of counterKeys)counters[k]=integer(row[k]);
    const prev=boards.get(id);const counterReset=!!prev?.counterReset||!!prev&&counterKeys.some(k=>prev.counters[k]!==null&&counters[k]!==null&&counters[k]<prev.counters[k]);
    if(prev&&prev.team!==row.team)issues.add('A recorded player changed teams.');
    boards.set(id,{team:row.team,at:f.t,counters,counterReset});
   }
  }
 }
 finish();return candidates;
}
globalThis.BLRDraftReview=Object.freeze({analyze});
})();
