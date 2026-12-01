import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AIKU,aikuSelect,aikuCheck,aikuCooldown,aikuStats,aikuShot,motionPosition,dashStop,guided} from './styles/aiku.mjs';
import {DERIVED_KITS} from '../wiki/derived-kits.mjs';
test('every Aiku catalog entry has a canonical model',()=>{
 assert.equal(Object.keys(AIKU).length,12);
 assert.ok(DERIVED_KITS.aiku.entries.every(e=>AIKU[e.name]));
});
test('mastery, disable flags, airborne, lateral and awakening selection',()=>{
 assert.deepEqual(aikuSelect(),{C:'Forced Defense',V:'Total Clearance',B:'Snake Vision'});
 assert.equal(aikuSelect({air:true}).V,'Snake Interception');
 assert.equal(aikuSelect({air:true,mastery:1}).C,'Serpent Interception');
 assert.equal(aikuSelect({air:true,mastery:1,disabled:[1]}).C,'Forced Defense');
 assert.equal(aikuSelect({mastery:2,side:-.9}).V,'Snake Deflect');
 assert.equal(aikuSelect({awk:true,air:true,looseAir:true}).C,'Serpent Wall');
 assert.equal(aikuSelect({awk:true,enemy:true,mastery:4}).V,'Venom Clearance');
 assert.equal(aikuSelect({awk:true,enemy:true,mastery:4}).B,'Crushing Bloom');
 assert.equal(aikuSelect({awk:true,chem:true,mastery:4}).B,'Selfish Captain');
});
test('activation checks and cooldown branches',()=>{
 assert.notEqual(aikuCheck('Forced Defense',{enemyHolder:true,ballDistance:16}),'');
 assert.equal(aikuCheck('Forced Defense',{enemyHolder:true,ballDistance:15.9}),'');
 assert.notEqual(aikuCheck('Serpentine Radar',{adapted:true,flow:true}),'');
 assert.equal(aikuCooldown('Forced Defense',{awakened:true}),1);
 assert.equal(aikuCooldown('Forced Defense',{awakened:true,charged:true}),60);
});
test('motion and target detection are shared numerical models',()=>{
 const d=AIKU['Total Clearance'];
 assert.ok(Math.abs(motionPosition('Total Clearance',d.moveTime)[0]-d.distance)<1e-7);
 assert.ok(dashStop(45,0,0)<d.moveTime);
 assert.equal(dashStop(60,0,0),d.moveTime);
 assert.ok(motionPosition('Snake Deflect',.2,{side:-1})[1]<0);
 assert.ok(motionPosition('Snake Deflect',.8,{hit:true,response:.3})[1]>motionPosition('Snake Deflect',.8,{hit:false})[1]);
 assert.ok(aikuStats('Total Clearance').some(x=>x.label==='Dash target distance'&&x.value===d.distance));
});
test('shot normalization and guided termination',()=>{
 const r=aikuShot('Venom Clearance');
 assert.ok(r.points.every(p=>[p.x,p.y,p.z].every(Number.isFinite)));
 assert.ok(Math.abs(r.points[0].speed-AIKU['Venom Clearance'].p)<1e-7);
 assert.match(guided(70,0,20).stopReason,/Within 2 studs/);
 assert.equal(guided(230,0,20).points.at(-1).speed,0);
});
test('all three page adapters use the shared engine and common preview API',()=>{
 const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
 const preview=read('../wiki/aiku-preview.mjs'),wiki=read('../wiki/technical-abilities.mjs'),embed=read('../embed/app.mjs'),sim=read('../simulator/index.html');
 assert.match(preview,/engine\/styles\/aiku\.mjs/);
 assert.doesNotMatch(preview,/function (motionPosition|guided)\(/);
 assert.ok(wiki.includes('aikuEmbedOptions([a])')&&wiki.includes('aikuStats(a.name)'));
 assert.ok(embed.includes('options=abilityEmbedOptions(')&&!embed.includes('aikuEmbedOptions'));
 for(const call of ['aikuSelect(c)','aikuMotion(a.name,t','aikuShot(a.name','aikuGuided('])assert.ok(sim.includes(call));
});
