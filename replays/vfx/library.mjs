import '../motion.js';

const motion = globalThis.ReplayMotion;
const identity = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const classes = new Set(['ParticleEmitter', 'Beam', 'Trail', 'MeshPart', 'SpecialMesh']);
const holders = new Set(['Folder', 'Model', 'Part', 'Attachment', 'Bone', 'Configuration']);
const validTransform = cf => Array.isArray(cf) && cf.length === 12 && cf.every(Number.isFinite);
const maxDefinitions = 24;
export const localPackPath = path => typeof path === 'string' &&
  /^(?:effects|assets)\/[\w.-]+$/.test(path) && !path.endsWith('/..') && !path.endsWith('/.');

export function compileVfxDefinition(definition) {
  if (!Array.isArray(definition?.objects) || definition.objects.length > 5000) throw Error('Invalid VFX object list');
  const objects = new Map(definition.objects.map(object => [object.id, object]));
  const root = objects.get(definition.rootId);
  if (!root || objects.size !== definition.objects.length) throw Error('Invalid VFX root or duplicate object ID');
  const issueSet = new Set();
  const issue = text => { if (issueSet.size < 120) issueSet.add(text); };
  const rootFrame = definition.origin ?? root.properties?.CFrame
    ?? objects.get(root.properties?.PrimaryPart?.id)?.properties?.CFrame;
  const origin = validTransform(rootFrame) ? motion.inverse(rootFrame) : null;
  const relative = new Map([[root.id, identity]]);
  const visiting = new Set();
  function getTransform(id) {
    if (relative.has(id)) return relative.get(id);
    const object = objects.get(id);
    if (!object || visiting.has(id)) return null;
    visiting.add(id);
    const cf = object.properties?.CFrame;
    let result;
    if (object.class === 'Attachment' || object.class === 'Bone') {
      const parent = getTransform(object.parentId);
      result = parent && validTransform(cf) ? motion.compose(parent, cf) : null;
    } else if (validTransform(cf)) {
      result = origin && motion.compose(origin, cf);
    } else {
      result = getTransform(object.parentId);
    }
    visiting.delete(id);
    relative.set(id, result);
    return result;
  }

  const nodes = [];
  for (const object of definition.objects) {
    const { id, path, class: kind } = object;
    if (!classes.has(kind)) {
      if (!holders.has(kind)) issue('Unsupported object class ' + kind);
      continue;
    }
    const props = object.properties ?? {}, attributes = object.attributes ?? {};
    const parent = objects.get(object.parentId);
    const parentIsAttachment = parent?.class === 'Attachment' || parent?.class === 'Bone';
    const local = getTransform(id);
    if (!local) {
      issue('Unresolved transform for ' + path);
      continue;
    }
    let ends;
    if (kind === 'Beam' || kind === 'Trail') {
      ends = [getTransform(props.Attachment0?.id), getTransform(props.Attachment1?.id)];
      if (ends.some(end => !end)) {
        issue('Unresolved endpoints for ' + path);
        continue;
      }
    }
    if (kind === 'ParticleEmitter') {
      for (const property of ['VelocityInheritance', 'LightInfluence', 'ZOffset']) {
        if (props[property]) issue('ParticleEmitter.' + property);
      }
      if (props.Orientation && !props.Orientation.endsWith('.FacingCamera')) {
        issue('Unsupported ParticleEmitter.Orientation ' + props.Orientation);
        continue;
      }
      if (!parentIsAttachment && props.Shape && !/\.(?:Box|Sphere|Cylinder|Disc)$/.test(props.Shape)) {
        issue('Unsupported ParticleEmitter.Shape ' + props.Shape);
        continue;
      }
      if (!parentIsAttachment && props.ShapeInOut && !props.ShapeInOut.endsWith('.Outward')) {
        issue('Unsupported ParticleEmitter.ShapeInOut ' + props.ShapeInOut);
        continue;
      }
      if (attributes.TimeScale_Curve && attributes.TimeScale_Curve !== 'Linear' && !String(attributes.TimeScale_Curve).endsWith('.Linear')) {
        issue('Unsupported TimeScale_Curve ' + attributes.TimeScale_Curve);
        continue;
      }
    }
    if (kind === 'Beam' || kind === 'Trail') {
      for (const property of ['LightInfluence', 'ZOffset']) if (props[property]) issue(kind + '.' + property);
      if (kind === 'Trail' && props.FaceCamera) issue('Trail.FaceCamera');
    }
    if (kind === 'MeshPart' || kind === 'SpecialMesh') {
      if (props.MaterialVariant || props.Reflectance) issue(kind + ' material effects');
    }
    nodes.push({ id, kind, path, props, attributes, local, ends, parentSize: parent?.properties?.Size,
      volume: parentIsAttachment ? null : parent?.properties?.Size });
  }
  if (!nodes.length) issue('No renderable objects in template');
  return { source: definition, nodes, issues: [...issueSet] };
}

const limits = { definition: 7 * 1024 * 1024, texture: 6 * 1024 * 1024, mesh: 6 * 1024 * 1024 };
const maxTexturePixels = 8388608;

function decodeMesh(data) {
  const { positions, indices, uv } = data ?? {};
  if (!Array.isArray(positions) || !positions.length || positions.length > 180000 || positions.length % 3 ||
    !positions.every(Number.isFinite) || !Array.isArray(indices) || !indices.length || indices.length > 180000 ||
    indices.length % 3 || indices.some(index => !Number.isInteger(index) || index < 0 || index >= positions.length / 3) ||
    (uv !== undefined && (!Array.isArray(uv) || uv.length !== positions.length * 2 / 3 || !uv.every(Number.isFinite)))) {
    throw Error('Invalid indexed source mesh');
  }
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices),
    uv: uv && Float32Array.from(uv), bytes: (positions.length + indices.length + (uv?.length ?? 0)) * 4 };
}

export function createVfxLibrary({ manifest, read, onChange = () => {} }) {
  if (manifest?.version !== 1 || !Array.isArray(manifest.effects) || !Array.isArray(manifest.resources) ||
      manifest.effects.length > 2000 || manifest.resources.length > 8000) throw Error('Invalid private VFX catalogue');
  const entries = new Map();
  for (const effect of manifest.effects) {
    if (typeof effect?.id !== 'string' || !effect.id || entries.has(effect.id) ||
        !localPackPath(effect.path) || !effect.path.startsWith('effects/')) throw Error('Invalid VFX effect index');
    entries.set(effect.id, effect.path);
  }
  const resources = new Map();
  for (const item of manifest.resources) {
    if (typeof item?.uri !== 'string' || !['texture', 'mesh'].includes(item.kind) || !localPackPath(item.path) ||
        !item.path.startsWith('assets/')) throw Error('Invalid VFX resource index');
    resources.set(item.kind + ':' + item.uri, item.path);
  }
  const definitions = new Map(), assets = new Map(), pending = new Set(), failed = new Map();
  let bytes = 0;
  const maxBytes = 48 * 1024 * 1024;

  function request(key, loader, accept) {
    if (pending.has(key) || failed.has(key) || pending.size >= 4) return;
    pending.add(key);
    Promise.resolve().then(loader).then(accept).catch(error => {
      if (failed.size < 1000) failed.set(key, String(error.message));
    }).finally(() => { pending.delete(key); onChange(); });
  }

  async function blobFor(path, kind) {
    const data = await read(path, limits[kind]);
    if (!(data instanceof Blob) || data.size > limits[kind]) throw Error('VFX resource exceeds its size limit');
    return data;
  }

  function getEffect(id) {
    if (definitions.has(id)) {
      const value = definitions.get(id);
      definitions.delete(id);
      definitions.set(id, value);
      return value;
    }
    const path = entries.get(id);
    if (!path) return null;
    request('effect:' + id, async () => compileVfxDefinition(JSON.parse(await (await blobFor(path, 'definition')).text())), compiled => {
      definitions.set(id, { id, definition: compiled });
      if (definitions.size > maxDefinitions) definitions.delete(definitions.keys().next().value);
    });
    return null;
  }

  function getResource(kind, uri) {
    const key = kind + ':' + uri, ready = assets.get(key);
    if (ready) {
      assets.delete(key);
      assets.set(key, ready);
      return { status: 'ready', value: ready.value };
    }
    const path = resources.get(key);
    if (!path || failed.has(key)) return { status: 'missing', issue: failed.get(key) ?? uri };
    request(key, async () => {
      const source = await blobFor(path, kind);
      if (kind === 'mesh') {
        const { bytes, ...value } = decodeMesh(JSON.parse(await source.text()));
        return { value, bytes };
      }
      const value = await createImageBitmap(source);
      if (value.width * value.height > maxTexturePixels) {
        value.close();
        throw Error('Texture exceeds decoded pixel limit');
      }
      return { value, bytes: value.width * value.height * 4 };
    }, item => {
      bytes += item.bytes;
      assets.set(key, item);
      while (bytes > maxBytes || assets.size > 32) {
        const earliest = assets.keys().next().value, evicted = assets.get(earliest);
        evicted.value.close?.();
        bytes -= evicted.bytes;
        assets.delete(earliest);
      }
    });
    return { status: 'loading' };
  }
  return {
    count: entries.size, effectIds: [...entries.keys()], getEffect, getResource,
    issue: id => failed.get('effect:' + id) ?? (entries.has(id) ? 'Loading original template' : 'Original template is unavailable'),
    stats: () => ({ definitions: definitions.size, assets: assets.size, bytes, pending: pending.size })
  };
}

export async function openVfxFolder(files, onChange) {
  const root = files.find(file => /^[^/]+\/vfx-catalogue\.json$/.test(file.webkitRelativePath));
  if (!root || root.size > 3 * 1024 * 1024) throw Error('Choose the prepared private VFX pack folder.');
  const prefix = root.webkitRelativePath.split('/')[0] + '/';
  const entries = new Map(files.filter(file => file.webkitRelativePath.startsWith(prefix))
    .map(file => [file.webkitRelativePath.slice(prefix.length), file]));
  return createVfxLibrary({ manifest: JSON.parse(await root.text()), onChange, read(path, limit) {
    const file = entries.get(path);
    if (!file || file.size > limit) throw Error('Local resource unavailable or too large');
    return file;
  } });
}
