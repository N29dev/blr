import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const fzstd=require('./vendor/fzstd.js');
const ctx=vm.createContext({fzstd,TextDecoder,TextEncoder,Blob,Response,CompressionStream,DecompressionStream,console});
vm.runInContext(fs.readFileSync(new URL('./binary.js',import.meta.url),'utf8')+'\nglobalThis.BLRTest=BLR1;',ctx);
const bytes=Buffer.from('4e3239424c52310a424c4b31000000003000000039000000243c5b5528b52ffd20308101000207270a02072108076669787475726507290107280a010801310a02072103020808757365726e616d65080454657374424c4b31010000005c0000005800000049f48f1128b52ffd205c7d0200a204101880552d06abd08b3562314173059172c187e56237422972071b8ca3eeee1669cd4cb9a244759eb2d1b81d38f56c1c4f7a6aaf382ce7610ce4489a05581442b8040056059e73d072f1028004424c4b3102000000230000002c000000a45cf91828b52ffd20231901000107270a0407210807666978747572650729020700030408086475726174696f6e0522454e443103000000000000000000000000000000','hex');
test('BLR1 reads Python fixture and recovers interrupted final blocks',async()=>{
 const full=await ctx.BLRTest.read(new Blob([bytes]));
 assert.equal(full.finalized,true);assert.equal(full.frames,2);
 assert.equal(full.files.find(x=>x.name==='chunk_000001.json').data.frames[1][1][0][4][1],3);
 const cut=await ctx.BLRTest.read(new Blob([bytes.subarray(0,-35)]));
 assert.equal(cut.finalized,false);assert.equal(cut.frames,2);assert.equal(cut.files.find(x=>x.name==='metadata.json').data.recovered,true);
 const bad=Buffer.from(bytes);bad[115]^=1;await assert.rejects(ctx.BLRTest.read(new Blob([bad])),/No recoverable replay frames/);
});

vm.runInContext(fs.readFileSync(new URL('./binary-export.js',import.meta.url),'utf8'),ctx);
vm.runInContext(fs.readFileSync(new URL('./import.js',import.meta.url),'utf8')+'\nglobalThis.parseTest=parseReplayFiles;',ctx);
test('website binary export round-trips legacy frames and bundles multiple matches',async()=>{
 const frames=[{"t":0,"players":[{"id":1,"team":"Home","cf":[1,2,3,0,0,0],"hasBall":false,"kind":"player"}],"ball":{"state":"free","cf":[2,0,1]},"events":[{"name":"é","value":0.123456789}]},{"t":0.017,"players":[{"id":1,"team":"Home","cf":[1.001,2,3,0,0,0],"hasBall":true,"kind":"player"}],"ball":{"state":"held","owner":1}},{"t":0.034,"players":[],"ball":{"state":"free"},"flag":false}];
 const r={name:'Example',meta:{id:'test-a',complete:true},players:{'1':{id:1,username:'Tester'}},frames};
 const single=await ctx.ReplayBinaryExport.create([r]);
 const one=new Blob([single.blob]);Object.defineProperty(one,'name',{value:'one.blr'});
 const decoded=await ctx.BLRTest.read(one);assert.equal(decoded.finalized,true);assert.deepEqual(JSON.parse(JSON.stringify(decoded.files.find(x=>x.name==='chunk_000001.json').data)),frames);
 const bundle=await ctx.ReplayBinaryExport.create([r,{...r,name:'Other',meta:{id:'test-b'}}]);
 const f=new Blob([bundle.blob]);Object.defineProperty(f,'name',{value:'all.blr'});
 const matches=await ctx.parseTest([f,one]);assert.equal(matches.length,3);assert.equal(matches.reduce((n,m)=>n+m.chunks.length,0),9);for(const m of matches)assert.deepEqual(JSON.parse(JSON.stringify(m.chunks)),frames);
});
