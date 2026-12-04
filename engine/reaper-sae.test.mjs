import test from 'node:test';
import assert from 'node:assert/strict';
import {REAPER,reaperSelect,reaperGate,reaperTurnTarget,scytheTarget} from './styles/reaper-sae.mjs';
test('Reaper slots and awakening priority',()=>{assert.equal(reaperSelect({onBall:true}).V,'Reaper Turn');assert.equal(reaperSelect().V,'Scythe Slam');assert.equal(reaperSelect({death:true}).C,"Death's Call");assert.equal(reaperSelect({awk:true,death:true}).C,'Reaper Step');});
test('Pass and shot gates',()=>{assert.equal(reaperGate('Scythe Pass',{onBall:true,teammateDistance:380}),'');assert.ok(reaperGate('Scythe Pass',{onBall:true,teammateDistance:380.1}));assert.equal(reaperGate("Death's Call",{teammateHolder:true}),'');assert.ok(reaperGate("Death's Call",{}));assert.ok(reaperGate('Execution Shot',{onBall:true,enemyHalf:false}));assert.equal(reaperGate('Execution Shot',{onBall:true,enemyHalf:true}),'');});
test('Target geometry',()=>{assert.equal(reaperTurnTarget(0,34.99,0),true);assert.equal(reaperTurnTarget(0,35,0),false);assert.equal(reaperTurnTarget(10,0,0),false);assert.equal(scytheTarget(0,17,0),true);assert.equal(scytheTarget(12,12,0),true);assert.equal(scytheTarget(0,17.01,0),false);});
test('Configured shot and buff values',()=>{assert.equal(REAPER.execution.power,220);assert.equal(REAPER.death.power,170);assert.equal(REAPER.grave.duration,7);assert.equal(REAPER.slam.distance,40);});
