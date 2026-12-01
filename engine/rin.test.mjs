import test from 'node:test';
import assert from 'node:assert/strict';
import {RIN_CATALOG,RIN_CURVES,RIN_MOVEMENTS,RIN_PASSES,RIN_SHOTS,RIN_BUFF,rinSelect,rinCheck} from './styles/rin.mjs';
test('regular and mastery slots',()=>{
 assert.equal(rinSelect().C,'Curve Shot');
 assert.equal(rinSelect({fake:true}).C,'Fake Shot');
 assert.equal(rinSelect({mastery:1,onBall:true}).C,'Annihilate');
 assert.equal(rinSelect({mastery:1}).C,'Center Of Gravity');
 assert.equal(rinSelect({mastery:2}).V,'Occlusion Break');
 assert.equal(rinSelect({mastery:3}).B,'Destroyer Mode');
 assert.equal(rinSelect({mastery:3,disabled:[2]}).V,'Opposite Direction');
});
test('awakening states and fallbacks',()=>{
 assert.equal(rinSelect({awk:true,mastery:4}).B,'Ego Stoppage');
 assert.equal(rinSelect({awk:true,mastery:4,disabled:[4]}).B,'Center Of Gravity');
 assert.equal(rinSelect({awk:true,centerUses:2}).B,'Dribble Zone');
 assert.equal(rinSelect({awk:true,twoStepsUsed:true}).V,'Opposite Direction');
 assert.equal(rinSelect({awk:true,masteryEnabled:false}).B,'Dribble Zone');
});
test('source parameters',()=>{
 assert.equal(RIN_CATALOG.entries.length,16);
 assert.equal(RIN_CURVES[41882].tilt,.2);
 assert.deepEqual(RIN_CURVES[42537].powers,[150,170]);
 assert.equal(RIN_MOVEMENTS[42002].stages[0].at,.5);
 assert.deepEqual(RIN_MOVEMENTS[42807].stages.map(s=>s.x),[-55,75,-45]);
 assert.equal(RIN_MOVEMENTS[43012].stages[2].optional,true);
 assert.equal(RIN_PASSES[41674].duration,2);
 assert.equal(RIN_PASSES[41674].initialMinimum,80);
 assert.equal(RIN_SHOTS[42192][0].bodyRight,true);
 assert.equal(RIN_BUFF.speedBoost,6);
});
test('context gates',()=>{
 assert.ok(rinCheck('Curve Shot',{onBall:false}));
 assert.equal(rinCheck('Occlusion Break',{grounded:false,onBall:true}),'');
 assert.ok(rinCheck('Ego Stoppage',{enemyHolder:true,enemyDistance:43}));
 assert.ok(rinCheck('Center Of Gravity',{centerEligible:false}));
 assert.ok(rinCheck('Two Steps Behind',{twoEnemyEligible:false}));
});