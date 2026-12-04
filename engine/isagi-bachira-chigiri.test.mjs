import test from 'node:test';
import assert from 'node:assert/strict';
import {ISAGI_CATALOG,ISAGI_MOVEMENTS,ISAGI_SHOTS,ISAGI_BUFFS,isagiSelect} from './styles/isagi.mjs';
import {BACHIRA_CATALOG,BACHIRA_MOVEMENTS,BACHIRA_SHOTS,BACHIRA_PASSES,bachiraSelect,bachiraGate,bachiraRouletteCleanup,BACHIRA_TIMING} from './styles/bachira.mjs';
import {CHIGIRI_CATALOG,CHIGIRI_MOVEMENTS,CHIGIRI_BUFFS,chigiriSelect,parkourState,chigiriGate,chigiriCharge} from './styles/chigiri.mjs';
test('all ordinary mastery and awakening slot branches resolve',()=>{
 for(const [catalog,select] of [[ISAGI_CATALOG,isagiSelect],[BACHIRA_CATALOG,bachiraSelect],[CHIGIRI_CATALOG,chigiriSelect]])for(let mastery=0;mastery<=4;mastery++)for(let mask=0;mask<16;mask++)for(const awk of [false,true])for(const onBall of [false,true])for(const follow of [false,true]){
  const c={mastery,disabled:[1,2,3,4].filter(n=>mask&(1<<(n-1))),awk,onBall,vision:follow,stinger:follow,butterfly:follow,scissor:follow,parkour:follow};
  const kit=select(c);
  for(const key of ['C','V','B']){
   if(kit[key]==null)continue;
   assert.ok(catalog.entries.some(e=>e.name===kit[key]&&e.input===key&&e.kit===(awk?'awakening':'base')&&(e.name!=='Direct Shot'||e.variant===kit.CVariant)&&(e.name!=='Roulette'||e.implementations[0].source.from===(onBall?5052:4916))),JSON.stringify({c,key,kit}));
  }
 }
});
test('Isagi parameters and chemistry selectors',()=>{
 assert.equal(ISAGI_SHOTS[16068][0].mode,'additive');
 assert.equal(ISAGI_SHOTS[16791][0].mode,'minimum');
 assert.equal(ISAGI_SHOTS[16791][0].p,170);
 assert.equal(ISAGI_SHOTS[15939][0].p,168.75);
 assert.deepEqual(ISAGI_MOVEMENTS[17735].stages.map(s=>[s.at,s.x,s.z]),[[0,20,20],[.5,-20,20],[1.5,0,60]]);
 assert.equal(ISAGI_BUFFS[17456].speedBoost,7);
 assert.equal(ISAGI_BUFFS[17038].followup,5);
 assert.equal(isagiSelect({awk:true,mastery:4,chem:'IsagiBachiraCR'}).C,'I AM... A STRIKER!');
});
test('Bachira combined components',()=>{
 assert.equal(BACHIRA_SHOTS[3728][0].p,75);
 assert.equal(BACHIRA_MOVEMENTS[3728].stages[0].z,45);
 assert.equal(BACHIRA_SHOTS[4753][0].k,.75);
 assert.equal(BACHIRA_PASSES[4004].duration,4);
 assert.equal(bachiraSelect({mastery:4,awk:true,butterfly:true}).V,'Bee Freestyle');
 assert.equal(bachiraSelect({mastery:0}).B,null);
});
test('Chigiri buffs and movement stages',()=>{
 assert.equal(CHIGIRI_BUFFS[8334].speedBoost,15);
 assert.equal(CHIGIRI_BUFFS[8334].duration,6);
 assert.equal(CHIGIRI_BUFFS[7909].speedBoost,17);
 assert.equal(CHIGIRI_BUFFS[7909].duration,4.5);
 assert.deepEqual(CHIGIRI_MOVEMENTS[7800].stages.map(s=>[s.at,s.x,s.z]),[[.05,-20,0],[.3,20,0],[.6,0,80]]);
 assert.ok(CHIGIRI_MOVEMENTS[8073].stages.every(s=>Number.isFinite(s.z)&&s.z>=0));
 assert.equal(chigiriSelect({mastery:3,awk:true}).C,'Speedster');
});

test('NEL Chigiri follow-up timing and range',()=>{assert.equal(parkourState(0,4.49).ready,false);assert.equal(parkourState(0,4.5).ready,true);assert.equal(parkourState(0,5.9).expired,true);assert.equal(parkourState(null,6).expired,false);assert.ok(chigiriGate('Parkour Shot',{onBall:true,enemyDistance:21}));assert.equal(chigiriGate('Parkour Shot',{onBall:true,enemyDistance:19.99}),'');assert.ok(chigiriGate('Parkour Shot',{onBall:true,air:true,enemyDistance:10}));assert.deepEqual(chigiriCharge(false,'panther'),{used:true,cooldown:1.5});assert.deepEqual(chigiriCharge(true,'panther'),{used:false,cooldown:30});});

test('NEL Bachira target limits and cleanup',()=>{assert.equal(bachiraGate('The Butterfly',{visibleEnemyDistance:14}),'');assert.ok(bachiraGate('The Butterfly',{visibleEnemyDistance:14.01}));assert.equal(bachiraGate('Heel Center',{onBall:true,teammateDistance:149.99}),'');assert.ok(bachiraGate('Heel Center',{onBall:true,teammateDistance:150}));assert.ok(bachiraGate('Heel Center',{onBall:true,air:true,teammateDistance:10}));assert.deepEqual(bachiraRouletteCleanup(true),{followup:true,duration:1,cooldown:50});assert.equal(bachiraRouletteCleanup(false).followup,false);assert.equal(BACHIRA_TIMING.butterfly.recast,1.5);assert.equal(BACHIRA_SHOTS[3928][0].captureAim,true);});
