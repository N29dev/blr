import test from 'node:test';
import assert from 'node:assert/strict';
import {rszSelect,rszGate,RSZ_STATS} from './styles/raichi-sendou-zantetsu.mjs';
import {sourceMovement} from '../wiki/source-motion-review.mjs';
test('Raichi kit and strict receiver range',()=>{
 assert.deepEqual(rszSelect('raichi',{onBall:true}),{C:'Victory Pass',V:'Disruption',B:null});
 assert.equal(rszSelect('raichi',{}).C,'Stoppage');
 assert.equal(rszSelect('raichi',{awk:true}).C,'Matchup Victory');
 assert.equal(rszGate('Victory Pass',{onBall:true,receiverDistance:99.9}),'');
 assert.notEqual(rszGate('Victory Pass',{onBall:true,receiverDistance:100}),'');
 assert.notEqual(rszGate('Matchup Victory',{onBall:true,receiverDistance:190}),'');
 assert.equal(rszGate('Matchup Victory',{onBall:false}),'Possession required');
 assert.equal(RSZ_STATS.Disruption[0][1],55);
});
test('Sendou possession, follow-up and awakening precedence',()=>{
 assert.equal(rszSelect('sendou',{}).V,'Line Clearance');
 assert.equal(rszSelect('sendou',{decoy:true}).V,'Decoy Striker');
 assert.equal(rszSelect('sendou',{awk:true,decoy:true}).V,'Star Clear');
 assert.equal(rszSelect('sendou',{awk:true,onBall:true}).V,'Decoy Striker');
 assert.equal(rszSelect('sendou',{awk:true}).B,'Star Strike');
 assert.equal(rszGate('Ace Shot',{onBall:true,air:true}),'Grounded required');
 assert.equal(sourceMovement(46836).params[0].value,145);
});
test('Zantetsu follow-up selection and conditional train',()=>{
 assert.equal(rszSelect('zantetsu',{onBall:true,motor:true}).C,'Maglev: Motor Car');
 assert.equal(rszSelect('zantetsu',{motor:true}).C,'Explosive Acceleration');
 assert.equal(rszSelect('zantetsu',{curve:true}).V,'Left-Footed Curve');
 assert.equal(rszSelect('zantetsu',{awk:true,onBall:true,air:true}).B,null);
 assert.equal(rszSelect('zantetsu',{awk:true,train:true,charges:2}).B,'Best I Can Do Right Now Shot');
 assert.equal(rszSelect('zantetsu',{awk:true,onBall:true,charges:1}).B,'Local Express Bullet Train');
 assert.equal(sourceMovement(52806).params[0].value,65);
 assert.equal(sourceMovement(53188).params[0].value,60);
 assert.equal(sourceMovement('53188-followup').params[0].value,60);
});
