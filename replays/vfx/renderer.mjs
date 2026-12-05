import '../motion.js';
import { emitterTiming, evaluateParticle, particleBirths, sequenceAt, stableSeed } from './particles.mjs';

const motion = globalThis.ReplayMotion;
export const VFX_QUALITY = Object.freeze({
  off: { effects: 0, particles: 0, segments: 0, triangles: 0 },
  low: { effects: 4, particles: 160, segments: 48, triangles: 220 },
  hd: { effects: 8, particles: 480, segments: 128, triangles: 650 },
  ultra: { effects: 12, particles: 960, segments: 256, triangles: 1350 }
});
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
const identityColor = [1, 1, 1];
const cssColor = values => 'rgb(' + values.map(value => Math.round(clamp(value, 0, 1) * 255)).join(' ') + ')';
const distance = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
const originOf = cf => cf.slice(0, 3);

function triangle(ctx, image, points, uv) {
  if (points.some(point => !point)) return;
  ctx.beginPath();
  ctx.moveTo(...points[0].slice(0, 2));
  ctx.lineTo(...points[1].slice(0, 2));
  ctx.lineTo(...points[2].slice(0, 2));
  ctx.closePath();
  if (!image) {
    ctx.fill();
    return;
  }
  const [a, b, c] = uv.map(([u, v]) => [u * image.width, v * image.height]);
  const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - a[0], c[1] - a[1]], det = u[0] * v[1] - v[0] * u[1];
  if (Math.abs(det) < 1e-9) return;
  const [p, q, r] = points;
  const x = [(q[0] - p[0]) * v[1] - (r[0] - p[0]) * u[1], (r[0] - p[0]) * u[0] - (q[0] - p[0]) * v[0]].map(value => value / det);
  const y = [(q[1] - p[1]) * v[1] - (r[1] - p[1]) * u[1], (r[1] - p[1]) * u[0] - (q[1] - p[1]) * v[0]].map(value => value / det);
  ctx.save();
  ctx.clip();
  ctx.transform(x[0], y[0], x[1], y[1], p[0] - x[0] * a[0] - x[1] * a[1], p[1] - y[0] * a[0] - y[1] * a[1]);
  ctx.drawImage(image, 0, 0);
  ctx.restore();
}

function ribbon(ctx, image, prev, next, u, v) {
  triangle(ctx, image, [prev[0], prev[1], next[0]], [[0, u], [1, u], [0, v]]);
  triangle(ctx, image, [prev[1], next[1], next[0]], [[1, u], [1, v], [0, v]]);
}

function effectWindow(node, elapsed, duration) {
  const { attributes, props } = node;
  const start = Math.max(0, Number(attributes.EmitDelay) || 0);
  const end = Number.isFinite(attributes.EmitDuration) ? start + attributes.EmitDuration : duration;
  return elapsed >= start && elapsed < end && (props.Enabled !== false || attributes.EmitDuration > 0);
}

export function createVfxRenderer(ctx, { library, playback }) {
  const pool = [], particles = [], tints = new Map();
  const textureIds = new WeakMap();
  let textureId = 0;
  function tint(image, color) {
    const rgb = color.map(value => Math.round(clamp(value, 0, 1) * 31));
    if (rgb.every(value => value === 31)) return image;
    if (!textureIds.has(image)) textureIds.set(image, ++textureId);
    const key = textureIds.get(image) + ':' + rgb.join(',');
    if (tints.has(key)) {
      const result = tints.get(key);
      tints.delete(key);
      tints.set(key, result);
      return result;
    }
    const scale = Math.min(1, 256 / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale));
    const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(width, height) : document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const surface = canvas.getContext('2d');
    surface.drawImage(image, 0, 0, canvas.width, canvas.height);
    surface.globalCompositeOperation = 'multiply';
    surface.fillStyle = cssColor(rgb.map(value => value / 31));
    surface.fillRect(0, 0, canvas.width, canvas.height);
    surface.globalCompositeOperation = 'destination-in';
    surface.drawImage(image, 0, 0, canvas.width, canvas.height);
    tints.set(key, canvas);
    if (tints.size > 32) tints.delete(tints.keys().next().value);
    return canvas;
  }
  let currentStats = {};
  function draw({ time, quality = 'hd', project, right, enabled = () => true }) {
    const start = performance.now();
    const limits = VFX_QUALITY[quality] ?? VFX_QUALITY.hd;
    const stats = { effects: 0, particles: 0, segments: 0, triangles: 0, limited: 0, unavailable: 0, milliseconds: 0 };
    currentStats = stats;
    const issues = new Set(), history = new Map(), usedResources = new Set();
    const resourceLimit = quality === 'low' ? 12 : quality === 'hd' ? 20 : 28;
    function at(effect, time) {
      const key = effect.cueId + '|' + time;
      if (!history.has(key)) history.set(key, playback.transformAt(effect, time));
      return history.get(key);
    }
    if (!limits.effects) return { ...stats, ...library.stats(), issues: [], pooled: pool.length, tintBytes: 0 };
    const issue = message => {
      if (issues.size < 24) issues.add(message);

    };
    function resource(kind, uri) {
      const key = kind + ':' + uri;
      if (!usedResources.has(key) && usedResources.size >= resourceLimit) { stats.limited++; return; }
      usedResources.add(key);
      const result = library.getResource(kind, uri);
      if (result.status === 'missing') {
        stats.unavailable++;
        issue('Unavailable ' + kind + ' ' + (result.issue || uri));
      }
      return result.value;
    }
    function screenSize(world, screen, studs) {
      const edge = project(world.map((value, i) => value + right[i] * studs));
      return edge ? Math.min(768, Math.hypot(screen[0] - edge[0], screen[1] - edge[1])) : 0;
    }
    function lineEdges(center, tangent, width) {
      const pixels = Math.hypot(tangent[0], tangent[1]) || 1;
      return [-1, 1].map(sign => [center[0] - sign * tangent[1] * width / (2 * pixels),
        center[1] + sign * tangent[0] * width / (2 * pixels)]);
    }

    function drawBeam(node, effect, texture) {
      const p = node.props, end0 = motion.compose(effect.transform, node.ends[0]), end1 = motion.compose(effect.transform, node.ends[1]);
      const a = originOf(end0), d = originOf(end1);
      const b = motion.point(end0, p.CurveSize0 || 0, 0, 0);
      const c = motion.point(end1, -(p.CurveSize1 || 0), 0, 0);
      const segments = Math.min(Math.max(1, Math.floor(p.Segments || 1)), limits.segments - stats.segments);
      if (segments <= 0) { stats.limited++; return; }
      const points = Array.from({ length: segments + 1 }, (_, i) => {
        const t = i / segments, s = 1 - t;
        const world = a.map((value, j) => s ** 3 * value + 3 * s * s * t * b[j] + 3 * s * t * t * c[j] + t ** 3 * d[j]);
        return [world, project(world)];
      });
      const length = points.slice(1).reduce((sum, item, index) => sum + distance(item[0], points[index][0]), 0);
      for (let i = 0, traveled = 0; i < segments; i++) {
        const [from, q] = points[i], [to, r] = points[i + 1], segmentLength = distance(from, to);
        if (!q || !r) { traveled += segmentLength; continue; }
        const t = i / segments, n = (i + 1) / segments;
        const width = fraction => Math.max(0, lerp([p.Width0 ?? 1], [p.Width1 ?? 1], fraction)[0]);
        const ends = index => {
          const current = points[index][1];
          const before = points[Math.max(0, index - 1)][1] ?? current;
          const after = points[Math.min(points.length - 1, index + 1)][1] ?? current;
          const fraction = index / segments;
          if (p.FaceCamera === false) {
            const up = lerp([end0[4], end0[7], end0[10]], [end1[4], end1[7], end1[10]], fraction);
            return [-1, 1].map(sign => project(points[index][0].map((axis, i) => axis + sign * up[i] * width(fraction) / 2)));
          }
          return lineEdges(current, [after[0] - before[0], after[1] - before[1]],
            screenSize(points[index][0], current, width(fraction)));
        };
        const color = sequenceAt(p.Color, (t + n) / 2, identityColor);
        ctx.globalAlpha = 1 - clamp(sequenceAt(p.Transparency, (t + n) / 2, 0), 0, 1);
        ctx.fillStyle = cssColor(color);
        const repeats = p.TextureMode?.endsWith('.Wrap') || p.TextureMode?.endsWith('.Static')
          ? length / Math.max(0.01, p.TextureLength || 1) : Math.max(1, p.TextureLength || 1);
        const phase = effect.elapsed * (p.TextureSpeed || 0);
        const raw = phase + traveled / Math.max(0.001, length) * repeats;
        const u = raw - Math.floor(raw), v = Math.min(1, u + segmentLength / Math.max(0.001, length) * repeats);
        ribbon(ctx, texture && tint(texture, color), ends(i), ends(i + 1), u, v);
        traveled += segmentLength;
        stats.segments++;
      }
    }

    function drawTrail(node, effect, texture) {
      const p = node.props, lifetime = Math.min(Math.max(0, p.Lifetime || 0), effect.elapsed);
      const count = Math.min(Math.ceil(lifetime * 30), limits.segments - stats.segments);
      if (count < 1) return;
      let last = null, length = 0;
      for (let i = 0; i <= count; i++) {
        const age = i / count * lifetime, anchor = at(effect, time - age);
        if (!anchor || (p.MaxLength > 0 && length > p.MaxLength)) break;
        let world = node.ends.map(end => originOf(motion.compose(anchor, end)));
        const center = lerp(world[0], world[1], 0.5);
        const u = clamp(age / Math.max(0.001, p.Lifetime), 0, 1), width = Math.max(0, sequenceAt(p.WidthScale, u, 1));
        world = world.map(edge => lerp(center, edge, width));
        if (last) {
          const step = distance(center, last.center);
          if (step <= (p.MinLength ?? 0)) continue;
          const color = sequenceAt(p.Color, u, identityColor);
          ctx.globalAlpha = 1 - clamp(sequenceAt(p.Transparency, u, 0), 0, 1);
          ctx.fillStyle = cssColor(color);
          const raw = length / Math.max(0.01, p.TextureLength || 1);
          const uvStart = p.TextureMode?.endsWith('.Stretch') ? last.u : raw - Math.floor(raw);
          const uvEnd = p.TextureMode?.endsWith('.Stretch') ? u : Math.min(1, uvStart + step / Math.max(0.01, p.TextureLength || 1));
          length += step;
          ribbon(ctx, texture && tint(texture, color), last.world.map(project), world.map(project), uvStart, uvEnd);
          stats.segments++;
        }
        last = { center, world, u };
      }
    }

    function drawMesh(node, effect) {
      const p = node.props;
      if (node.kind === 'SpecialMesh' && p.MeshType && !p.MeshType.endsWith('.FileMesh')) {
        issue('Unsupported SpecialMesh type ' + p.MeshType);
        return;
      }
      const material = effect.definition.source.objects.find(object => object.parentId === node.id && object.class === 'SurfaceAppearance');
      const maps = material?.properties ?? {};
      for (const field of ['NormalMap', 'MetalnessMap', 'RoughnessMap']) if (maps[field]) issue('Unsupported SurfaceAppearance.' + field);
      const mesh = resource('mesh', p.MeshId);
      if (!mesh) return;
      const uri = maps.ColorMap || p.TextureID || p.TextureId;
      const texture = uri ? resource('texture', uri) : null;
      if (uri && (!texture || !mesh.uv)) {
        if (!mesh.uv) issue('Original mesh UVs unavailable for ' + p.MeshId);
        return;
      }
      if (mesh.indices.length / 3 > limits.triangles - stats.triangles) { stats.limited++; return; }
      const transform = motion.compose(effect.transform, node.local);
      const scale = node.kind === 'SpecialMesh' ? p.Scale : p.Size;
      const points = [];
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const p0 = [mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]];
        points.push(project(motion.point(transform, ...p0.map((value, axis) => value * (scale?.[axis] ?? 1) + (p.Offset?.[axis] ?? 0)))));
      }
      const polygons = [];
      for (let n = 0; n < mesh.indices.length; n += 3) {
        const indices = [mesh.indices[n], mesh.indices[n + 1], mesh.indices[n + 2]];
        const vertices = indices.map(index => points[index]);
        if (vertices.some(vertex => !vertex)) continue;
        const [a, b, c] = vertices;
        if (p.DoubleSided !== true && (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0) continue;
        polygons.push({ indices, vertices, depth: vertices.reduce((sum, vertex) => sum + vertex[2], 0) });
      }
      polygons.sort((a, b) => b.depth - a.depth);
      const color = maps.Color ?? p.Color ?? p.VertexColor ?? identityColor;
      const image = texture && tint(texture, color);
      ctx.fillStyle = cssColor(color);
      ctx.globalAlpha = 1 - clamp(p.Transparency ?? 0, 0, 1);
      for (const polygon of polygons) triangle(ctx, image, polygon.vertices, polygon.indices.map(i => [mesh.uv?.[2 * i] ?? 0, mesh.uv?.[2 * i + 1] ?? 0]));
      stats.triangles += mesh.indices.length / 3;
    }

    const snapshot = playback.sampleAt(time);
    for (const missing of snapshot.unavailable) {
      if (!enabled(missing.cueId)) continue;
      stats.unavailable++;
      issue(missing.reason === 'missing-original' ? missing.effectId + ' · ' + library.issue(missing.effectId)
        : missing.effectId + ' · ' + missing.reason);
    }
    let candidates = 0;
    const nodeLimit = limits.effects * 64;
    ctx.save();
    for (const effect of snapshot.effects) {
      if (!enabled(effect.cueId)) continue;
      if (stats.effects >= limits.effects) { stats.limited++; continue; }
      stats.effects++;
      for (const entry of effect.definition.issues) issue(entry);
      for (const node of effect.definition.nodes) {
        if (++candidates > nodeLimit) { stats.limited++; break; }
        const p = node.props;
        ctx.globalCompositeOperation = (p.LightEmission ?? 0) >= 0.5 ? 'lighter' : 'source-over';
        if (node.kind === 'ParticleEmitter') {
          const limit = limits.particles - particles.length;
          if (limit <= 0) { stats.limited++; continue; }
          if (!p.Texture) { issue('Particle texture missing on ' + node.path); continue; }
          const texture = resource('texture', p.Texture);
          if (!texture) continue;
          const timing = emitterTiming(p, node.attributes, effect.duration);
          const seed = stableSeed((effect.seed ?? effect.cueId) + ':' + node.id);
          stats.limited += particleBirths(timing, effect.elapsed, limit, (ordinal, birth) => {
            const item = pool.pop() ?? { local: [0, 0, 0] };
            if (!evaluateParticle(p, timing, seed, ordinal, birth, effect.elapsed, item, node.volume)) {
              pool.push(item);
              return;
            }
            const anchor = p.LockedToPart ? effect.transform : at(effect, effect.start + birth);
            if (!anchor) { pool.push(item); return; }
            const world = motion.point(motion.compose(anchor, node.local), ...item.local), q = project(world);
            if (!q) { pool.push(item); return; }
            Object.assign(item, { q, pixels: screenSize(world, q, item.size), texture, additive: ctx.globalCompositeOperation === 'lighter' });
            particles.push(item);
          });
        } else if (effectWindow(node, effect.elapsed, effect.duration)) {
          if (node.kind === 'MeshPart' || node.kind === 'SpecialMesh') drawMesh(node, effect);
          else {
            const texture = p.Texture ? resource('texture', p.Texture) : null;
            if (p.Texture && !texture) continue;
            if (node.kind === 'Beam') drawBeam(node, effect, texture);
            else drawTrail(node, effect, texture);
          }
        }
      }
    }
    particles.sort((a, b) => b.q[2] - a.q[2]);
    stats.particles = particles.length;
    for (const item of particles) {
      if (item.pixels >= 0.25) {
        const image = tint(item.texture, item.color), width = item.pixels * (1 + item.squash), height = item.pixels / (1 + item.squash);
        const sx = image.width / item.grid, sy = image.height / item.grid;
        ctx.save();
        ctx.globalCompositeOperation = item.additive ? 'lighter' : 'source-over';
        ctx.globalAlpha = item.alpha;
        ctx.translate(item.q[0], item.q[1]);
        ctx.rotate(item.rotation);
        ctx.drawImage(image, (item.flipbook % item.grid) * sx, Math.floor(item.flipbook / item.grid) * sy, sx, sy,
          -width / 2, -height / 2, width, height);
        ctx.restore();
      }
    }
    ctx.restore();
    for (const item of particles) {
      item.texture = null;
      pool.push(item);
    }
    particles.length = 0;
    stats.milliseconds = performance.now() - start;
    return { ...stats, ...library.stats(), issues: [...issues], pooled: pool.length,
      tintBytes: [...tints.values()].reduce((sum, value) => sum + value.width * value.height * 4, 0) };
  }
  return { draw, stats: () => currentStats };
}
