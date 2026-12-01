import test from "node:test";
import assert from "node:assert/strict";
import "../shared/replay-media.js";
const M=globalThis.BLRReplayMedia;
test("score and counter cues, no goal-credit duplicate or state guess",()=>{const a=M.buildCueTimeline([{t:1,kind:"goal"}],[{t:1.1,type:"goal_credit",source:"counter"},{t:1.2,type:"save",source:"counter",id:1},{t:1.21,type:"save",source:"counter",id:1},{t:1.3,type:"stunned",source:"state"}]);assert.equal(a.length,2);assert.equal(M.cuesBetween(a,0,1.5).length,2);assert.equal(M.cuesBetween(a,1.5,0).length,0);assert.equal(M.cuesBetween(a,0,3).length,0);});
test("combined signals require same explicit actor; never confirm outcomes",()=>{const p=M.validatePack({schema:1,snapshotVersion:479,styles:[],abilities:[],media:{},signatures:[{id:"a",rules:[{match:"all_of",signal_ids:["animation:1","sound:2"],confidence:"medium"}]},{id:"b",rules:[{match:"any_of",signal_ids:["sound:2"],confidence:"low"}]}]});assert.equal(M.matchObservation(p,{signals:["animation:1","sound:2"]}).length,1);const m=M.matchObservation(p,{actor:1,signals:["animation:1","sound:2"]});assert.equal(m.length,2);assert.ok(m.every(x=>!x.confirmed));assert.equal(M.matchObservation(p,{actor:1,signalId:"animation:1"}).length,0);});

import "./replay-sfx.js";
const S=globalThis.BLRReplaySfx;
test("recorded sound starts and stops replace all inferred audio",()=>{
 const frames=[{t:0,players:[]},{t:1,players:[],soundEvents:[{t:.99,kind:"start",key:1,id:"79263878516374",speed:1.2,volume:.6,offset:.1,pos:[1,2,3]}]},{t:1.5,players:[],soundEvents:[{t:1.5,kind:"stop",key:1}]},{t:2,players:[]}];
 const r=S.reconstruct(frames,[{t:1,kind:"goal"}],[{t:1,source:"counter",type:"steal",id:1}],{soundSchema:1});
 assert.equal(r.recorded,true);assert.equal(r.rows.length,1);assert.equal(r.rows[0].soundId,"79263878516374");assert.equal(r.rows[0].end,1.5);assert.equal(r.rows[0].speed,1.2);assert.equal(r.rows[0].offset,.1);assert.deepEqual(r.rows[0].pos,[1,2,3]);assert.equal(r.footsteps.length,0);
 assert.deepEqual(S.soundIds(r.rows[0],new Map([["79263878516374",{}]]),{}),["79263878516374"]);
 assert.deepEqual(S.soundIds(r.rows[0],new Map(),{shot:["other"]}),[]);
});
test("sound-aware replay with zero sounds is silent, not legacy fallback",()=>{
 const r=S.reconstruct([{t:0,players:[]}],[{t:1,kind:"goal"}],[],{soundSchema:1});assert.equal(r.recorded,true);assert.deepEqual(r.rows,[]);
 assert.equal(S.reconstruct([], [{t:1,kind:"goal"}],[]).rows.length,1);
});
test("reject unsafe or malformed recorded sound metadata",()=>{
 const rows=S.recordedTimeline([{t:1,soundEvents:[{t:1,kind:"start",key:1,id:"../other"},{t:1,kind:"start",key:2,id:"123",pos:[1,2,Infinity],speed:99},{t:1,kind:"start",key:2,id:"456"}]},{t:2}]);assert.equal(rows.length,1);assert.equal(rows[0].pos,null);assert.equal(rows[0].speed,8);
});

test("legacy basic SFX excludes style and awakening audio, preserves ordinary kicks and slides",()=>{
 const player=(x,sliding=false)=>({id:1,cf:[x,11.17,0],sliding});
 const frames=[{t:0,players:[player(0)],ball:{state:"held",owner:1,cf:[1,9,0]}},{t:.1,players:[player(1)],ball:{state:"free",cf:[3,9,0]}},{t:.2,players:[player(2,true)],ball:{state:"free",cf:[8,9,0]}},{t:.28,players:[player(3,true)],ball:{state:"free",cf:[14,9,0]}}];
 assert.deepEqual(S.reconstruct(frames,[],[]).rows.map(e=>e.type),["kick","tackle"]);
 const ability={t:.4,players:[player(4)],events:[{t:.4,type:"ability_slot",playerId:1,source:"replicated",cooldownChanged:true,rawCooldown:40,name:"Mach Cut In"}]};
 const result=S.reconstruct([...frames,ability],[],[],{styleAt:()=>"Chigiri"});
 assert.deepEqual(result.rows.map(e=>e.type),["tackle"]);
 assert.deepEqual(S.soundIds({type:"ability",soundName:"MACH CUT IN"},new Map([["123",{id:"123",name:"MACH CUT IN"}]]),{}),[]);
});
test("legacy goal reset suppresses slide and movement until clock changes",()=>{
 const player=(x,sliding=false)=>({id:1,cf:[x,11.17,0],sliding});
 const frames=[{t:0,players:[player(0)],scoreboard:{timer:"2:10"}},{t:.1,players:[player(1)],scoreboard:{timer:"2:10"}},{t:.2,players:[player(3,true)],scoreboard:{timer:"2:10"}},{t:.3,players:[player(4)],scoreboard:{timer:"2:10"}},{t:1,players:[player(5)],scoreboard:{timer:"2:09"}},{t:1.1,players:[player(6,true)],scoreboard:{timer:"2:09"}}];
 const result=S.reconstruct(frames,[{t:.1,kind:"goal"}],[]);
 assert.deepEqual(result.rows.map(e=>[e.type,e.t]),[["goal",.1],["tackle",1.1]]);
});
