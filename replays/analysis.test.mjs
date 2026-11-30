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
 const m=analyze(rows,geometry,{localId:1}),a=m.actors.get('1');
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
