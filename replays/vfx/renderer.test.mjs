import assert from 'node:assert/strict';
import test from 'node:test';
import { emitterTiming, evaluateParticle, particleBirths, sequenceAt } from './particles.mjs';
import { compileVfxDefinition, createVfxLibrary } from './library.mjs';
import { createVfxRenderer, VFX_QUALITY } from './renderer.mjs';
import { createVfxPlayback } from '../visual-timeline.mjs';
import { createAnimationTimeline } from '../animation-preview/playback.mjs';

const cf = (x = 0, y = 0, z = 0) => [x, y, z, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const range = amount => ({ min: amount, max: amount });
const seq = value => [{ t: 0, value }, { t: 1, value }];
const props = { Texture: 'original-texture', Lifetime: range(2), Speed: range(3), Rate: 4,
  Enabled: true, EmissionDirection: 'Enum.NormalId.Right', Size: seq(2), Transparency: seq(0) };
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' != ' + expected);

test('emission delay, count, duration and integrated time scale share the same clock', () => {
  const timing = emitterTiming(props, { EmitCount: 2, EmitDelay: 0.25, EmitDuration: 0.5,
    TimeScale_Start: 0, TimeScale_End: 1, TimeScale_Duration: 1 }, 3);
  const births = [];
  particleBirths(timing, 1.5, 20, (ordinal, time) => births.push([ordinal, time]));
  assert.deepEqual(births, [[0, 0.25], [1, 0.25], [2, 0.5], [3, 0.75]]);
  const particle = { local: [0, 0, 0] };
  assert.equal(evaluateParticle(props, timing, 13, 0, 0.25, 0.75, particle), true);
  close(particle.local[0], 0.375);
  assert.equal(particle.size, 2);
  assert.equal(particle.alpha, 1);
  assert.equal(particleBirths(timing, 0.2, 20, () => assert.fail('early birth')), 0);
  assert.equal(particleBirths(timing, 4.5, 20, () => assert.fail('expired birth')), 0);
});

test('color and transparency keypoints preserve timing and sampled envelopes', () => {
  assert.deepEqual(sequenceAt([{ t: 0, value: [0, 0, 0] }, { t: 1, value: [1, 0.5, 0] }], 0.25, null), [0.25, 0.125, 0]);
  close(sequenceAt([{ t: 0, value: 0, envelope: 0.2 }, { t: 1, value: 1, envelope: 0.4 }], 0.5, 0, 0.5), 0.65);
});

const definition = { rootId: 1, objects: [
  { id: 1, class: 'Part', path: 'Original', properties: { CFrame: cf(20, 0, 0) } },
  { id: 2, class: 'Attachment', path: 'Original.Start', parentId: 1, properties: { CFrame: cf(0, 1, 0) } },
  { id: 3, class: 'Attachment', path: 'Original.End', parentId: 1, properties: { CFrame: cf(2, 1, 0) } },
  { id: 4, class: 'ParticleEmitter', path: 'Original.Start.Emitter', parentId: 2,
    properties: props, attributes: { EmitCount: 500, EmitDuration: 0 } },
  { id: 5, class: 'Beam', path: 'Original.Beam', parentId: 1, properties: {
    Attachment0: { id: 2 }, Attachment1: { id: 3 }, Enabled: true, Width0: 0.5, Width1: 1, Segments: 4
  } },
  { id: 6, class: 'Trail', path: 'Original.Trail', parentId: 1, properties: {
    Attachment0: { id: 2 }, Attachment1: { id: 3 }, Enabled: true, Lifetime: 1
  } },
  { id: 7, class: 'Beam', path: 'Original.Unresolved', parentId: 1, properties: {
    Attachment0: { id: 2 }, Attachment1: { id: 99 }
  } }
] };

test('compiler preserves exported payloads and resolves attachment endpoints', () => {
  const compiled = compileVfxDefinition(definition);
  assert.equal(compiled.source, definition);
  assert.deepEqual(compiled.nodes.find(node => node.kind === 'ParticleEmitter').local, cf(0, 1, 0));
  assert.deepEqual(compiled.nodes.find(node => node.kind === 'Beam').ends, [cf(0, 1, 0), cf(2, 1, 0)]);
  assert.ok(compiled.issues.some(issue => issue.includes('Unresolved endpoints')));
  assert.equal(compiled.nodes.some(node => node.id === 7), false);
});

test('renderer pools bounded particles, seeks deterministically and reports missing textures', () => {
  const compiled = compileVfxDefinition(definition);
  const timeline = createAnimationTimeline({ cues: [{ kind: 'vfx', time: 0, duration: 3, id: 'one', effectId: 'original',
    seed: 7, anchor: { target: 'ball' } }] });
  const playback = createVfxPlayback({ timeline, resolveEffect: id => ({ id, definition: compiled }),
    resolveAnchor: (_, time) => cf(time * 2) });
  let missing = false;
  const resources = { getResource: () => missing ? { status: 'missing' } : { status: 'ready', value: { width: 16, height: 16 } },
    stats: () => ({ bytes: 1024, assets: 1 }), issue: () => 'missing' };
  const calls = [];
  const context = {
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {},
    translate(x, y) { calls.push([x, y]); }, rotate() {}, drawImage() {}
  };
  const renderer = createVfxRenderer(context, { library: resources, playback });
  const render = time => {
    calls.length = 0;
    const stats = renderer.draw({ time, quality: 'low', project: ([x, y, z]) => [x * 10, y * 10, z + 1], right: [1, 0, 0] });
    return [stats, calls.slice()];
  };
  const [first, pixels] = render(0.5);
  assert.ok(first.particles > 100 && first.particles <= VFX_QUALITY.low.particles);
  assert.equal(first.pooled, first.particles);
  assert.ok(first.limited > 0);
  assert.ok(first.segments > 4);
  render(0.9);
  assert.deepEqual(render(0.5)[1], pixels);
  missing = true;
  const [blocked, noParticles] = render(0.5);
  assert.equal(blocked.particles, 0);
  assert.equal(noParticles.length, 0);
  assert.ok(blocked.issues.some(issue => issue.includes('Unavailable texture original-texture')));
  assert.equal(renderer.draw({ time: 1, quality: 'off' }).effects, 0);
});

test('private VFX library reads lazily and deduplicates requests', async () => {
  const calls = [];
  let ready;
  const loaded = new Promise(resolve => { ready = resolve; });
  const library = createVfxLibrary({
    manifest: { version: 1, effects: [{ id: 'original', path: 'effects/1.json' }], resources: [] },
    read: async path => { calls.push(path); return new Blob([JSON.stringify(definition)]); },
    onChange: ready
  });
  assert.equal(calls.length, 0);
  assert.equal(library.getEffect('wrong'), null);
  assert.equal(library.getEffect('original'), null);
  assert.equal(library.getEffect('original'), null);
  await loaded;
  assert.deepEqual(calls, ['effects/1.json']);
  assert.equal(library.getEffect('original').definition.source.rootId, 1);
  assert.equal(library.getResource('texture', 'missing').status, 'missing');
});

test('mesh renderer uses the indexed original geometry and its original texture', () => {
  const compiled = compileVfxDefinition({ rootId: 1, objects: [
    { id: 1, class: 'MeshPart', path: 'OriginalMesh', properties: {
      CFrame: cf(), MeshId: 'original-mesh', TextureID: 'original-texture', DoubleSided: true, Size: [2, 2, 2]
    } }
  ] });
  const texture = { width: 16, height: 16 };
  const mesh = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], uv: [0, 0, 1, 0, 0, 1] };
  const requests = [], drawn = [];
  const context = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    clip() {}, transform() {}, drawImage(image) { drawn.push(image); } };
  const library = { stats: () => ({}), getResource(kind, uri) {
    requests.push([kind, uri]);
    return { status: 'ready', value: kind === 'mesh' ? mesh : texture };
  } };
  const timeline = createAnimationTimeline({ cues: [{ kind: 'vfx', time: 0, duration: 1, id: 'cue', effectId: 'original' }] });
  const playback = createVfxPlayback({ timeline, resolveEffect: id => ({ id, definition: compiled }) });
  const renderer = createVfxRenderer(context, { library, playback });
  const result = renderer.draw({ time: 0.5, project: ([x, y, z]) => [x, y, z + 1], right: [1, 0, 0] });
  assert.equal(result.triangles, 1);
  assert.deepEqual(requests, [['mesh', 'original-mesh'], ['texture', 'original-texture']]);
  assert.deepEqual(drawn, [texture]);
});
