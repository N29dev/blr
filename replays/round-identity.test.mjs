import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({});
vm.runInContext(readFileSync(new URL('./import.js',import.meta.url),'utf8'),ctx);
const split=ctx.replayRoundSegments,same=ctx.replaySameRound;
const job='11111111-1111-1111-1111-111111111111';
const m={id:'rec-1',placeId:123,jobId:job,serverStartedAtMs:1796460000000,complete:true};
const roster={'1':{username:'Alpha'},'2':{username:'Beta'}};
const f=(t,home,away,timer)=>({t,scoreboard:{home,away,timer},players:[{id:1},{id:2}]});
test('splits multiple rounds, including a zero-zero reset',()=>{
 const frames=[f(0,0,0,'0:30'),f(30,0,0,'6:00'),f(390,0,0,'0:00'),f(391,0,0,'0:30'),f(421,0,0,'6:00'),f(600,1,0,'3:01'),f(781,1,0,'0:00'),f(782,0,0,'0:30')];
 const parts=split(frames,m,roster);assert.equal(parts.length,2);assert.equal(parts[0].frames[0].t,30);assert.equal(parts[1].frames[0].t,421);assert.equal(parts[0].meta.roundIdentity.start,m.serverStartedAtMs+30000);assert.equal(parts[1].meta.roundIdentity.home,1);
 assert.equal(same(parts[0].meta.roundIdentity,parts[1].meta.roundIdentity),false);
});
test('same round across recorders, different server and legacy handling',()=>{
 const p=split([f(0,0,0,'6:00'),f(360,1,0,'0:00'),f(361,0,0,'0:30')],m,roster)[0].meta.roundIdentity;
 assert.equal(same(p,{...p,start:p.start+700,end:p.end+700}),true);
 assert.equal(same(p,{...p,jobId:'22222222-2222-2222-2222-222222222222'}),false);
 assert.equal(same(p,{...p,jobId:null}),false);
 assert.equal(split([f(0,0,0,'5:00'),f(20,0,0,'4:40')],{},roster).length,1);
});
