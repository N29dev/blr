const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const number = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const TAU = 2 * Math.PI;

export function stableSeed(value) {
  let hash = 2166136261;
  for (const character of String(value)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function random(seed, ordinal, channel) {
  let hash = (seed ^ Math.imul(ordinal + 1, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca6b)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function range(source, u, fallback = 0) {
  const min = number(source?.min, fallback), max = number(source?.max, min);
  return min + (max - min) * u;
}

export function sequenceAt(sequence, time, fallback, jitter = 0) {
  if (!Array.isArray(sequence) || !sequence.length) return fallback;
  const last = sequence.length - 1;
  let right = sequence.findIndex(key => time <= key.t);
  if (right < 0) right = last;
  const a = sequence[Math.max(0, right - 1)], b = sequence[right];
  const amount = a === b || a.t === b.t ? 0 : clamp((time - a.t) / (b.t - a.t), 0, 1);
  if (Array.isArray(a.value) && Array.isArray(b.value)) {
    return a.value.map((value, index) => value + (b.value[index] - value) * amount);
  }
  const amplitude = index => typeof jitter === 'function' ? jitter(index) : jitter;
  const from = number(a.value, fallback) + number(a.envelope) * amplitude(Math.max(0, right - 1));
  const to = number(b.value, fallback) + number(b.envelope) * amplitude(right);
  return from + (to - from) * amount;
}

export function emitterTiming(props, attributes, duration) {
  const delay = Math.max(0, number(attributes.EmitDelay));
  const burst = Math.max(0, Math.floor(number(attributes.EmitCount)));
  const span = clamp(number(attributes.EmitDuration, props.Enabled ? duration - delay : 0), 0, Math.max(0, duration - delay));
  const rate = Math.max(0, number(props.Rate));
  const start = clamp(number(attributes.TimeScale_Start, number(props.TimeScale, 1)), 0, 1);
  const end = clamp(number(attributes.TimeScale_End, start), 0, 1);
  const ramp = Math.max(0, number(attributes.TimeScale_Duration));
  const lifetime = Math.max(0, number(props.Lifetime?.max));
  return { delay, burst, span, rate, start, end, ramp, lifetime };
}

function clockAt(timing, elapsed) {
  const t = Math.max(0, elapsed - timing.delay);
  if (!timing.ramp) return t * timing.end;
  const slowed = Math.min(t, timing.ramp);
  return slowed * timing.start + (timing.end - timing.start) * slowed * slowed / (2 * timing.ramp)
    + Math.max(0, t - timing.ramp) * timing.end;
}

function oldestParticleTime(timing, age) {
  const threshold = clockAt(timing, age) - timing.lifetime;
  if (threshold <= 0) return timing.delay;
  let lo = timing.delay, hi = age;
  for (let i = 0; i < 21; i++) {
    const mid = (lo + hi) / 2;
    if (clockAt(timing, mid) > threshold) hi = mid;
    else lo = mid;
  }
  return lo;
}

export function particleBirths(timing, age, limit, visit) {
  if (age < timing.delay || timing.lifetime <= 0 || limit <= 0) return 0;
  const earliest = oldestParticleTime(timing, age);
  const first = Math.max(1, Math.ceil((earliest - timing.delay) * timing.rate));
  const last = Math.floor(Math.min(timing.span, age - timing.delay) * timing.rate);
  const burst = earliest <= timing.delay ? timing.burst : 0;
  const continuous = Math.max(0, last - first + 1);
  const total = burst + continuous;
  const step = Math.max(1, Math.ceil(total / limit));
  for (let i = 0; i < total; i += step) {
    if (i < burst) visit(i, timing.delay);
    else {
      const n = first + i - burst;
      visit(timing.burst + n - 1, timing.delay + n / timing.rate);
    }
  }
  return Math.max(0, total - Math.ceil(total / step));
}

const normals = {
  Front: [0, 0, -1], Back: [0, 0, 1], Right: [1, 0, 0], Left: [-1, 0, 0], Top: [0, 1, 0], Bottom: [0, -1, 0]
};

function direction(props, u, v) {
  const normal = normals[props.EmissionDirection?.split('.').at(-1)] ?? normals.Top;
  const tangent = normal[0] ? [0, 1, 0] : [1, 0, 0];
  const bitangent = [normal[1] * tangent[2] - normal[2] * tangent[1],
    normal[2] * tangent[0] - normal[0] * tangent[2], normal[0] * tangent[1] - normal[1] * tangent[0]];
  const yaw = (2 * u - 1) * number(props.SpreadAngle?.[0]) * Math.PI / 180;
  const pitch = (2 * v - 1) * number(props.SpreadAngle?.[1]) * Math.PI / 180;
  return normal.map((value, i) => value * Math.cos(yaw) * Math.cos(pitch)
    + tangent[i] * Math.sin(yaw) * Math.cos(pitch) + bitangent[i] * Math.sin(pitch));
}

function spawnPosition(props, volume, randomAt) {
  if (!volume) return [0, 0, 0];
  const type = props.Shape?.split('.').at(-1), surface = props.ShapeStyle?.endsWith('.Surface');
  if (type === 'Sphere' || type === 'Cylinder' || type === 'Disc') {
    const azimuth = randomAt(11) * TAU;
    if (type === 'Sphere') {
      const y = 2 * randomAt(12) - 1, radius = surface ? 1 : Math.cbrt(randomAt(13));
      const ring = Math.sqrt(1 - y * y);
      return [Math.cos(azimuth) * ring, y, Math.sin(azimuth) * ring].map((axis, i) => axis * radius * volume[i] / 2);
    }
    const radius = surface ? 1 : Math.sqrt(randomAt(13));
    return [Math.cos(azimuth) * radius * volume[0] / 2,
      type === 'Disc' ? 0 : (randomAt(12) - 0.5) * volume[1], Math.sin(azimuth) * radius * volume[2] / 2];
  }
  const local = volume.map((size, i) => (randomAt(11 + i) - 0.5) * size);
  if (surface) {
    const weights = [volume[1] * volume[2], volume[0] * volume[2], volume[0] * volume[1]];
    const pick = randomAt(15) * (weights[0] + weights[1] + weights[2]);
    const axis = pick < weights[0] ? 0 : pick < weights[0] + weights[1] ? 1 : 2;
    local[axis] = (randomAt(16) < 0.5 ? -0.5 : 0.5) * volume[axis];
  }
  return local;
}

export function evaluateParticle(props, timing, seed, ordinal, birth, now, target, volume) {
  const r = channel => random(seed, ordinal, channel);
  const age = clockAt(timing, now) - clockAt(timing, birth);
  const lifetime = range(props.Lifetime, r(1));
  if (age < 0 || lifetime <= 0 || age >= lifetime) return false;
  const u = age / lifetime, drag = Math.max(0, number(props.Drag)) * Math.LN2;
  const travel = drag ? -Math.expm1(-drag * age) / drag : age;
  const accelerationTravel = drag ? (age - travel) / drag : age * age / 2;
  const velocity = direction(props, r(3), r(4)), speed = range(props.Speed, r(2));
  const start = spawnPosition(props, volume, r);
  for (let i = 0; i < 3; i++) {
    target.local[i] = start[i] + velocity[i] * speed * travel + number(props.Acceleration?.[i]) * accelerationTravel;
  }
  target.color = sequenceAt(props.Color, u, [1, 1, 1]);
  target.alpha = 1 - clamp(sequenceAt(props.Transparency, u, 0, index => 2 * r(200 + index) - 1), 0, 1);
  target.size = Math.max(0, sequenceAt(props.Size, u, 1, index => 2 * r(400 + index) - 1));
  target.squash = Math.max(-0.95, sequenceAt(props.Squash, u, 0, index => 2 * r(600 + index) - 1));
  target.rotation = (range(props.Rotation, r(8)) + age * range(props.RotSpeed, r(9))) * TAU / 360;
  target.flipbook = 0;
  target.grid = Number(/Grid(\d)/.exec(props.FlipbookLayout ?? '')?.[1] ?? 1);
  if (target.grid > 1) {
    const count = target.grid ** 2, mode = props.FlipbookMode?.split('.').at(-1);
    const frame = Math.floor(age * range(props.FlipbookFramerate, r(10))) + (props.FlipbookStartRandom ? Math.floor(r(14) * count) : 0);
    target.flipbook = mode === 'OneShot' ? Math.min(count - 1, Math.floor(u * count))
      : mode === 'Random' ? Math.floor(random(seed, ordinal, 100 + frame) * count)
      : mode === 'PingPong' ? count - 1 - Math.abs(frame % (2 * count - 2) - (count - 1))
      : frame % count;
  }
  return target.alpha > 0 && target.size > 0;
}
