import test from 'node:test';
import assert from 'node:assert/strict';
import {gagamaruSelect,reoSelect,reoAttack,outsideEnemyZone,localGate,FAST_REACTIONS} from './styles/gagamaru-reo.mjs';
test('Gagamaru role and awakening selection',()=>{
 assert.deepEqual(gagamaruSelect(),{C:'Scorpion Kick',V:'Diving Header',B:null});
 assert.deepEqual(gagamaruSelect({goalie:true,diving:true,penalty:true,awk:true}),{C:'Instincts Reaction',V:'Fast Reactions',B:'Super Reflexes'});
 assert.equal(gagamaruSelect({goalie:true,penalty:false}).V,'Diving Header');
 assert.deepEqual(FAST_REACTIONS,{cooldown:45,speedBoost:12,duration:7});
});
test('Reo mastery and field branch selection',()=>{
 assert.equal(reoSelect({attack:true,air:true,mastery:2}).B,'Oppressive Pass');
 assert.equal(reoSelect({attack:false,air:true,mastery:2}).B,'Chameleon Defense');
 assert.equal(reoSelect({attack:true,mastery:2,disabled:[1]}).B,'Chameleon Defense');
 assert.equal(reoSelect({attack:false,mastery:2}).B,'Physical Pressure');
 assert.equal(reoSelect({attack:true,awk:true,onBall:true,mastery:3}).B,'Neo Gyro Shot');
 assert.equal(reoSelect({mastery:3,onBall:true,lob:true}).V,'Lob Pass');
 assert.equal(reoAttack(180),false);assert.equal(reoAttack(180.01),true);
});
test('Selection is distinct from activation; radial zone example',()=>{
 const zone={enemyX:545,enemyZ:204,goalDistance:545};
 assert.equal(outsideEnemyZone({...zone,x:290,z:204}),false);
 assert.equal(outsideEnemyZone({...zone,x:290,z:20}),true);
 assert.match(localGate('Chameleon Defense',{air:false}),/airborne/);
 assert.equal(localGate('Chameleon Defense',{air:true,onBall:false,outsideEnemy:true}),'');
});
