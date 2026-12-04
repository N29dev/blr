import test from 'node:test';
import assert from 'node:assert/strict';
import {YNN,yukimiyaSelect,nikoSelect,nessSelect,ynnGate,ynnTimer} from './styles/yukimiya-niko-ness.mjs';
test("Yukimiya retains Gyro Shot",()=>assert.ok((()=>yukimiyaSelect({awk:true}).B==="Gyro Shot"&&yukimiyaSelect().C==="LaBoba")()));
test("Niko air and awakening priority",()=>assert.ok((()=>nikoSelect({air:true,watch:true}).V==="Trap Tower"&&nikoSelect({awk:true,air:true}).V==="Cutting Edge")()));
test("Watchtower conditions",()=>assert.ok((()=>!!ynnGate("Watchtower",{adapted:false})&&!!ynnGate("Watchtower",{adapted:true,flow:true})&&!ynnGate("Watchtower",{adapted:true}))()));
test("Watchtower timer boundaries",()=>assert.ok((()=>!ynnTimer(0,.9,YNN.watch).ready&&ynnTimer(0,1,YNN.watch).ready&&ynnTimer(0,8,YNN.watch).expired)()));
test("Ness follow-up display priority",()=>assert.ok((()=>nessSelect({flex:true,onBall:false,awk:true}).V==="Flexible Spell"&&nessSelect({awk:true,onBall:true}).C==="Illusion Cross")()));
test("Flexible Spell actual possession and distance",()=>assert.ok((()=>!!ynnGate("Flexible Spell",{onBall:false,receiverDistance:50})&&!ynnGate("Flexible Spell",{onBall:true,receiverDistance:149.9})&&!!ynnGate("Flexible Spell",{onBall:true,receiverDistance:150}))()));
test("Magician Mirage expiry and Spell Change cooldown",()=>assert.ok((()=>ynnTimer(0,2,YNN.flex).ready&&ynnTimer(0,5.9,YNN.flex).expired&&YNN.spell.cooldown===3)()));
test("Movement and Gyro parameters",()=>assert.ok((()=>YNN.laboba.back===25&&YNN.mirage.distance===60&&YNN.gyro.power===150)()));

test("Yukimiya awakening activation boundaries",()=>{assert.ok(!!ynnGate("Street Dribbling",{onBall:false}));assert.ok(!!ynnGate("Street Dribbling",{onBall:true,air:true}));assert.ok(!ynnGate("Street Dribbling",{onBall:true}));assert.ok(!!ynnGate("Goal In Time",{onBall:true,goalDistance:149.99}));assert.ok(!ynnGate("Goal In Time",{onBall:true,goalDistance:150}));assert.ok(!!ynnGate("Goal In Time",{onBall:false,goalDistance:200}));});
