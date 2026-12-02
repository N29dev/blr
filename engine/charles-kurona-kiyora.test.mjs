import test from 'node:test';
import assert from 'node:assert/strict';
import {ckkSelect,ckkGate,ckkMovement,CKK} from './styles/charles-kurona-kiyora.mjs';
test('Kurona awakened C replaces OneTwo, V remains conditional',()=>{assert.deepEqual(ckkSelect('kurona',{awk:true,onBall:true}),{C:'Planet Hotline',V:'Bait Dribble',B:null});});
test('Charles possession and awakening selection',()=>{assert.equal(ckkSelect('charles',{awk:true,onBall:true}).B,'Dartboard Lens');assert.equal(ckkSelect('charles',{follow:true}).V,'Contrarian Pass');});
test('Kiyora retains base slots on awakening',()=>assert.deepEqual(ckkSelect('kiyora',{awk:true}),{C:'Backspin Accelerating Shot',V:'Twister Pass',B:'Borderline'}));
test('Ground and pass gates',()=>{assert.ok(ckkGate('Sky Arc Pass',{onBall:true,air:true,teammate:true}));assert.equal(ckkGate('Twister Pass',{onBall:true,teammate:true,receiverDistance:149}),'');assert.ok(ckkGate('Twister Pass',{onBall:true,teammate:true,receiverDistance:150}));});
test('Lens scales timing, not distances',()=>{const m={total:1.5,stages:[{at:.75,d:.3,x:35}]};const n=ckkMovement(m,true);assert.equal(n.total,1);assert.equal(n.stages[0].at,.5);assert.equal(n.stages[0].x,35);assert.equal(CKK.lens.cd,60);});
