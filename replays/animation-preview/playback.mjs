import '../motion.js';

const motion = globalThis.ReplayMotion;
const clamp = (value, max) => Math.max(0, Math.min(value, max));
const wrap = (value, duration) => {
  const remainder = value % duration;
  return remainder < 0 ? remainder + duration : remainder;
};

function check(value, test, label) {
  if (!Number.isFinite(value) || !test(value)) throw Error('Invalid ' + label);
}

export function createPlaybackClock(options = {}) {
  let duration = 0, rate = 1, loop = false, start = 0, anchor = null;
  function read(now) {
    check(now, () => true, 'clock time');
    if (anchor === null || duration === 0) return { time: start, playing: false };
    const time = start + Math.max(0, now - anchor) * rate;
    return { time: loop ? wrap(time, duration) : clamp(time, duration), playing: loop || time < duration };
  }
  function pause(now) {
    start = read(now).time;
    anchor = null;
    return read(now);
  }
  function seek(time, now) {
    check(time, () => true, 'seek time');
    const { playing } = read(now);
    start = clamp(time, duration);
    anchor = playing && (loop || start < duration) ? now : null;
    return read(now);
  }
  function play(now) {
    const state = read(now);
    if (!state.playing && duration > 0) {
      start = state.time >= duration ? 0 : state.time;
      anchor = now;
    }
    return read(now);
  }
  function configure(next, now) {
    const state = read(now);
    const length = next.duration ?? duration, speed = next.rate ?? rate;
    check(length, value => value >= 0, 'timeline duration');
    check(speed, value => value > 0, 'playback speed');
    duration = length;
    rate = speed;
    loop = next.loop ?? loop;
    start = clamp(state.time, duration);
    anchor = state.playing && duration > 0 && (loop || start < duration) ? now : null;
    return read(now);
  }
  configure(options, 0);
  return { read, pause, seek, play, configure };
}

export function interruptTrack(track, at, fadeOut = 0) {
  check(at, value => value >= (track.start ?? 0), 'interruption time');
  check(fadeOut, value => value >= 0, 'fade-out');
  return track.stop !== undefined && track.stop <= at ? track : { ...track, stop: at, fadeOut };
}

function normalizeTrack({ id, target, sequence, start = 0, stop, offset = 0, rate = 1,
  weight = 1, fadeIn = 0, fadeStart = start, fadeOut = 0, hold = false, loop = sequence?.clip?.loop === true, priority, binding }) {
  if (typeof id !== 'string' || !id || typeof target !== 'string' || !target || !sequence?.clip) {
    throw Error('Track ID, target and compiled sequence are required.');
  }
  const duration = sequence.clip.duration;
  check(duration, value => value >= 0, 'clip duration');
  check(start, value => value >= 0, 'track start');
  if (stop !== undefined) check(stop, value => value >= start, 'track stop');
  check(offset, value => value >= 0 && value <= duration, 'track offset');
  check(rate, value => Math.abs(value) <= 64, 'track speed');
  check(weight, value => value >= 0 && value <= 1, 'track weight');
  check(fadeIn, value => value >= 0, 'fade-in');
  check(fadeStart, value => value >= 0 && value <= start, 'fade-in start');
  check(fadeOut, value => value >= 0, 'fade-out');
  return { id, target, sequence, start, stop, offset, rate, weight, fadeIn, fadeStart, fadeOut, hold, loop: loop && duration > 0, duration,
    priority: priority ?? sequence.clip.priority, binding };
}

function evaluate(track, at) {
  const { start, stop, fadeIn, fadeOut, duration } = track;
  if (at < start || stop !== undefined && at >= stop + fadeOut) return null;
  const position = track.offset + (at - start) * track.rate;
  const pastEnd = position < 0 || position > duration;
  if (!track.loop && !track.hold && pastEnd) return null;
  const localTime = track.loop ? wrap(position, duration) : clamp(position, duration);
  const incoming = fadeIn ? clamp((Math.min(at, stop ?? at) - track.fadeStart) / fadeIn, 1) : 1;
  const outgoing = stop !== undefined && at >= stop ? 1 - (at - stop) / fadeOut : 1;
  const phase = at >= (stop ?? Infinity) ? 'interrupted' : !track.loop && pastEnd ? 'held' : 'playing';
  return { id: track.id, target: track.target, assetId: track.sequence.clip.id, localTime,
    weight: track.weight * incoming * outgoing, phase, priority: track.priority, binding: track.binding,
    sample: motion.seekSequence(track.sequence, localTime) };
}

export function createAnimationTimeline({ tracks = [], cues = [] } = {}) {
  const layers = tracks.map(normalizeTrack);
  if (new Set(layers.map(track => track.id)).size !== layers.length) throw Error('Duplicate track ID');
  const scheduled = cues.map(cue => {
    check(cue.time, value => value >= 0, 'cue time');
    if (typeof cue.kind !== 'string' || !cue.kind) throw Error('Cue kind is required.');
    if (cue.duration !== undefined) check(cue.duration, value => value > 0 && Number.isFinite(cue.time + value), 'cue duration');
    return { ...cue };
  });
  function cuesAt(time, kind) {
    check(time, () => true, 'timeline time');
    return scheduled.filter(cue => (!kind || cue.kind === kind) && cue.duration !== undefined
      && cue.time <= time && time < cue.time + cue.duration);
  }
  function sampleAt(time) {
    check(time, () => true, 'timeline time');
    const active = [];
    const groups = new Map();
    for (const layer of layers) {
      const state = evaluate(layer, time);
      if (!state) continue;
      active.push(state);
      if (!groups.has(layer.target)) groups.set(layer.target, []);
      groups.get(layer.target).push({ sequence: layer.sequence, time: state.localTime, sample: state.sample, weight: state.weight, priority: layer.priority });
    }
    return { time, tracks: active, poses: new Map([...groups].map(([target, group]) => [target, motion.blendSequences(group)])) };
  }
  function eventsBetween(from, to) {
    check(from, () => true, 'interval start');
    check(to, () => true, 'interval end');
    if (to <= from) return [];
    const events = scheduled.filter(cue => cue.time > from && cue.time <= to);
    for (const track of layers) {
      const end = Math.min(to, track.stop ?? to);
      if (end < track.start || end <= from) continue;
      const period = track.loop && track.rate ? track.duration / Math.abs(track.rate) : 0;
      for (const marker of track.sequence.markers) {
        if (!track.rate && marker.time !== track.offset) continue;
        const first = track.rate ? track.start + (marker.time - track.offset) / track.rate : track.start;
        let cycle = period ? Math.max(0, Math.floor((from - first) / period)) : 0;
        while (true) {
          const time = first + cycle * period;
          if (time > end || time >= (track.stop ?? Infinity)) break;
          if (time >= track.start && time > from) {
            events.push({ kind: 'marker', time, trackId: track.id, target: track.target,
              assetId: track.sequence.clip.id, marker, cycle });
          }
          if (!period) break;
          cycle++;
        }
      }
    }
    return events.sort((a, b) => a.time - b.time || (a.trackId === b.trackId ? (a.cycle ?? 0) - (b.cycle ?? 0) : 0));
  }
  return { sampleAt, eventsBetween, cuesAt };
}
