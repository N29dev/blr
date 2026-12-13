import test from 'node:test';
import assert from 'node:assert/strict';
import {YNN,yukimiyaSelect,nikoSelect,nessSelect,ynnGate,ynnTimer} from './styles/yukimiya-niko-ness.mjs';
test("Yukimiya v484 slot priorities",()=>{assert.deepEqual(yukimiyaSelect(),{C:"LaBoba",V:"Street Sweep",B:"Gyro Shot"});assert.deepEqual(yukimiyaSelect({drag:true,lethal:true,sword:true}),{C:"Drag Scissors",V:"Lethal Touch",B:"Sword Screw"});assert.deepEqual(yukimiyaSelect({awk:true,onBall:true}),{C:"Drag Scissors",V:"Street Dribbling",B:"Goal In Time"});assert.equal(yukimiyaSelect({awk:true,onBall:true,peaceful:true,goalUsed:true}).C,"Peaceful Shot");assert.equal(yukimiyaSelect({awk:true,onBall:true,goalUsed:true}).B,"Gyro Shot");assert.equal(yukimiyaSelect({awk:true,onBall:false,sword:true}).B,"Sword Screw");});
test("Niko air and awakening priority",()=>assert.ok((()=>nikoSelect({air:true,watch:true}).V==="Trap Tower"&&nikoSelect({awk:true,air:true}).V==="Cutting Edge")()));
test("Watchtower conditions",()=>assert.ok((()=>!!ynnGate("Watchtower",{adapted:false})&&!!ynnGate("Watchtower",{adapted:true,flow:true})&&!ynnGate("Watchtower",{adapted:true}))()));
test("Watchtower timer boundaries",()=>assert.ok((()=>!ynnTimer(0,.9,YNN.watch).ready&&ynnTimer(0,1,YNN.watch).ready&&ynnTimer(0,8,YNN.watch).expired)()));
test("Ness follow-up display priority",()=>assert.ok((()=>nessSelect({flex:true,onBall:false,awk:true}).V==="Flexible Spell"&&nessSelect({awk:true,onBall:true}).C==="Illusion Cross")()));
test("Flexible Spell actual possession and distance",()=>assert.ok((()=>!!ynnGate("Flexible Spell",{onBall:false,receiverDistance:50})&&!ynnGate("Flexible Spell",{onBall:true,receiverDistance:149.9})&&!!ynnGate("Flexible Spell",{onBall:true,receiverDistance:150}))()));
test("Magician Mirage expiry and Spell Change cooldown",()=>assert.ok((()=>ynnTimer(0,2,YNN.flex).ready&&ynnTimer(0,5.9,YNN.flex).expired&&YNN.spell.cooldown===3)()));
test("Movement and Gyro parameters",()=>assert.ok((()=>YNN.laboba.back===25&&YNN.mirage.distance===60&&YNN.gyro.power===148)()));

test("Yukimiya awakening activation boundaries",()=>{assert.ok(!!ynnGate("Street Dribbling",{onBall:false}));assert.ok(!!ynnGate("Street Dribbling",{onBall:true,air:true}));assert.ok(!ynnGate("Street Dribbling",{onBall:true}));assert.ok(!!ynnGate("Goal In Time",{onBall:true,goalDistance:149.99}));assert.ok(!ynnGate("Goal In Time",{onBall:true,goalDistance:150}));assert.ok(!!ynnGate("Goal In Time",{onBall:false,goalDistance:200}));});

test("New follow-up gates",()=>{assert.ok(ynnGate("Lethal Touch",{onBall:true,stamina:10}));assert.equal(ynnGate("Lethal Touch",{onBall:true,stamina:11}),"");assert.ok(ynnGate("Sword Screw",{sword:true,ballVerticalVelocity:1}));assert.equal(ynnGate("Sword Screw",{sword:true,ballVerticalVelocity:0}),"");assert.equal(YNN.goalInTime.cooldown,40);assert.equal(YNN.peacefulShot.power,215);});
