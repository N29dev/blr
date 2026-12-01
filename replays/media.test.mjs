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
