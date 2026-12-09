import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const context=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('./analysis.js',import.meta.url),'utf8'),context);
const analyze=context.analyzeReplay;
const geometry={bounds:{minX:0,maxX:100,minZ:0,maxZ:75}};
const player=(x,held=false)=>({id:1,team:'Home',cf:[x,0,25],hasBall:held});
const away={id:2,team:'Away',cf:[90,0,25]};
const f=(t,x,ball,stats={})=>({t,players:[player(x,ball.owner===1),away],ball,localStats:stats});
const data=[
 f(0,10,{state:'held',owner:1,cf:[10,0,25]},{Goals:2,Style:'Aiku',Flow:'Puzzle'}),
 f(.1,12,{state:'free',cf:[12,0,25]},{Goals:3}),
 f(.2,14,{state:'unknown'}),
 f(.3,16,{state:'held',owner:2,cf:[90,0,25]}),
 f(.4,18,{state:'held',owner:2,cf:[90,0,25]},{Goals:3}),
 f(1,50,{state:'free'})
];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
test('time-weighted possession, distance, gaps, and match counter deltas',()=>{
 const m=analyze(data,geometry,{localId:1}),a=m.actors.get('1');
 close(m.covered,.4);close(m.gapSeconds,.6);
 close(m.teams.Home,.1);close(m.teams.Away,.1);close(m.teams.free,.1);close(m.teams.unknown,.1);
 close(a.distance,8);close(a.held,.1);close(a.heat.reduce((x,y)=>x+y,0),.4);
 assert.equal(a.counters.Goals,1);assert.equal(m.actors.get('2').counters.Goals,undefined);
 assert.equal([...a.styles][0],'Aiku');
});
test('time range and carry-forward style, missing values remain unavailable',()=>{
 const m=analyze(data,geometry,{localId:1,start:.15,end:.35}),a=m.actors.get('1');
 close(m.covered,.2);close(a.distance,4);close(a.held,0);
 assert.equal([...a.styles][0],'Aiku');assert.equal(a.counters.Saves,undefined);
});
test('teleport excluded from movement, position remains observed',()=>{
 const m=analyze([f(0,1,{state:'free'}),f(.1,99,{state:'free'})],geometry);
 const a=m.actors.get('1');close(a.distance,0);close(a.excluded,.1);close(a.seconds,.1);
});
test('explicit cutscene removes interval',()=>{
 const m=analyze([f(0,10,{state:'free'},{InCutscene:true}),f(.1,11,{state:'free'})],geometry,{localId:1});
 close(m.covered,0);close(m.gapSeconds,.1);
});

test('goal explosion window excludes movement but preserves counter credits',()=>{
 const rows=Array.from({length:81},(_,i)=>({...f(i/10,i<10?10:i<60?90:20,{state:'free'},{Goals:i<10?0:1}),scoreboard:{home:i<10?0:1,away:0}}));
 const m=analyze(rows,geometry,{localId:1,goalPause:5}),a=m.actors.get('1');
 assert.ok(m.celebrationSeconds>=5);assert.ok(m.celebrationSeconds<5.5);
 assert.equal(a.counters.Goals,1);assert.ok(a.heat.reduce((x,y)=>x+y,0)<3);
 const raw=analyze(rows,geometry,{goalPause:0});close(raw.celebrationSeconds,0);
});
test('attack alignment rotates the home heatmap by 180 degrees',()=>{
 const raw=analyze(data,geometry).actors.get('1').heat;
 const aligned=analyze(data,geometry,{alignAttack:true}).actors.get('1').heat;
 for(let i=0;i<raw.length;i++)close(raw[i],aligned[raw.length-1-i]);
});
test('overall uses account identity, keeps anonymous identities apart, and preserves missing counters',()=>{
 const one=analyze(data,geometry,{localId:1}),two=analyze(data,geometry);
 const groups=context.replayOverallGroups([
 {index:0,name:'A',roster:{1:{userId:'99',username:'Test'},2:{displayName:'Anonymous'}},analysis:one},
 {index:1,name:'B',roster:{1:{username:'TEST'},2:{displayName:'Anonymous'}},analysis:two}
 ]);
 assert.equal(groups.size,3);
 const group=groups.get('id:99'),agg=context.replayOverallAggregate(group);
 assert.equal(agg.matches,2);close(agg.seconds,.8);assert.equal(agg.stats.Goals.total,1);assert.equal(agg.stats.Goals.observed,1);
 close(context.replayOverallAggregate(group,'all','match').heat.reduce((x,y)=>x+y,0),2);
});

test('player moments distinguish defensive credits from action states and ignore malformed events',()=>{
 const rows=[{t:0,localStats:{Goals:0,Saves:2}},{t:.1,localStats:{Goals:1,Saves:2},events:[
 {t:.1,playerId:1,type:'goal_credit',source:'counter',delta:1},
 {t:.1,playerId:2,type:'save',source:'counter',delta:1},
 {t:.1,playerId:2,type:'dive',source:'state'},
 {t:.1,playerId:2,type:'save',source:'state'},
 {t:30,playerId:2,type:'steal',source:'counter',delta:1}
 ]},{t:.2,localStats:{Goals:1,Saves:3}}];
 const moments=context.replayPlayerMoments(rows,{localId:1});
 assert.equal(moments.get('1').length,2);
 assert.equal(moments.get('1')[0].source,'counter');
 assert.equal(moments.get('1')[1].source,'snapshot');
 assert.equal(moments.get('2').length,2);
 assert.equal(context.replayFilterMoments(moments.get('2'),'defense').length,1);
 assert.equal(context.replayFilterMoments(moments.get('2'),'attempt').length,1);
 assert.equal(context.replayFilterMoments(moments.get('1'),'all',.15,.3).length,1);
});
test('snapshot baselines and resets do not create fictitious highlights',()=>{
 const rows=[{t:0,localStats:{Goals:8}},{t:.1,localStats:{Goals:0}},{t:.2,localStats:{Goals:2}}];
 const result=context.replayPlayerMoments(rows,{localId:1}).get('1');
 assert.equal(result.length,1);assert.equal(result[0].delta,2);assert.equal(result[0].t,.2);
});

test('imported subplaces remain selectable even when reference place differs',()=>{
 const geometry={placeId:92517437168342};
 const r={meta:{placeId:106833553760600},frames:[{t:0},{t:1}]};
 const eligibility=context.replayOverallEligibility(r,geometry);
 assert.equal(eligibility.eligible,true);assert.equal(eligibility.mismatch,true);
 assert.equal(context.replayOverallEligibility({...r,meta:{placeId:String(geometry.placeId)}},geometry).mismatch,false);
 assert.equal(context.replayOverallEligibility({...r,meta:{personalLive:true}},geometry).eligible,false);
 assert.equal(context.replayOverallEligibility({...r,frames:[]},geometry).eligible,false);
});
test('ZIP containing multiple match folders imports separate matches with repeated chunk names',async()=>{
 const importContext=vm.createContext({TextEncoder,TextDecoder,DataView,Uint8Array,DecompressionStream,Blob,crypto:globalThis.crypto});
 vm.runInContext(fs.readFileSync(new URL('./import.js',import.meta.url),'utf8'),importContext);
 const frame={t:0,players:[{id:1,team:'Home',cf:[0,0,0]}]};
 const local=[],central=[];let offset=0;
 for(const [dir,placeId] of [['batch/match-a',1],['batch/match-b',2]]){
  for(const [name,value] of [['metadata.json',{id:dir,placeId}],['players.json',{'1':{username:'Test'}}],['chunk_000001.json',[frame,{...frame,t:.1}]]]){
   const path=Buffer.from(dir+'/'+name),data=Buffer.from(JSON.stringify(value));
   const header=Buffer.alloc(30);header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt32LE(data.length,18);header.writeUInt32LE(data.length,22);header.writeUInt16LE(path.length,26);
   const entry=Buffer.alloc(46);entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);entry.writeUInt16LE(20,6);entry.writeUInt32LE(data.length,20);entry.writeUInt32LE(data.length,24);entry.writeUInt16LE(path.length,28);entry.writeUInt32LE(offset,42);
   local.push(header,path,data);central.push(entry,path);offset+=header.length+path.length+data.length;
  }
 }
 const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(6,8);end.writeUInt16LE(6,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
 const zip=new Blob([...local,directory,end]);Object.defineProperty(zip,'name',{value:'matches.zip'});
 const matches=await importContext.parseReplayFiles([zip]);
 assert.equal(matches.length,2);assert.equal(matches[0].name,'batch/match-a');assert.equal(matches[1].name,'batch/match-b');
 assert.equal(matches[0].chunks.length,2);assert.equal(matches[1].m.placeId,2);assert.notEqual(matches[0].fp,matches[1].fp);
 for(const match of matches)assert.equal(context.replayOverallEligibility({meta:match.m,frames:match.chunks},{placeId:3}).eligible,true);
});

test('post-goal movement resumes on actual countdown, not a fixed delay',()=>{
 const rows=Array.from({length:151},(_,i)=>({...f(i/10,i<10?10:i<120?80:20,{state:'free'},{Goals:i<10?0:1}),scoreboard:{home:i<10?0:1,away:0,timer:i<10?'4:31':i<120?'4:30':'4:29'}}));
 const m=analyze(rows,geometry,{localId:1}),a=m.actors.get('1');
 close(m.celebrationSeconds,11);close(m.covered,4);assert.equal(a.counters.Goals,1);assert.equal(m.goalFallbackCount,0);
 // The restart teleport and explosion movement do not count.
 close(a.distance,0);close(a.heat.reduce((x,y)=>x+y,0),4);
});
test('short celebrations resume promptly and final goals stay excluded until recording ends',()=>{
 const row=(t,home,timer)=>({t,scoreboard:{home,away:0,timer}});
 const windows=context.replayGoalWindows([row(0,0,'2:01'),row(1,1,'2:00'),row(2,1,'2:00'),row(3,1,'1:59'),row(4,2,'1:58'),row(20,2,'1:58')]);
 assert.equal(JSON.stringify(windows),'[[1,3],[4,20]]');assert.equal(windows.fallbackCount,0);
});
test('missing timer uses explicit fallback and countdown zero never resumes without a tick',()=>{
 const row=(t,home,timer)=>({t,scoreboard:{home,away:0,timer}});
 const missing=context.replayGoalWindows([row(0,0,null),row(1,1,null),row(20,1,null)]);
 assert.equal(JSON.stringify(missing),'[[1,6]]');assert.equal(missing.fallbackCount,1);
 const final=context.replayGoalWindows([row(0,0,'0:01'),row(1,1,'0:00'),row(20,1,'0:00')]);
 assert.equal(JSON.stringify(final),'[[1,20]]');
});

test('loaded match leaderboard ranks totals and averages without ranking missing counters',()=>{
 const actor=(id,goals,seconds=10)=>({id,seconds,held:2,distance:50,moveSeconds:5,excluded:0,maxSpeed:10,styles:new Set(),counters:goals==null?{}:{Goals:goals},heat:new Float64Array(972),heldHeat:new Float64Array(972),withoutHeat:new Float64Array(972)});
 const group=(key,label,values)=>({key,label,rows:new Map(values.map((v,i)=>[i,actor(key,v)]))});
 const groups=new Map([['a',group('a','Alpha',[3,3])],['b',group('b','Beta',[4])],['c',group('c','Charlie',[null])],['d',group('d','Delta',[4,null])],['e',group('e','Echo',[0])]]);
 const total=context.replayLeaderboardRows(groups,'total','Goals');
 assert.equal(total.map(x=>x.key).join(','),'a,d,b,e,c');assert.equal(total.map(x=>x.rank??'-').join(','),'1,2,2,4,-');
 const avg=context.replayLeaderboardRows(groups,'average','Goals');assert.equal(avg.map(x=>x.key).join(','),'d,b,a,e,c');
 assert.equal(avg[0].metrics.Goals,4);assert.equal(avg[0].coverage.Goals,1);assert.equal(avg[0].matches,2);
 assert.equal(context.replayLeaderboardRows(groups,'total','Goals',2,'ALP')[0].key,'a');
 assert.equal(context.replayLeaderboardRows(groups,'total','distance')[0].metrics.distance,100);
});

test('remote scoreboard points and zero counters are available without double counting sparse credits',()=>{
 const rows=[
 {...f(0,10,{state:'free'},{Points:0}),playerScoreboard:[{id:1,team:'Home',Points:0},{id:2,team:'Away',Points:0,Goals:0,Saves:0}]},
 {...f(.1,11,{state:'free'},{Points:30}),playerScoreboard:[{id:1,team:'Home',Points:30},{id:2,team:'Away',Points:150,Goals:1,Saves:0}],events:[{source:'counter',type:'goal_credit',playerId:2,t:.1,delta:1}]},
 {...f(.2,12,{state:'free'},{Points:40}),playerScoreboard:[{id:1,team:'Home',Points:40},{id:2,team:'Away',Points:200,Goals:1,Saves:0}]}
 ];
 const m=analyze(rows,geometry,{localId:1});
 assert.equal(m.actors.get('1').counters.Points,40);
 assert.equal(m.actors.get('2').counters.Points,200);
 assert.equal(m.actors.get('2').counters.Goals,1);
 assert.equal(m.actors.get('2').counters.Saves,0);
 assert.equal(m.actors.get('2').counters.Steals,undefined);
});
test('scoreboard counter resets, reconnects and selected time ranges preserve observed deltas',()=>{
 const row=(t,points,session)=>({t,playerScoreboard:[{id:2,team:'Away',Points:points,replaySessionId:session}]});
 const rows=[row(0,100,'a'),row(1,120,'a'),row(2,130,'a'),row(3,0,'a'),row(4,50,'a'),row(5,200,'b'),row(6,230,'b')];
 const m=context.replayBoardCounterDeltas(rows,1.5,6);
 assert.equal(m.get('2').Points,90);
 const single=context.replayBoardCounterDeltas([row(0,200,'b')],0,1);
 assert.equal(single.has('2'),false);
});

test('ownership transfers count teammate receptions, not repeated same-player M1',()=>{
 const geom={bounds:{minX:0,maxX:100,minZ:0,maxZ:75},characterRestYApprox:0};
 const p=(id,team,x)=>({id,team,cf:[x,0,25]});
 const players=[p(1,'Away',10),p(2,'Away',40),p(3,'Home',55)];
 const row=(t,owner,x)=>({t,players,ball:{state:owner==null?'free':'held',owner,cf:[x,0,25]}});
 const rows=[row(0,1,10),row(.1,null,15),row(.2,1,20),row(.3,null,25),row(.4,2,40),row(.5,null,45),row(.6,3,55),row(.7,3,55)];
 const m=analyze(rows,geom),a=m.actors.get('1'),b=m.actors.get('2'),c=m.actors.get('3');
 assert.equal(a.counters.CompletedTransfers,1);assert.equal(a.counters.Acquisitions,0);assert.equal(a.counters.ForwardPasses,1);
 assert.equal(b.counters.Receptions,1);assert.equal(c.counters.Interceptions,1);assert.equal(b.counters.Turnovers,1);
});
test('per-five-minute ranks use observed metric time, with a minimum time filter',()=>{
 const actor={seconds:600,held:60,distance:1200,moveSeconds:600,excluded:0,maxSpeed:10,styles:new Set(),counters:{Goals:4,Receptions:8},metricSeconds:{Receptions:300},heat:new Float64Array(972),heldHeat:new Float64Array(972),withoutHeat:new Float64Array(972)};
 const groups=new Map([['a',{key:'a',label:'A',rows:new Map([[0,actor]])}]]);
 const r=context.replayLeaderboardRows(groups,'rate','Goals')[0];close(r.metrics.Goals,2);close(r.metrics.Receptions,8);close(r.metrics.distance,600);
 assert.equal(context.replayLeaderboardRows(groups,'rate','Goals',1,'',601).length,0);
});

test('rating v2 is role-relative, rewards sustained defense, and shrinks tiny samples',()=>{
 const actor=(seconds,role,counters)=>({seconds,role,roleSeconds:seconds,counters,metricSeconds:{}});
 const group=(...rows)=>({rows:new Map(rows.map((v,i)=>[i,v]))});
 const baseline=context.replayRatingDetails(group(actor(600,'GK',{Saves:6,CompletedTransfers:8.8,Steals:0.9})));
 close(baseline.rating,6);
 const defender=context.replayRatingDetails(group(actor(1200,'CB',{Goals:0,Assists:1,Steals:16,CompletedTransfers:32,ProgressivePasses:12})));
 const striker=context.replayRatingDetails(group(actor(1200,'ST',{Goals:4,Assists:2,Steals:2,CompletedTransfers:12,ProgressivePasses:2})));
 assert.ok(defender.rating>striker.rating);
 const short=context.replayRatingDetails(group(actor(120,'GK',{Saves:4,Steals:1,CompletedTransfers:2})));
 const long=context.replayRatingDetails(group(actor(1200,'GK',{Saves:40,Steals:10,CompletedTransfers:20})));
 assert.ok(long.rating>short.rating);
 assert.equal(context.replayRatingDetails(group(actor(60,'ST',{Goals:9,Assists:2}))).rating,null);
});
test('rating pools same-role observations and does not use missing or duplicated metrics as zero',()=>{
 const actor=(seconds,counters)=>({seconds,role:'CM',roleSeconds:seconds,counters,metricSeconds:{}});
 const group=(...rows)=>({rows:new Map(rows.map((v,i)=>[i,v]))});
 const c={Goals:2,Assists:4,Steals:6,CompletedTransfers:20,ProgressivePasses:8};
 const whole=context.replayRatingDetails(group(actor(600,c)));
 const half=Object.fromEntries(Object.entries(c).map(([k,v])=>[k,v/2]));
 const split=context.replayRatingDetails(group(actor(300,half),actor(300,half)));
 close(whole.rating,split.rating);
 const noisy=context.replayRatingDetails(group(actor(600,{...c,Points:99999,AbilityUses:9999,AerialWins:9999})));
 close(whole.rating,noisy.rating);
 const missing=context.replayRatingDetails(group(actor(600,{Goals:0})));
 assert.equal(missing.rating,null);
});

test('calibrated roles recognize central-forward slots and consistent partial role coverage',()=>{
 assert.equal(context.replayRatingRole({seconds:300,role:'CFL',roleSeconds:200}),'ST');
 assert.equal(context.replayRatingRole({seconds:300,roleExposure:{LW:60,RW:65}}),'WING');
 assert.equal(context.replayRatingRole({seconds:300,roleExposure:{CFR:100,CM:90}}),'GENERAL');
 assert.equal(context.replayRatingRole({seconds:300,roleExposure:{GK:20}}),'GENERAL');
});
test('defensive quality discounts overlap and caps inferred interception rates',()=>{
 const a={seconds:300,counters:{Steals:2,Interceptions:5},metricSeconds:{Interceptions:300}};
 const m=context.replayRatingMetric(a,'DefenseQuality','MID',.96);
 close(m.count,3.05);
 const b={...a,counters:{Steals:2,Interceptions:1}};
 close(context.replayRatingMetric(b,'DefenseQuality','MID',.96).count,2);
 const c={...a,counters:{Steals:2,Interceptions:1000}};
 close(context.replayRatingMetric(c,'DefenseQuality','MID',.96).count,4.1);
});
test('real recorder cutscene flag removes movement and match clock trims lobby not overtime',()=>{
 const r=analyze([{...f(0,10,{state:'free'}),cutscene:true},f(.1,12,{state:'free'}),f(.2,14,{state:'free'})],geometry);
 close(r.covered,.1);
 const row=(t,timer,home=0,away=0)=>({t,scoreboard:{timer,home,away}});
 const bounds=context.replayMatchClockBounds([row(0,'0:16'),row(16,'6:00'),row(376,'0:00',2,2),row(430,'0:00',2,3),row(439,'0:30',2,3),row(452,'0:30')]);
 assert.equal(bounds.start,16);assert.equal(bounds.end,439);
 const ordinary=context.replayMatchClockBounds([row(0,'6:00'),row(330,'0:30',1,0),row(360,'0:00',1,0)]);
 assert.equal(ordinary.end,360);
});

test('rating v4 keeps 6 at reference and expands above-reference utility',()=>{
 close(context.replayRatingScale(0),6);
 assert.ok(context.replayRatingScale(.15)>8);
 assert.ok(context.replayRatingScale(.25)>9);
 assert.ok(context.replayRatingScale(-.2)<6);
 assert.ok(context.replayRatingScale(1)<10);
});
test('best match rating remains separate from pooled rating',()=>{
 const actor=(seconds,goals)=>({seconds,role:'CFL',roleSeconds:seconds,counters:{Goals:goals,Assists:1,Steals:1,CompletedTransfers:2},metricSeconds:{}});
 const group={rows:new Map([[0,actor(300,4)],[1,actor(300,0)],[2,actor(30,10)]])};
 const matches=context.replayIndividualRatings(group);
 assert.equal(matches.length,2);assert.equal(matches[0].index,0);
 assert.ok(matches[0].rating>context.replayGroupRating(group));
});

test('compact chunks reconstruct exact samples, legacy import remains unchanged',async()=>{
 const c=vm.createContext({TextEncoder,TextDecoder,Blob});
 vm.runInContext(fs.readFileSync(new URL('./import.js',import.meta.url),'utf8'),c);
 const file=(name,data)=>({name,size:JSON.stringify(data).length,text:async()=>JSON.stringify(data)});
 const a={t:0,players:[{id:1,team:'Home',kind:'player',hasBall:false,cf:[1,2,3,0,0,0],style:'Nagi'}],ball:{state:'free',cf:[1,2,3,0,0,0]}};
 const b={t:.017,players:[{id:1,team:'Home',kind:'player',hasBall:true,cf:[4,2,3,0,0,0]}],events:[{type:'save',t:.016,playerId:1}]};
 const d={t:2,players:[{id:1,team:'Home',kind:'player',hasBall:false,cf:[5,2,3,0,0,0]}],cutscene:false};
 const first={format:'blr-compact-v1',frames:[[0,[[1,1,0,false,[63,1,2,3,0,0,0],{style:'Nagi'}]],{ball:a.ball}],[.017,[[1,1,0,true,[1,4]]],{events:b.events}]]};
 const next={format:'blr-compact-v1',frames:[[2,[[1,1,0,false,[63,5,2,3,0,0,0]]],{cutscene:false}]]};
 const old=await c.parseReplayFiles([file('chunk_000001.json',[a,b,d])]);
 const modern=await c.parseReplayFiles([file('chunk_000002.json',next),file('chunk_000001.json',first)]);
 const normalize=x=>JSON.parse(JSON.stringify(x));
 assert.deepEqual(normalize(old[0].chunks),[a,b,d]);
 assert.deepEqual(normalize(modern[0].chunks),[a,b,d]);
 const invalid={format:'blr-compact-v1',frames:[[0,[[1,1,0,false,[0]]],{}]]};
 await assert.rejects(c.parseReplayFiles([file('chunk_000001.json',invalid)]),/Missing compact keyframe/);
});

test('compact recording retains teleport, rotation, disappearance, reappearance and ball state exactly',()=>{
 const c=vm.createContext({});
 vm.runInContext(fs.readFileSync(new URL('./import.js',import.meta.url),'utf8'),c);
 const frames=[
  [0,[[1,1,0,false,[63,10,11,50,0,0,0]]],{ball:{state:'free',cf:[10,11,50,0,0,0]}}],
  [.017,[[1,1,0,true,[1,310]]],{ball:{state:'held',owner:1,cf:[310,11,50,0,0,0]}}],
  [.033,[[1,1,0,true,[16,3.141]]],{cutscene:true}],
  [.05,[],{ball:{state:'unknown'}}],
  [.067,[[1,2,0,false,[7,-100,500,-80]]],{cutscene:false}],
  [.083,[[1,2,0,false,[0]]],{}]
 ];
 const decoded=JSON.parse(JSON.stringify([...c.decodeCompactChunk({format:'blr-compact-v1',frames})]));
 assert.deepEqual(decoded.map(f=>f.players.map(p=>p.cf)),[
  [[10,11,50,0,0,0]],[[310,11,50,0,0,0]],[[310,11,50,0,3.141,0]],[],[[-100,500,-80,0,3.141,0]],[[-100,500,-80,0,3.141,0]]
 ]);
 assert.equal(decoded[1].ball.owner,1);
 assert.equal(decoded[2].cutscene,true);
 assert.equal(decoded[3].ball.state,'unknown');
 assert.equal(decoded[4].players[0].team,'Away');
 assert.equal(decoded[5].players[0].hasBall,false);
});

test('tied zero-clock overtime remains active and a tying goal does not exclude all overtime',()=>{
 const row=(t,timer,home,away)=>({t,scoreboard:{timer,home,away}});
 const frames=[row(0,'6:00',0,0),row(350,'0:10',1,0),row(360,'0:00',1,1),row(390,'0:30',1,1),row(900,'0:00',1,1),row(901,'0:00',2,1),row(910,'0:30',2,1),row(920,'0:30',0,0)];
 assert.equal(context.replayMatchClockBounds(frames).end,910);
 const windows=context.replayGoalWindows([row(359,'0:01',1,0),row(360,'0:00',1,1),row(900,'0:00',1,1)]);
 assert.equal(JSON.stringify(windows),'[[360,365]]');
});


test('batch import accepts more than the legacy 250,000 frame limit without dropping samples',async()=>{
 const c=vm.createContext({TextEncoder,TextDecoder,Blob});
 vm.runInContext(fs.readFileSync(new URL('./import.js',import.meta.url),'utf8'),c);
 assert.equal(vm.runInContext('MAX_REPLAY_FRAMES',c),1000000);
 const frames=Array.from({length:125001},(_,i)=>({t:i/60,players:[]}));
 const file=(name,frames)=>{const data=JSON.stringify({frames});return {name,size:data.length,text:async()=>data};};
 const matches=await c.parseReplayFiles([file('match-a.json',frames),file('match-b.json',frames)]);
 assert.equal(matches.length,2);
 assert.equal(matches.reduce((n,m)=>n+m.chunks.length,0),250002);
 assert.equal(matches[0].chunks.at(-1).t,125000/60);
});
