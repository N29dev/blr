import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { createRecordedAnimationSchedule, openReplayAnimationPack, recordedActorPose } from './recorded-animation.mjs';

const motion = globalThis.ReplayMotion;
const cf = x => [x, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const state = { position: 0, speed: 1, weight: 1, priority: 'Action', loop: false };
const play = (trackId, animationId, data = {}) => ({
  type: 'play', t: 0, trackId, animationId, target: 'actor', actorId: 'session', ...state, ...data
});
const make = (id, x = 0) => ({
  id, duration: 2, priority: 'Movement', frames: [0, 2].map(time => ({ time, poses: [
    { name: 'HumanoidRootPart', weight: 0, cframe: cf(0), children: [
      { name: 'Torso', weight: 1, cframe: cf(x + time * 10) }
    ] }
  ] }))
});

test('recorded snapshots seek by position, speed and priority across updates, pauses and stops', () => {
  const clips = new Map([['100', motion.compileSequence(make('100'))], ['101', motion.compileSequence(make('101', 45))]]);
  const resolve = id => clips.get(id);
  const schedule = createRecordedAnimationSchedule({ version: 1, events: [
    play('forward', '100', { position: 0.2, speed: 2, priority: 'Action4' }),
    play('lower-priority', '101'),
    play('ball', '100', { target: 'ball', position: 0.5, speed: 0 }),
    { type: 'update', t: 0.5, trackId: 'forward', ...state, position: 1.25, speed: -1, priority: 'Action4' },
    { type: 'stop', t: 1, trackId: 'forward', fadeOut: 0 },
    { type: 'stop', t: 1.25, trackId: 'lower-priority', fadeOut: 0 }
  ] });
  const actor = { id: 'canonical', replaySessionId: 'session' }, fallback = () => 'inferred';
  const at = time => recordedActorPose(schedule.sampleAt(time, resolve), actor, fallback);
  assert.equal(at(0.25).Torso[0], 7);
  const atThreeQuarters = at(0.75);
  assert.equal(atThreeQuarters.Torso[0], 10);
  assert.equal(at(1).Torso[0], 55);
  assert.equal(at(1.25), 'inferred');
  assert.deepEqual(at(0.75), atThreeQuarters);
  assert.equal(recordedActorPose(schedule.sampleAt(0.75, resolve), { id: 'canonical' }, fallback), 'inferred');
  assert.equal(schedule.sampleAt(0.75, resolve).tracks.find(track => track.target === 'ball').localTime, 0.5);
  const other = createRecordedAnimationSchedule({ version: 1, events: [] });
  assert.equal(recordedActorPose(other.sampleAt(0.75, resolve), actor, fallback), 'inferred');
});

test('missing assets stay unresolved, and interrupted poses respect the fade and next play', () => {
  const sequence = motion.compileSequence(make('100', 10));
  const schedule = createRecordedAnimationSchedule({ version: 1, events: [
    play('take', '100'), play('unknown', '404', { target: 'camera' }),
    { type: 'stop', t: 0.5, trackId: 'take', fadeOut: 0.5 },
    play('take', '100', { t: 0.75, position: 1.5 })
  ] });
  const pose = (at) => schedule.sampleAt(at, id => id === '100' ? sequence : null);
  assert.ok(pose(0.6).missing.has('404'));
  assert.equal(pose(0.6).tracks[0].phase, 'interrupted');
  assert.equal(pose(0.6).tracks[0].weight, 0.8);
  assert.equal(pose(0.75).tracks.length, 1);
  assert.equal(pose(0.75).tracks[0].localTime, 1.5);
});

test('Replay Studio parses embedded and sidecar events without changing the legacy fingerprint', async () => {
  const context = vm.createContext({ TextEncoder, TextDecoder, Blob });
  vm.runInContext(readFileSync(new URL('./import.js', import.meta.url), 'utf8'), context);
  const frame = { t: 0, players: [{ id: 'session', team: 'Home', cf: [0, 3, 0] }] };
  const file = (name, value) => ({ name, size: JSON.stringify(value).length, text: async () => JSON.stringify(value) });
  const animationTracks = { version: 1, events: [play('one', '100'), { type: 'stop', t: 0.5, trackId: 'one' }] };
  const [old] = await context.parseReplayFiles([file('old.json', { frames: [frame] })]);
  const [unknown] = await context.parseReplayFiles([file('new.json', { frames: [frame], animationTracks: { version: 2 } })]);
  const [embedded] = await context.parseReplayFiles([file('recording.json', { frames: [frame], animationTracks })]);
  const [sidecar] = await context.parseReplayFiles([file('animation-tracks.json', animationTracks), file('frames.json', [frame])]);
  assert.equal(old.fp, unknown.fp);
  assert.notEqual(old.fp, embedded.fp);
  assert.equal(embedded.fp, sidecar.fp);
  assert.equal(embedded.m.animationTracks.events[1].fadeOut, 0);
  const bad = { ...animationTracks, events: [play('a', 'not an ID')] };
  await assert.rejects(context.parseReplayFiles([file('recording.json', { frames: [frame], animationTracks: bad })]), /asset ID/);
});

test('a private pack reads only the requested local asset', async () => {
  const clip = make('100'), raw = Buffer.from(JSON.stringify(clip)), compressed = gzipSync(raw);
  let reads = 0, changed;
  const options = entry => ({ id: entry, source: 'research', bytes: raw.length, packedBytes: compressed.length, duration: clip.duration });
  const catalogue = JSON.stringify({ version: 1, items: [options('100'), options('101')] });
  const files = [{ name: 'catalogue.json', webkitRelativePath: 'pack/catalogue.json', size: catalogue.length, text: async () => catalogue },
    ...['100', '101'].map(id => ({ webkitRelativePath: 'pack/clips/' + id + '.json.gz', size: compressed.length,
      stream() { reads++; return new Blob([compressed]).stream(); } }))];
  const done = new Promise(resolve => { changed = resolve; });
  const pack = await openReplayAnimationPack(files, changed);
  assert.equal(reads, 0);
  assert.equal(pack.count, 2);
  pack.retain(['100']);
  assert.equal(pack.get('101'), null);
  assert.equal(pack.get('100'), null);
  assert.equal(pack.get('100'), null);
  await done;
  assert.equal(reads, 1);
  assert.equal(pack.get('100').clip.id, '100');
});

test('split match retains active animation history, fades and overlapping VFX at original times', async () => {
  const context = vm.createContext({ TextEncoder, TextDecoder, Blob });
  vm.runInContext(readFileSync(new URL('./import.js', import.meta.url), 'utf8'), context);
  const f = (t, home, timer) => ({ t, scoreboard:{home, away:0, timer}, players:[{id:'session', team:'Home', cf:[0,3,0]}] });
  const frames = [f(0,0,'6:00'),f(30,1,'0:00'),f(31,0,'0:30'),f(60,0,'6:00'),f(90,0,'5:30')];
  const events = [
    play('expired','100',{t:20}), {type:'stop',trackId:'expired',t:21,fadeOut:0},
    play('loop','100',{t:58,loop:true,fadeIn:0.2}),
    {type:'update',t:59,trackId:'loop',...state,loop:true,position:0.5},
    play('fade','100',{t:59.2,loop:true}), {type:'stop',t:59.8,trackId:'fade',fadeOut:0.5},
    {type:'stop',t:61,trackId:'loop',fadeOut:0}
  ];
  const cue=(id,time,duration)=>({id,kind:'vfx',effectId:'original',time,duration});
  const extension={version:1,events,cues:[cue('old',20,1),cue('overlap',59,3),cue('new',61,1),cue('future',100,1)]};
  const raw=JSON.stringify({frames,animationTracks:extension});
  const matches=await context.parseReplayFiles([{name:'recording.json',size:raw.length,text:async()=>raw}]);
  assert.equal(matches.length,2);
  const sliced=matches[1].m.animationTracks;
  assert.equal(sliced.events.length,5);
  assert.equal(sliced.events[0].t,58);
  assert.equal(sliced.cues.map(c=>c.id).join(','),'overlap,new');
  const clip=motion.compileSequence(make('100'));
  const full=createRecordedAnimationSchedule(extension),part=createRecordedAnimationSchedule(sliced);
  for(const t of [60,60.1,60.4,61,62]){
    const sample=s=>s.sampleAt(t,()=>clip,{durationOf:()=>2}).tracks.map(x=>[x.target,x.localTime,x.weight,x.phase]);
    assert.deepEqual(sample(part),sample(full));
    assert.equal(part.cuesAt(t,'vfx').map(c=>c.id).join(','),full.cuesAt(t,'vfx').map(c=>c.id).join(','));
  }
});

test('sparse animation events embedded in compact frames survive independent chunk saves', async () => {
  const context=vm.createContext({TextEncoder,TextDecoder,Blob});
  vm.runInContext(readFileSync(new URL('./import.js',import.meta.url),'utf8'),context);
  const actor=['session',1,0,false,[63,0,3,0,0,0,0]];
  const a=play('one','100',{t:0}),z={type:'stop',trackId:'one',t:2,fadeOut:0};
  const f=(name,time,event)=>{const raw=JSON.stringify({format:'blr-compact-v1',frames:[[time,[actor],{animationEvents:[event]}]]});return {name,size:raw.length,text:async()=>raw}};
  const [match]=await context.parseReplayFiles([f('chunk_000002.json',2,z),f('chunk_000001.json',0,a)]);
  assert.equal(match.m.animationTracks.events.length,2);
  assert.equal(match.m.animationTracks.events[0].type,'play');
  assert.equal(match.m.animationTracks.events[1].type,'stop');
  assert.equal(match.chunks[0].animationEvents,undefined);
  const raw=JSON.stringify({version:1,events:[a]});
  await assert.rejects(context.parseReplayFiles([f('chunk_000001.json',0,a),{name:'animation-tracks.json',size:raw.length,text:async()=>raw}]),/either chunk animation events or a visual sidecar/);
});

test('observed VFX lifetimes become world-space cues without inventing unfinished or moving effects',async()=>{
 const context=vm.createContext({TextEncoder,TextDecoder,Blob});
 vm.runInContext(readFileSync(new URL('./import.js',import.meta.url),'utf8'),context);
 const effectId='ReplicatedStorage.Assets.Vfx.Test';
 const start=(id,t)=>({type:'start',id,t,effectId,offset:cf(4)});
 const f=(t,vfxEvents)=>({t,players:[{id:'session',team:'Home',cf:[0,3,0]}],vfxEvents});
 const frames=[f(1,[start('good',1),start('moving',1),start('open',1)]),f(2,[{type:'stop',id:'good',t:2},{type:'discard',id:'moving',t:2}])];
 const raw=JSON.stringify({frames});
 const [m]=await context.parseReplayFiles([{name:'test.json',size:raw.length,text:async()=>raw}]);
 assert.equal(m.m.animationTracks.cues.length,1);
 const cue=m.m.animationTracks.cues[0];
 assert.equal(cue.effectId,effectId);assert.equal(cue.duration,1);assert.equal(cue.offset[0],4);
 assert.equal(cue.anchor,undefined);assert.equal(m.chunks[0].vfxEvents,undefined);
});

test('observed attached VFX preserve exact actor and local offset',async()=>{
 const context=vm.createContext({TextEncoder,TextDecoder,Blob});
 vm.runInContext(readFileSync(new URL('./import.js',import.meta.url),'utf8'),context);
 const anchor={target:'actor',actorId:'session',part:'Torso'};
 const frames=[{t:1,players:[{id:'session',team:'Home',cf:[0,3,0]}],vfxEvents:[{type:'start',id:'attached',t:1,effectId:'ReplicatedStorage.Assets.Vfx.Group.Nested',offset:cf(2),anchor}]},{t:2,players:[],vfxEvents:[{type:'stop',id:'attached',t:2}]}];
 const raw=JSON.stringify({frames});
 const [m]=await context.parseReplayFiles([{name:'test.json',size:raw.length,text:async()=>raw}]);
 const cue=m.m.animationTracks.cues[0];assert.equal(cue.anchor.actorId,'session');assert.equal(cue.anchor.part,'Torso');assert.equal(cue.offset[0],2);
 frames[0].vfxEvents[0].anchor.part='invalid';
 const bad=JSON.stringify({frames});
 await assert.rejects(context.parseReplayFiles([{name:'bad.json',size:bad.length,text:async()=>bad}]),/attachment target/);
});
