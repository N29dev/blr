import test from 'node:test';
import assert from 'node:assert/strict';
import {SAE_CATALOG,SAE_MOVEMENTS,SAE_CURVES,SAE_SHOTS,SAE_PASSES,saeSelect} from './styles/sae.mjs';
import {KAISER_CATALOG,KAISER_CURVES,KAISER_SHOTS,KAISER_PASSES,KAISER_CONTROL,kaiserSelect} from './styles/kaiser.mjs';
import {kaiserImpactFlight,shotVelocity} from '../wiki/physics-model.mjs';
test('Sae selection and directional priority',()=>{
 assert.equal(saeSelect({onBall:true}).C,'Divine Pass');
 assert.equal(saeSelect({awk:true,divineEligible:true}).C,'Divine Destruction');
 assert.equal(saeSelect({awk:true}).C,'Shoulder Push');
 assert.equal(saeSelect({localX:1,localZ:.6}).VBranch,'front');
 assert.equal(saeSelect({localX:-1}).VBranch,'side');
 assert.equal(saeSelect().V,'Celestial Destruction');
 assert.equal(saeSelect({heel:true}).V,'Heel Flick');
});
test('Sae shared numeric models',()=>{
 assert.equal(SAE_CATALOG.entries.length,15);
 assert.equal(SAE_CURVES[45783].p,102.2);
 assert.equal(SAE_MOVEMENTS[43450].stages[0].z,30);
 assert.equal(SAE_MOVEMENTS[44015].stages[0].z,20);
 assert.equal(SAE_PASSES[45664].duration,1.25);
 assert.equal(SAE_SHOTS[43737][0].p,64);
});
test('Kaiser conditional slot selection',()=>{
 assert.equal(KAISER_CATALOG.entries.length,12);
 assert.equal(kaiserSelect({onBall:true,dribbleShot:true}).V,'IMPACT.');
 assert.equal(kaiserSelect({dribbleTake:true}).V,'Subjugation');
 assert.equal(kaiserSelect({awk:true}).B,'Royal Route');
 assert.equal(kaiserSelect({awk:true,onBall:true}).B,"Emperor's Dribble");
});
test('Kaiser shared shot controllers and unresolved server values',()=>{
 assert.equal(KAISER_CURVES[20061].p,150);
 assert.equal(KAISER_CONTROL.kaiserImpact.decay,190);
 assert.equal(KAISER_CONTROL.beinschuss.maxDisplacement,120);
 assert.equal(KAISER_PASSES[18630].forcedPass,true);
 assert.equal(KAISER_SHOTS[18948][0].p,null);
 const f=kaiserImpactFlight({elevation:45,postLanding:0});
 const b=kaiserImpactFlight({model:'beinschuss',elevation:0,postLanding:0});
 assert.ok(f.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)));
 assert.ok(f.controlEnd<=.50001);
 assert.ok(b.controlEnd<=3);
 assert.ok(Math.abs(shotVelocity(290,.13,60,'fixed').vx-145)<1e-8);
});
