import './motion.js';

const motion = globalThis.ReplayMotion;
const identity = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const clampUnit = value => Math.max(0, Math.min(1, value));

export function transformFromBasis(position, basis) {
  if (!basis) return [...position, ...identity.slice(3)];
  const { right, up, forward } = basis;
  return [...position,
    right[0], up[0], -forward[0],
    right[1], up[1], -forward[1],
    right[2], up[2], -forward[2]];
}

function basisFromTransform(transform) {
  return {
    right: [transform[3], transform[6], transform[9]],
    up: [transform[4], transform[7], transform[10]],
    forward: [-transform[5], -transform[8], -transform[11]]
  };
}

export function resolveReplayAnchor(anchor, { ballTransform, actorPartTransform }) {
  if (anchor.target === 'ball') return ballTransform ?? null;
  if (anchor.target !== 'actor') return null;
  const part = actorPartTransform(anchor.actorId, anchor.part);
  return part && motion.compose(part, anchor.localCFrame ?? identity);
}

const attachmentState = ball => ball?.state === 'held' || ball?.state === 'anchored' || ball?.anchored === true;
const sameAttachment = (a, b) => attachmentState(a) === attachmentState(b)
  && a?.state === b?.state && String(a?.owner ?? '') === String(b?.owner ?? '');
const transitionSeconds = 0.08;

function attachmentTransition(frames, index, time) {
  const frame = frames[index], ball = frame?.ball;
  if (!attachmentState(ball)) return null;
  let start = frame.t, release = null;
  for (let i = index; i > 0 && time - start < transitionSeconds; i--) {
    const before = frames[i - 1];
    if (!sameAttachment(ball, before.ball) || start - before.t > 0.15) break;
    start = before.t;
  }
  for (let i = index + 1; i < frames.length && frames[i].t - time < transitionSeconds; i++) {
    if (frames[i].t - frames[i - 1].t > 0.15) break;
    if (!sameAttachment(ball, frames[i].ball)) {
      release = frames[i];
      break;
    }
  }
  return { weight: clampUnit(Math.min(time - start, (release?.t ?? Infinity) - time) / transitionSeconds), release };
}

function sampleBallBinding(track, anchors) {
  const binding = track.binding;
  const anchor = resolveReplayAnchor(binding.anchor, anchors);
  if (!anchor) return null;
  let transform = anchor, active = false;
  for (const joint of binding.joints ?? [binding]) {
    const pose = track.sample.get(motion.pathKey(joint.posePath));
    if (!pose) return null;
    active ||= pose.weight > 0;
    const localPose = motion.blendCFrames([{ cf: pose.cf, weight: pose.weight }]).cf;
    transform = motion.compose(motion.compose(motion.compose(transform, joint.c0 ?? identity), localPose),
      motion.inverse(joint.c1 ?? identity));
  }
  return active ? transform : null;
}

// Recorded positions are passed through unchanged. Joint offsets are available for
// attachment consumers, and only the rotation reaches the replay ball renderer.
export function sampleReplayBall({ position, baseline, frames, index, time, animation, actorPartTransform, recordedOrientationFor = () => null }) {
  const tracks = animation?.tracks.filter(track => track.target === 'ball' && track.binding && track.weight > 0);
  if (!position || !tracks?.length) return { position, orientation: baseline, attachments: new Map() };
  const transition = attachmentTransition(frames, index, time);
  if (!transition?.weight) return { position, orientation: baseline, attachments: new Map() };

  const base = transformFromBasis(position, baseline);
  const anchors = { ballTransform: base, actorPartTransform };
  const attachments = new Map(), layers = [];
  for (const track of tracks) {
    const transform = sampleBallBinding(track, anchors);
    if (!transform) continue;
    attachments.set(track.id, transform);
    layers.push({ cf: transform, priority: track.priority, weight: track.weight });
  }
  if (!layers.length) return { position, orientation: baseline, attachments };
  const authored = motion.blendCFrames(layers, base);
  const releaseOrientation = transition.release && recordedOrientationFor(transition.release.ball);
  const releaseBase = releaseOrientation ? motion.blendCFrames(
    [{ cf: transformFromBasis(position, releaseOrientation), weight: 1 - clampUnit((transition.release.t - time) / transitionSeconds) }], base
  ).cf : base;
  const mixed = motion.blendCFrames([{ cf: authored.cf, weight: transition.weight }], releaseBase);
  return { position, orientation: basisFromTransform(mixed.cf), attachments };
}

/**
 * Resolve exact original effects on a shared timeline. The rendering adapter
 * consumes elapsed time and authored seed in order to seek without wall state.
 */
export function createVfxPlayback({ timeline, resolveEffect, resolveAnchor = () => null, checkDependencies = () => [] }) {
  function transformAt(effect, time) {
    const anchor = effect.anchor ? resolveAnchor(effect.anchor, time) : identity;
    return anchor ? motion.compose(anchor, effect.offset ?? identity) : null;
  }
  function sampleAt(time) {
    const effects = [], unavailable = [];
    for (const cue of timeline.cuesAt(time, 'vfx')) {
      const record = resolveEffect(cue.effectId);
      if (!record || record.id !== cue.effectId || record.definition == null) {
        unavailable.push({ cueId: cue.id, effectId: cue.effectId, reason: 'missing-original' });
        continue;
      }
      const issues = checkDependencies(record.definition);
      if (issues.length) {
        unavailable.push({ cueId: cue.id, effectId: cue.effectId, reason: 'unresolved-dependencies', issues });
        continue;
      }
      const transform = transformAt(cue, time);
      if (!transform) {
        unavailable.push({ cueId: cue.id, effectId: cue.effectId, reason: 'unresolved-anchor' });
        continue;
      }
      effects.push({ cueId: cue.id, effectId: cue.effectId, definition: record.definition, time,
        elapsed: time - cue.time, start: cue.time, duration: cue.duration, transform,
        seed: cue.seed, anchor: cue.anchor, offset: cue.offset });
    }
    return { time, effects, unavailable };
  }
  return { sampleAt, transformAt };
}
