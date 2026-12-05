import { chmod, copyFile, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const repository = fileURLToPath(new URL('../..', import.meta.url));
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const inside = (path, root) => {
  const tail = relative(root, path);
  return tail === '' || !isAbsolute(tail) && tail !== '..' && !tail.startsWith('..' + sep);
};
const drawable = new Set(['ParticleEmitter', 'Beam', 'Trail', 'MeshPart', 'SpecialMesh']);

export async function prepareVfxPack(source, output, { roots, resources } = {}) {
  source = await realpath(source);
  const destination = resolve(output), parent = await realpath(dirname(destination));
  const target = join(parent, basename(destination));
  if (inside(target, dirname(source)) || inside(target, repository)) throw Error('Choose a new directory outside the source library and repository.');
  if (await stat(target).catch(() => null)) throw Error('The output directory already exists.');
  const index = await readJson(join(source, 'manifest.json'));
  const parts = (await readdir(source)).filter(name => /^part_\d+\.json$/.test(name)).sort();
  if (index.complete !== true || !Array.isArray(index.parts) ||
      parts.length !== index.parts.length || parts.some(name => !index.parts.includes('vfx/' + name))) {
    throw Error('VFX source manifest and parts do not reconcile.');
  }
  const objects = new Map(), byParent = new Map();
  for (const name of parts) {
    const chunk = await readJson(join(source, name));
    if (chunk.version !== 1 || !Array.isArray(chunk.objects)) throw Error('Unsupported VFX part ' + name);
    for (const object of chunk.objects) {
      if (objects.has(object.id)) throw Error('Duplicate VFX source object ID');
      objects.set(object.id, object);
      if (!byParent.has(object.parentId)) byParent.set(object.parentId, []);
      byParent.get(object.parentId).push(object);
    }
  }
  if (objects.size !== index.objects) throw Error('VFX object count does not reconcile.');
  // Use exact documented root paths. If supplied with a folder root, index its direct children separately.
  const rules = await readJson(roots);
  if (!Array.isArray(rules) || rules.length > 100) throw Error('Expected a private VFX root selection JSON array.');
  const selected = new Map();
  for (const rule of rules) {
    const found = [...objects.values()].filter(object => object.path === rule.path);
    if (found.length !== 1) throw Error('VFX root is missing or ambiguous: ' + rule.path);
    for (const object of rule.children ? byParent.get(found[0].id) ?? [] : found) {
      const id = rule.id ?? object.path;
      if (selected.has(id)) throw Error('Duplicate VFX effect ID ' + id);
      selected.set(id, { object, origin: rule.origin });
    }
  }
  const stage = await mkdtemp(join(parent, '.vfx-pack-'));
  try {
    await mkdir(join(stage, 'effects'), { mode: 0o700 });
    await mkdir(join(stage, 'assets'), { mode: 0o700 });
    const manifest = { version: 1, effects: [], resources: [], omitted: [] };
    for (const [id, { object, origin }] of selected) {
      const descendants = [object];
      for (let i = 0; i < descendants.length && descendants.length <= 5000; i++) {
        descendants.push(...(byParent.get(descendants[i].id) ?? []));
      }
      if (descendants.length > 5000 || !descendants.some(node => drawable.has(node.class))) {
        manifest.omitted.push({ id, issue: descendants.length > 5000 ? 'Template exceeds object limit' : 'No drawable objects' });
        continue;
      }
      const path = 'effects/' + object.id + '.json';
      const payload = JSON.stringify({ rootId: object.id, origin, objects: descendants });
      if (Buffer.byteLength(payload) > 7 * 1024 * 1024) {
        manifest.omitted.push({ id, issue: 'Template exceeds byte limit' });
        continue;
      }
      manifest.effects.push({ id, path, name: object.name });
      await writeFile(join(stage, path), payload, { mode: 0o600 });
    }
    const rows = resources ? await readJson(resources) : [];
    if (!Array.isArray(rows) || rows.length > 8000) throw Error('Expected a private list of authorized resource mappings.');
    const keys = new Set();
    for (const resource of rows) {
      const { uri, file, kind } = resource;
      const key = kind + ':' + uri;
      if (!uri || !isAbsolute(file) || keys.has(key) ||
          !(kind === 'texture' && /\.(png|webp|jpe?g)$/i.test(file) || kind === 'mesh' && /\.json$/i.test(file))) {
        throw Error('Invalid or duplicate private VFX resource mapping.');
      }
      keys.add(key);
      const path = 'assets/' + manifest.resources.length + '-' + kind + (/\.png$/i.test(file) ? '.png' : /\.webp$/i.test(file) ? '.webp' : kind === 'mesh' ? '.json' : '.jpg');
      await copyFile(file, join(stage, path));
      await chmod(join(stage, path), 0o600);
      manifest.resources.push({ uri, kind, path });
    }
    await writeFile(join(stage, 'vfx-catalogue.json'), JSON.stringify(manifest), { mode: 0o600 });
    await rename(stage, target);
    return { effects: manifest.effects.length, resources: manifest.resources.length, omitted: manifest.omitted.length };
  } finally {
    await rm(stage, { force: true, recursive: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { positionals: [source, target], values } = parseArgs({ allowPositionals: true,
      options: { roots: { type: 'string' }, resources: { type: 'string' } } });
    if (!source || !target || !values.roots) throw Error('Usage: node replays/vfx/prepare.mjs <export-vfx-folder> <new-private-output> --roots <private-selection.json> [--resources <private-map.json>]');
    console.log(await prepareVfxPack(source, target, values));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
