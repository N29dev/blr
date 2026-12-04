import test from 'node:test';
import assert from 'node:assert/strict';
import {KSK_TIMING,kingSelect,shidouSelect,kunigamiSelect,kskGate,followState,kingChopMovement,KUNIGAMI} from './styles/king-shidou-kunigami.mjs';
test("King mastery overrides",()=>assert.ok((()=>kingSelect({mastery:2,onBall:false,near:true}).C==="Stealth Kill Shot"&&kingSelect({mastery:2}).V==="Chop Feint")()));
test("King awakening preserves V and returns B",()=>assert.ok((()=>kingSelect({mastery:4,awk:true,doubleUsed:true,onBall:true}).B==="Tyrant Twisted Path"&&kingSelect({mastery:4,awk:true}).V==="Chop Feint")()));
test("King chemistry priority",()=>assert.ok((()=>kingSelect({awk:true,mastery:4,onBall:true,chem:true}).C==="Rebellion")()));
test("Shidou airborne and regular awakening",()=>assert.ok((()=>shidouSelect({mastery:2,air:true}).C==="Dragon Drive"&&shidouSelect({mastery:2,awk:true,onBall:false}).V==="Demon Drive")()));
test("Shidou mastery IV independent toggle",()=>assert.ok((()=>shidouSelect({mastery:4,disabled:[2],awk:true,header:true}).V==="Dragon Header"&&shidouSelect({mastery:4,awk:true,disabled:[4]}).C==="Unstoppable Demon")()));
test("Kunigami one-use transition",()=>assert.ok((()=>kunigamiSelect({awk:true,darkUsed:true}).V==="Body Block"&&kunigamiSelect({awk:true,onBall:true}).C==="Joker Shot")()));
test("Follow-up boundaries",()=>assert.ok((()=>followState(0,1.6,KSK_TIMING.heel).ready&&followState(0,3.8,KSK_TIMING.heel).expired&&followState(0,4.7,KSK_TIMING.header).expired)()));
test("Activation is separate from selection",()=>assert.ok((()=>!!kskGate("Dragonic Volley",{onBall:true})&&!!kskGate("Joker Shot",{loose:true,ballY:13,ballDistance:20})&&!kskGate("Joker Shot",{loose:true,ballY:14,ballDistance:30}))()));

test("King Chop Dribble includes helper and inter-dash waits",()=>{for(const [awk,distance] of [[false,32],[true,48]]){const m=kingChopMovement(awk);assert.equal(m.total,1.15);for(let i=0;i<3;i++){const stages=m.stages.slice(i*24,(i+1)*24);assert.ok(Math.abs(stages[0].at-i*.4)<1e-9);assert.ok(Math.abs(stages.reduce((n,s)=>n+Math.hypot(s.x,s.z),0)-distance)<1e-8);}}assert.ok(followState(0,2,KSK_TIMING.predator).active);assert.ok(followState(0,2.15,KSK_TIMING.predator).expired);});

test("Kunigami proximity gates",()=>{assert.ok(!kskGate("Body Block",{blockTargetDistance:35}));assert.ok(!!kskGate("Body Block",{blockTargetDistance:35.01}));assert.ok(!kskGate("Dark Horse",{enemyHolder:true,holderDistance:60}));assert.ok(!!kskGate("Dark Horse",{enemyHolder:false,holderDistance:20}));assert.ok(!!kskGate("Dark Horse",{enemyHolder:true,holderDistance:60.01}));assert.ok(!kskGate("Fallen Hero",{onBall:true,enemyDistance:11.99}));assert.ok(!!kskGate("Fallen Hero",{onBall:true,enemyDistance:12}));assert.ok(!kskGate("Fallen Hero",{onBall:true,enemyDistance:40,trainingDummyDistance:29.99}));assert.ok(!!kskGate("Fallen Hero",{onBall:true,enemyDistance:11,freefall:true}));assert.equal(KUNIGAMI.fallen.power,220);});
