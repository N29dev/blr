import assert from 'node:assert/strict';
import test from 'node:test';
import { createAnimationTimeline, createPlaybackClock, interruptTrack } from './playback.mjs';

const motion = globalThis.ReplayMotion;
const cf = x => [x, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, actual + ' != ' + expected);
const joint = motion.pathKey(['Bone']);

function clip(id, from, to, priority = 'Action') {
  return motion.compileSequence({
    id, duration: 1, priority,
    frames: [[0, from, 'start'], [0.25, from + (to - from) / 4, 'release'], [1, to, 'end']].map(([time, value, name]) => ({
      time, name: 'Keyframe', poses: [{ name: 'Bone', cframe: cf(value), weight: 1 }],
      markers: [{ name, value: name }]
    }))
  });
}

test('clock preserves position across speed changes, pause, looping and exact seeks', () => {
  const clock = createPlaybackClock({ duration: 2, rate: 0.5 });
  assert.deepEqual(clock.read(90), { time: 0, playing: false });
  clock.play(10);
  assert.deepEqual(clock.read(11), { time: 0.5, playing: true });
  clock.configure({ rate: 2 }, 11);
  assert.deepEqual(clock.read(11.25), { time: 1, playing: true });
  assert.deepEqual(clock.pause(11.5), { time: 1.5, playing: false });
  assert.deepEqual(clock.read(50), { time: 1.5, playing: false });
  assert.deepEqual(clock.seek(2, 50), { time: 2, playing: false });
  assert.deepEqual(clock.play(50), { time: 0, playing: true });
  assert.deepEqual(clock.read(51.5), { time: 2, playing: false });
  clock.configure({ loop: true }, 51.5);
  clock.play(52);
  assert.deepEqual(clock.read(54.5), { time: 1, playing: true });
  assert.deepEqual(clock.seek(0.25, 54.5), { time: 0.25, playing: true });
  assert.deepEqual(clock.read(54.75), { time: 0.75, playing: true });
});

test('interruption cuts cues, fades from the reached weight and keeps concurrent targets independent', () => {
  const windup = { id: 'windup', target: 'actor', sequence: clip('100', 0, 8), fadeIn: 0.8 };
  const timeline = createAnimationTimeline({ tracks: [
    interruptTrack(windup, 0.4, 0.4),
    { id: 'followup', target: 'actor', sequence: clip('101', 12, 12, 'Movement'), start: 0.4, weight: 1 },
    { id: 'ball', target: 'ball', sequence: clip('102', 20, 24), start: 0.2, rate: 2, hold: true },
    { id: 'camera', target: 'camera', sequence: clip('103', 10, 20), start: 0.3, offset: 0.1 }
  ], cues: [{ time: 0.5, kind: 'sfx', data: { id: 'whoosh' } }] });
  const at = timeline.sampleAt(0.5);
  assert.deepEqual(at.tracks.map(track => [track.id, track.phase]), [
    ['windup', 'interrupted'], ['followup', 'playing'], ['ball', 'playing'], ['camera', 'playing']
  ]);
  close(at.tracks[0].weight, 0.375);
  close(at.poses.get('actor').get(joint).cf[0], 9);
  close(at.poses.get('ball').get(joint).cf[0], 22.4);
  close(at.poses.get('camera').get(joint).cf[0], 13);
  const late = timeline.sampleAt(1.15);
  assert.equal(late.tracks.some(track => track.id === 'windup'), false);
  close(late.poses.get('ball').get(joint).cf[0], 24);
  assert.deepEqual(timeline.sampleAt(0.5), at);
  const events = timeline.eventsBetween(0.4, 1.15);
  assert.ok(events.some(event => event.kind === 'sfx' && event.data.id === 'whoosh'));
  assert.ok(!events.some(event => event.trackId === 'windup'));
  assert.deepEqual(timeline.eventsBetween(1, 0), []);
});

test('looping marker queries preserve track-local offsets, wrap order and hard cuts', () => {
  const looping = { id: 'loop', target: 'actor', sequence: clip('100', 0, 8), loop: true, rate: 2, start: 0.25 };
  const timeline = createAnimationTimeline({ tracks: [
    interruptTrack(looping, 0.9),
    { id: 'trim', target: 'other', sequence: clip('101', 0, 8), start: 0.3, offset: 0.25 }
  ], cues: [{ time: 0.75, kind: 'vfx' }] });
  assert.deepEqual(timeline.eventsBetween(0.74, 0.75).map(event => [event.kind, event.marker?.name, event.cycle]), [
    ['vfx', undefined, undefined], ['marker', 'end', 0], ['marker', 'start', 1]
  ]);
  assert.deepEqual(timeline.eventsBetween(0, 0.3).map(event => [event.trackId, event.marker.name]), [
    ['loop', 'start'], ['trim', 'release']
  ]);
  const state = timeline.sampleAt(0.875);
  close(state.tracks[0].localTime, 0.25);
  close(state.poses.get('actor').get(joint).cf[0], 2);
  assert.equal(timeline.sampleAt(0.9).poses.has('actor'), false);
  assert.equal(interruptTrack(interruptTrack(looping, 0.9), 1).stop, 0.9);
});

test('comparison targets have independent poses with a shared elapsed time', () => {
  const timeline = createAnimationTimeline({ tracks: [
    { id: 'left', target: 'left', sequence: clip('200', 0, 4), rate: 2, hold: true },
    { id: 'right', target: 'right', sequence: clip('201', 10, 18), hold: true }
  ] });
  const state = timeline.sampleAt(0.75);
  assert.equal(state.time, 0.75);
  assert.deepEqual(state.tracks.map(({ localTime }) => localTime), [1, 0.75]);
  close(state.poses.get('left').get(joint).cf[0], 4);
  close(state.poses.get('right').get(joint).cf[0], 16);
});
