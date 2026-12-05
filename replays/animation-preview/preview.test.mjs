import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createClipCache } from './cache.mjs';
import { inspectClip, readPack } from './library.mjs';
import '../motion.js';

const motion = globalThis.ReplayMotion;
const cf = x => [x, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const pose = (name, x, children = [], easingStyle = 'Linear') => ({
  name, weight: 1, cframe: cf(x), children, easingStyle, easingDirection: 'InOut'
});
const frame = (time, poses, markers = []) => ({ time, name: 'Keyframe', poses, markers });
const sequence = (frames, priority = 'Action') => ({
  id: '123', asset: 'rbxassetid://123', names: ['Test clip'], loop: false,
  duration: frames.at(-1).time, priority, frames
});
const pathKey = motion.pathKey;

test('rig inventory distinguishes mixed R6 and ball, camera and custom paths', () => {
  const mixed = sequence([frame(0, [pose('HumanoidRootPart', 0, [pose('Torso', 0), pose('Ball', 1)])])]);
  assert.deepEqual(inspectClip(mixed).rigs, ['r6', 'ball']);
  assert.equal(inspectClip(sequence([frame(0, [pose('BALLX.001', 0)])])).rig, 'ball');
  assert.equal(inspectClip(sequence([frame(0, [pose('RootPart', 0, [pose('CamPart', 1)])])])).rig, 'camera');
  assert.equal(inspectClip(sequence([frame(0, [pose('RootPart', 0, [pose('Torso', 1)])])])).rig, 'custom');
  assert.throws(() => inspectClip(sequence([frame(0, [pose('RootPart', 0), pose('RootPart', 2)])])), /Duplicate pose path/);
  assert.throws(() => inspectClip(sequence([frame(0, [pose('RootPart', 0)]), frame(0, [])])), /keyframe time/);
});

test('keyframe matrices and marker metadata survive absolute seeking with sparse and zero-length tracks', () => {
  const start = pose('Bone', 0, [], 'Constant');
  const end = pose('Bone', 8);
  end.cframe[3] = 1.000000000001;
  const marker = { name: 'Hit', value: 'contact' };
  const clip = sequence([
    frame(0, [pose('Arm', 0, [start]), pose('Leg', 0, [pose('Bone', 100)])]),
    frame(0.5, [], [marker]),
    frame(1, [pose('Arm', 0, [end]), pose('Leg', 0, [pose('Bone', 200)])])
  ]);
  const compiled = motion.compileSequence(clip);
  const arm = pathKey(['Arm', 'Bone']);
  const leg = pathKey(['Leg', 'Bone']);
  assert.equal(motion.seekSequence(compiled, 0.75).get(arm).cf, start.cframe);
  assert.equal(motion.seekSequence(compiled, 0.75).get(leg).cf[0], 175);
  assert.equal(motion.seekSequence(compiled, 1).get(arm).cf, end.cframe);
  assert.deepEqual(motion.seekSequence(compiled, 3).get(arm), motion.seekSequence(compiled, 1).get(arm));
  assert.deepEqual(motion.seekSequence(compiled, -0.25, { loop: true }), motion.seekSequence(compiled, 0.75));
  assert.deepEqual(compiled.markers, [{ time: 0.5, frame: 'Keyframe', ...marker }]);
  assert.equal(motion.seekSequence(motion.compileSequence(sequence([frame(0, [pose('Bone', 5)])])), 100, { loop: true }).get(pathKey(['Bone'])).cf[0], 5);

  const cubic = motion.compileSequence(sequence([frame(0, [pose('Bone', 0, [], 'Cubic')]), frame(1, [pose('Bone', 8)])]));
  assert.equal(motion.seekSequence(cubic, 0.25).get(pathKey(['Bone'])).cf[0], 0.5);
});

test('blend weights normalize within priority and preserve unused joints and exact endpoints', () => {
  const build = (x, priority = 'Action') => motion.compileSequence(sequence([frame(0, [pose('Bone', x)])], priority));
  const high = build(8), low = build(2, 'Movement'), same = build(4);
  const layer = (clip, weight) => ({ sequence: clip, time: 0, weight });
  const bone = pathKey(['Bone']);
  assert.equal(motion.blendSequences([layer(low, 1), layer(high, 1)]).get(bone).cf[0], 8);
  assert.equal(motion.blendSequences([layer(low, 1), layer(high, 0.5)]).get(bone).cf[0], 5);
  assert.equal(motion.blendSequences([layer(high, 1), layer(same, 1)]).get(bone).cf[0], 6);
  assert.equal(motion.blendSequences([layer(high, 0.5)]).get(bone).cf[0], 4);
  assert.equal(motion.blendSequences([layer(high, 1)]).get(bone).cf, high.clip.frames[0].poses[0].cframe);
  const extra = motion.compileSequence(sequence([frame(0, [pose('Other', 4)])], 'Movement'));
  assert.equal(motion.blendSequences([layer(high, 1), layer(extra, 1)]).get(pathKey(['Other'])).cf[0], 4);
});

test('clip cache loads by ID, deduplicates in-flight work, evicts and retries', async () => {
  const calls = [];
  let fail = true;
  const get = createClipCache(id => {
    calls.push(id);
    if (id === '2' && fail) throw Error('Unavailable');
    return { id };
  }, { maxClips: 2, maxBytes: 10 });
  const first = get('1', 5);
  assert.equal(get('1', 5), first);
  assert.equal(await get('1', 5), await first);
  await assert.rejects(get('2', 5), /Unavailable/);
  fail = false;
  await get('2', 5);
  await get('1', 5);
  await get('3', 5);
  await get('2', 5);
  assert.deepEqual(calls, ['1', '2', '2', '3', '2']);
});

test('all 36 original references stay readable through the existing Replay Studio importer', () => {
  const refs = new URL('../motion-library/', import.meta.url);
  const json = JSON.parse(Array.from({ length: 10 }, (_, i) => readFileSync(new URL('part-' + i + '.txt', refs), 'utf8')).join(''));
  assert.equal(json.clips.length, 36);
  assert.equal(new Set(json.clips.map(clip => clip.id)).size, 36);
  assert.deepEqual(motion.load(json), { count: 35, skipped: 1 });
  assert.equal(json.clips.filter(clip => inspectClip(clip, { legacy: true }).rig === 'ball').length, 1);
  for (const clip of motion.list()) assert.ok(motion.sample(clip.id, clip.duration / 2));
});

const pack = process.env.BLR_ANIMATION_TEST_PACK;
test('v481 first picks match the private catalogue and scrub deterministically', { skip: !pack }, () => {
  const catalogue = readPack(pack);
  const exact = alias => catalogue.items.find(item => item.names.some(name => name.split('.').at(-1) === alias));
  const unavailable = exact('SideStepDribble');
  assert.equal(unavailable.source, null);
  assert.match(unavailable.exportIssue, /Empty keyframe sequence/);
  const expected = [['TrapShot', 66], ['KaiserImpact', 80], ['ZeroResetTurnAnim', 45]];
  for (const [alias, frames] of expected) {
    const entry = exact(alias);
    assert.equal(entry.source, 'v481');
    assert.equal(entry.rig, 'r6');
    assert.equal(entry.frames, frames);
    const clip = JSON.parse(gunzipSync(readFileSync(join(pack, 'clips', entry.id + '.json.gz'))));
    assert.equal(clip.id, entry.id);
    const sequence = motion.compileSequence(clip);
    const seek = at => motion.seekSequence(sequence, at);
    assert.notDeepEqual(seek(0), seek(clip.duration));
    const middle = seek(clip.duration / 2);
    seek(clip.duration);
    seek(0);
    assert.deepEqual(seek(clip.duration / 2), middle);
  }
});
