import { createClipCache } from './animation-preview/cache.mjs';
import { createAnimationTimeline } from './animation-preview/playback.mjs';

const motion = globalThis.ReplayMotion;
const maxClipBytes = 72 * 1024 * 1024;
const validAssetId = value => typeof value === 'string' && /^[1-9]\d{0,15}$/.test(value);

export const replayActorTarget = actor => 'actor:' + String(actor.replaySessionId ?? actor.id);
export { sampleReplayBall, transformFromBasis } from './visual-timeline.mjs';

function makeIndex(events) {
  const spans = [], latest = new Map();
  for (const event of events) {
    const prior = latest.get(event.trackId);
    if (event.type === 'stop') {
      if (prior && prior.stop === undefined) {
        prior.stop = event.t;
        prior.fadeOut = event.fadeOut;
        prior.end = event.t + event.fadeOut;
      }
      continue;
    }
    if (event.type === 'update' && (!prior || prior.stop !== undefined)) continue;
    if (prior) prior.end = Math.min(prior.end, event.t);
    const animationId = event.animationId ?? prior?.animationId;
    const target = event.type === 'update' ? prior.target : event.target === 'actor' ? 'actor:' + event.actorId : event.target;
    const previous = event.type === 'update' ? prior : null;
    const span = { ...event, animationId, target, end: Infinity, ordinal: spans.length,
      fadeIn: previous ? previous.fadeIn : event.fadeIn,
      fadeStart: previous ? previous.fadeStart : event.t,
      binding: previous ? previous.binding : event.binding };
    spans.push(span);
    latest.set(event.trackId, span);
  }
  function branch(low, high) {
    if (low === high) return null;
    const middle = (low + high) >>> 1, span = spans[middle];
    const left = branch(low, middle), right = branch(middle + 1, high);
    return { span, left, right, latestEnd: Math.max(span.end, left?.latestEnd ?? -Infinity, right?.latestEnd ?? -Infinity) };
  }
  const root = branch(0, spans.length);
  return time => {
    const active = [];
    function query(node) {
      if (!node || node.latestEnd <= time) return;
      query(node.left);
      if (node.span.t > time) return;
      if (node.span.end > time) active.push(node.span);
      query(node.right);
    }
    query(root);
    return active;
  };
}

export function createRecordedAnimationSchedule(extension) {
  const supported = extension?.version === 1;
  const spansAt = makeIndex(supported ? extension.events ?? [] : []);
  const visualTimeline = createAnimationTimeline({ cues: supported ? extension.cues : [] });
  return {
    cuesAt: visualTimeline.cuesAt,
    sampleAt(time, resolveSequence, { durationOf = () => undefined, retain = () => {} } = {}) {
      const spans = spansAt(time).filter(span => {
        const duration = durationOf(span.animationId);
        if (!Number.isFinite(duration) || span.loop && duration > 0) return true;
        const position = Math.min(span.position, duration) + (time - span.t) * span.speed;
        return position >= 0 && position <= duration;
      });
      retain(spans.map(span => span.animationId));
      const tracks = [];
      const missing = new Set();
      for (const span of spans) {
        const sequence = resolveSequence(span.animationId);
        if (!sequence) {
          missing.add(span.animationId);
          continue;
        }
        const duration = sequence.clip.duration;
        const offset = span.loop && duration > 0 ? span.position % duration : Math.min(span.position, duration);
        tracks.push({ id: String(span.ordinal), target: span.target, sequence, start: span.t,
          stop: span.stop, fadeOut: span.fadeOut, offset, rate: span.speed, weight: span.weight,
          priority: span.priority, loop: span.loop, binding: span.binding, fadeIn: span.fadeIn, fadeStart: span.fadeStart });
      }
      return { ...createAnimationTimeline({ tracks }).sampleAt(time), cues: visualTimeline.cuesAt(time), missing };
    }
  };
}

export function recordedActorPose(animation, actor, fallback) {
  const target = replayActorTarget(actor);
  const sample = animation?.poses.get(target);
  if (sample) {
    const pose = motion.r6Pose(sample);
    if (Object.keys(pose).length) return pose;
  }
  return fallback();
}

async function readBoundedClip(file, expectedBytes) {
  const reader = file.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder = new TextDecoder(), parts = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > expectedBytes) {
        await reader.cancel();
        throw Error('Animation file exceeds its indexed size.');
      }
      parts.push(decoder.decode(value, { stream: true }));
    }
    parts.push(decoder.decode());
    if (bytes !== expectedBytes) throw Error('Animation file does not match its indexed size.');
    return JSON.parse(parts.join(''));
  } finally {
    reader.releaseLock();
  }
}

export async function openReplayAnimationPack(files, onChange = () => {}) {
  const catalogue = [...files].find(file => /^(?:[^/]+\/)?catalogue\.json$/.test(file.webkitRelativePath || file.name));
  if (!catalogue || catalogue.size > 4 * 1024 * 1024) throw Error('Choose a prepared animation pack folder.');
  const root = catalogue.webkitRelativePath.split('/')[0] + '/';
  const clipFiles = new Map();
  for (const file of files) {
    const path = file.webkitRelativePath || '';
    const name = path.startsWith(root) ? path.slice(root.length) : '';
    const id = /^clips\/([1-9]\d{0,15})\.json\.gz$/.exec(name)?.[1];
    if (id) clipFiles.set(id, file);
  }
  const manifest = JSON.parse(await catalogue.text());
  return openReplayAnimationSource(manifest, id => clipFiles.get(id), onChange, id => clipFiles.has(id));
}

export function openReplayAnimationSource(manifest, read, onChange = () => {}, available = () => true) {
  if (manifest.version !== 1 || !Array.isArray(manifest.items) || manifest.items.length > 4000) throw Error('Unsupported animation pack.');
  const entries = new Map();
  for (const item of manifest.items) {
    if (validAssetId(item.id) && item.source && available(item.id) && Number.isSafeInteger(item.packedBytes) &&
        Number.isSafeInteger(item.bytes) && item.bytes > 0 && item.bytes <= maxClipBytes) {
      entries.set(item.id, item);
    }
  }
  if (!entries.size) throw Error('The folder contains no indexed animation files.');
  const load = createClipCache(async id => {
    const entry = entries.get(id);
    const file = await read(id, entry.packedBytes);
    if (!file || file.size !== entry.packedBytes) throw Error('Animation file does not match its indexed size.');
    const clip = await readBoundedClip(file, entry.bytes);
    if (clip.id !== id) throw Error('Unexpected animation asset ID.');
    return motion.compileSequence(clip);
  });
  const pending = new Set(), failed = new Set(), pinned = new Map();
  let wanted = new Set();
  return {
    count: entries.size,
    durationOf: id => entries.get(id)?.duration,
    peek: id => pinned.get(id) ?? load.peek(id),
    retain(ids) {
      let bytes = 0;
      wanted = new Set();
      for (const id of new Set(ids)) {
        const size = entries.get(id)?.bytes;
        if (!size || bytes + size > 96 * 1024 * 1024) continue;
        wanted.add(id);
        bytes += size;
      }
      for (const id of pinned.keys()) if (!wanted.has(id)) pinned.delete(id);
    },
    get(id) {
      if (!wanted.has(id)) return null;
      const ready = pinned.get(id) ?? load.peek(id);
      if (ready) {
        pinned.set(id, ready);
        return ready;
      }
      if (!failed.has(id) && !pending.has(id) && pending.size < 3) {
        pending.add(id);
        load(id, entries.get(id).bytes).then(sequence => {
          if (wanted.has(id)) pinned.set(id, sequence);
        }, () => failed.add(id)).finally(() => {
          pending.delete(id);
          onChange();
        });
      }
      return null;
    }
  };
}
