import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import './ball-visual.js';
import { createAnimationTimeline } from './animation-preview/playback.mjs';
import { createRecordedAnimationSchedule } from './recorded-animation.mjs';
import { createVfxPlayback, resolveReplayAnchor, sampleReplayBall } from './visual-timeline.mjs';

const motion = globalThis.ReplayMotion;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b);
const cf = (x = 0, y = 0, z = 0) => [x, y, z, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const rotate = (x = 0) => [x, 0, 0, 0, 0, 1, 0, 1, 0, -1, 0, 0];
const normal = { right: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1] };
const quarter = { right: [0, 0, -1], up: [0, 1, 0], forward: [-1, 0, 0] };
const reverse = { right: [-1, 0, 0], up: [0, 1, 0], forward: [0, 0, 1] };
const ballBinding = {
  anchor: { target: 'actor', actorId: '5', part: 'Right Leg', localCFrame: cf(0, 1, 0) },
  joints: [
    { posePath: ['RootPart'], c0: cf(0, 0, 3) },
    { posePath: ['RootPart', 'Ball'], c1: cf(0, 2, 0) }
  ]
};
const held = (t, x) => ({ t, ball: { state: 'held', owner: '5', cf: [x, 1, 0] } });
const free = (t, x) => ({ t, ball: { state: 'free', cf: [x, 2, 0] } });
const frames = [held(0, 1), held(0.1, 2), held(0.2, 3), held(0.3, 4), free(0.4, 8), free(0.5, 10)];

const createClip = (id, frames) => motion.compileSequence({
  id, duration: frames.at(-1).time, priority: 'Action', frames
});
const actorSequence = createClip('500', [
  { time: 0, poses: [{ name: 'HumanoidRootPart', weight: 0, cframe: cf(), children: [{ name: 'Torso', weight: 1, cframe: cf() }] }] },
  { time: 1, poses: [{ name: 'HumanoidRootPart', weight: 0, cframe: cf(), children: [{ name: 'Torso', weight: 1, cframe: cf(10) }] }] }
]);
const ballSequence = createClip('501', [0, 1].map(time => ({ time, poses: [
  { name: 'RootPart', weight: 0, cframe: cf(), children: [{ name: 'Ball', weight: 1, cframe: rotate(5) }] }
] })));
const timeline = createAnimationTimeline({ tracks: [
  { id: 'character', target: 'actor:5', sequence: actorSequence },
  { id: 'ball', target: 'ball', sequence: ballSequence, binding: ballBinding }
] });

function sampleBall(time, index, current = timeline, position = globalThis.BLRBallVisual.at(frames, index, time)) {
  const animation = current.sampleAt(time);
  return sampleReplayBall({
    position, frames, index, time, animation,
    baseline: frames[index].ball.state === 'free' ? reverse : normal,
    recordedOrientationFor: ball => ball.state === 'free' ? reverse : normal,
    actorPartTransform(id, part) {
      if (id !== '5' || part !== 'Right Leg') return null;
      const torso = animation.poses.get('actor:5').get(motion.pathKey(['HumanoidRootPart', 'Torso']));
      return motion.compose(cf(100), torso.cf);
    }
  });
}

test('attachment chains use character and ball tracks at the same replay time without shifting position', () => {
  const at = sampleBall(0.2, 2);
  assert.deepEqual(at.position, [3, 1, 0]);
  for (const axis of ['right', 'up', 'forward']) at.orientation[axis].forEach((value, index) => close(value, quarter[axis][index]));
  assert.deepEqual(at.attachments.get('ball').slice(0, 3), [107, -1, 3]);
  const later = sampleBall(0.3, 3);
  assert.deepEqual(later.attachments.get('ball').slice(0, 3), [108, -1, 3]);
  assert.deepEqual(sampleBall(0.2, 2), at);
});

test('release blends toward recorded physics orientation and uses the existing recorded trajectory', () => {
  const nearRelease = sampleBall(0.37, 3);
  assert.deepEqual(nearRelease.position, [4, 1, 0]);
  assert.notDeepEqual(nearRelease.orientation, quarter);
  const boundary = sampleBall(0.4 - 1e-10, 3);
  close(boundary.orientation.right[0], -1);
  const after = sampleBall(0.45, 4);
  assert.deepEqual(after.orientation, reverse);
  assert.deepEqual(after.position, [9, 2, 0]);
  assert.equal(after.attachments.size, 0);
  assert.deepEqual(sampleBall(0.2, 2, timeline, null).position, null);
});

test('an unresolved attachment or pose path preserves the standard ball orientation', () => {
  const layer = { id: 'unresolved', target: 'ball', sequence: ballSequence, binding: {
    posePath: ['Missing'], anchor: { target: 'ball' }
  } };
  const unresolved = sampleBall(0.2, 2, createAnimationTimeline({ tracks: [layer] }));
  assert.deepEqual(unresolved.orientation, normal);
  assert.equal(unresolved.attachments.size, 0);
});

test('ball play bindings and fade envelopes survive recorded state updates', async () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync(new URL('./import.js', import.meta.url), 'utf8'), context);
  const state = { position: 0, speed: 1, weight: 1, loop: false, priority: 'Action' };
  const data = { version: 1, events: [
    { type: 'play', t: 0, trackId: 'ball', animationId: '501', target: 'ball', binding: ballBinding, fadeIn: 0.5, ...state },
    { type: 'update', t: 0.2, trackId: 'ball', ...state, position: 0.2 }
  ], cues: [{ id: 'cue', kind: 'vfx', effectId: 'original', time: 0.2, duration: 0.4 }] };
  const parsed = JSON.parse(JSON.stringify(context.replayAnimationExtension(data)));
  const schedule = createRecordedAnimationSchedule(parsed);
  const { tracks } = schedule.sampleAt(0.3, () => ballSequence);
  assert.deepEqual(tracks[0].binding, ballBinding);
  close(tracks[0].weight, 0.6);
  assert.deepEqual(schedule.cuesAt(0.3, 'vfx'), [data.cues[0]]);
  assert.throws(() => context.replayAnimationExtension({ version: 1, events: [
    { ...data.events[0], binding: { posePath: ['Ball'], anchor: { target: 'actor', actorId: '5', part: 'Missing' } } }
  ] }), /attachment target/);
  assert.throws(() => context.replayAnimationExtension({ version: 1, cues: [data.cues[0], data.cues[0]] }), /VFX cue/);
});

test('VFX cues seek original definitions by ID and report unresolved dependencies without substitutes', () => {
  const cues = [
    { kind: 'vfx', id: 'one', effectId: 'original', time: 0.25, duration: 0.5, seed: 33,
      anchor: { target: 'ball' }, offset: cf(0, 2) },
    { kind: 'vfx', id: 'two', effectId: 'missing', time: 0.3, duration: 1 },
    { kind: 'vfx', id: 'three', effectId: 'incomplete', time: 0.3, duration: 1 },
    { kind: 'vfx', id: 'four', effectId: 'original', time: 0.3, duration: 1,
      anchor: { target: 'actor', actorId: 'missing', part: 'Torso' } },
    { kind: 'sfx', id: 'sound', time: 0.35, duration: 1 }
  ];
  const shared = createAnimationTimeline({ tracks: timeline.sampleAt(0).tracks.map(track => ({
    id: track.id, target: track.target, sequence: track.id === 'ball' ? ballSequence : actorSequence
  })), cues });
  const original = { classes: ['ParticleEmitter'], ready: true };
  const playback = createVfxPlayback({ timeline: shared,
    resolveEffect: id => id === 'incomplete' ? { id, definition: { ready: false } } : { id: 'original', definition: original },
    resolveAnchor: (anchor, time) => resolveReplayAnchor(anchor, {
      ballTransform: cf(time * 10), actorPartTransform: () => null
    }),
    checkDependencies: definition => definition.ready ? [] : ['Texture unavailable']
  });
  const at = playback.sampleAt(0.5);
  assert.deepEqual(at.effects.map(effect => [effect.effectId, effect.elapsed, effect.transform.slice(0, 3), effect.seed]), [
    ['original', 0.25, [5, 2, 0], 33]
  ]);
  assert.equal(at.effects[0].definition, original);
  assert.deepEqual(at.unavailable.map(entry => entry.reason), ['missing-original', 'unresolved-dependencies', 'unresolved-anchor']);
  assert.equal(playback.sampleAt(0.75).effects.length, 0);
  assert.deepEqual(playback.sampleAt(0.5), at);
  assert.deepEqual(shared.eventsBetween(0.2, 0.35).filter(event => event.kind === 'vfx').map(event => event.id), ['one', 'two', 'three', 'four']);
});
