import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import './ball-visual.js';
const source=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const basis=vm.runInNewContext('('+source.match(/function basis\(cf\).*?;\}/)[0]+')');
const {displayBasis,hasAnimation}=globalThis.BLRBallVisual;
function frame(i,id,visual){
 const cf=[i/4,1,0,0,0,0];
 return {t:i/60,players:[{id,cf}],ball:{state:'held',owner:id,cf,...visual}};
}
const a=[frame(0,1),frame(1,1),frame(2,2),frame(3,2)];
assert.notDeepEqual(displayBasis(a,1,a[1].t,basis).up,[0,1,0]);
assert.deepEqual(displayBasis(a,2,a[2].t,basis).up,[0,1,0]);
const b=[frame(0,1,{visualCF:[0,1,0,0,3.13,0]}),frame(1,1,{visualCF:[.25,1,0,0,-3.13,0]})];
assert(hasAnimation(b,0));assert(displayBasis(b,0,1/120,basis).forward[2]>.999);
assert(!hasAnimation([frame(0,2,{visualSource:'physical'})],0));
assert(hasAnimation([frame(0,2,{visualSource:'animated'})],0));
const rig=vm.runInNewContext(fs.readFileSync(new URL('./avatars.js',import.meta.url),'utf8')+';ReplayAvatars');
function faces(pixelsPerStud){
 let n=0;rig.drawRig({actor:{cf:[0,0,0,0,0,0]},team:'#ffffff',pixelsPerStud,view:p=>p,poly:()=>n++});return n;
}
assert.equal(faces(1),faces(18));assert(faces(1)>36);
console.log('Motion, possession boundaries, wrapping and head geometry passed');
