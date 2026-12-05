import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { gzipSync, gunzipSync } from 'node:zlib';
import { coveragePage, createCoverage, readCoverageInputs } from './coverage.mjs';

const repository = fileURLToPath(new URL('../..', import.meta.url));
const referenceDir = new URL('../motion-library/', import.meta.url);
const validId = value => typeof value === 'string' && /^[1-9]\d{0,15}$/.test(value);
const textList = value => Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string' && item.length);
const unique = array => [...new Set(array)];
const r6Prefix = 'HumanoidRootPart/Torso';
const r6Paths = new Set(['HumanoidRootPart', r6Prefix, ...['Head', 'Left Arm', 'Right Arm', 'Left Leg', 'Right Leg'].map(part => r6Prefix + '/' + part)]);
const ballNode = /^(?:ball|ballx)(?:\.\d+)?$/i;
const cameraNode = /^(?:camera|campart|fovpart)$/i;
const priorities = /^(?:Enum\.AnimationPriority\.)?(?:Core|Idle|Movement|Action[234]?)$/;
const easings = /^(?:Enum\.PoseEasingStyle\.)?(?:Linear|Constant|Cubic|CubicV2)$/;
const directions = /^(?:Enum\.PoseEasingDirection\.)?(?:In|Out|InOut)$/;

function requireValue(condition, message) {
  if (!condition) throw Error(message);
}

export function inspectClip(clip, { id = clip?.id, legacy = false, names = clip?.names } = {}) {
  const asset = clip?.asset;
  const oldAssetId = legacy && /^https?:\/\/(?:www\.)?roblox\.com\/asset\/\?id=([1-9]\d{0,15})$/i.exec(asset)?.[1];
  const assetMatches = asset === 'rbxassetid://' + id || legacy && (asset === undefined || oldAssetId === id);
  requireValue(validId(id) && clip?.id === id && assetMatches, 'Asset ID mismatch');
  requireValue(textList(names) && typeof clip.loop === 'boolean' && priorities.test(clip.priority), 'Invalid clip metadata');
  requireValue(Number.isFinite(clip.duration) && clip.duration >= 0 && Array.isArray(clip.frames) && clip.frames.length, 'Invalid timeline');
  const channels = new Map();
  const styles = new Set();
  let time = -1;
  let markers = 0;
  for (const frame of clip.frames) {
    requireValue(Number.isFinite(frame?.time) && frame.time >= 0 && frame.time > time && frame.time <= clip.duration, 'Invalid keyframe time or order');
    requireValue(typeof frame.name === 'string' && Array.isArray(frame.markers) && Array.isArray(frame.poses), 'Invalid keyframe');
    time = frame.time;
    markers += frame.markers.length;
    for (const marker of frame.markers) {
      requireValue(typeof marker?.name === 'string' && typeof marker.value === 'string', 'Invalid marker');
    }
    const seen = new Set();
    function inspect(poses, parent) {
      for (const pose of poses) {
        requireValue(typeof pose?.name === 'string' && pose.name && Array.isArray(pose.children), 'Invalid pose hierarchy');
        requireValue(Array.isArray(pose.cframe) && pose.cframe.length === 12 && pose.cframe.every(Number.isFinite), 'Invalid pose CFrame');
        requireValue(Number.isFinite(pose.weight) && pose.weight >= 0 && pose.weight <= 1, 'Invalid pose weight');
        requireValue(easings.test(pose.easingStyle) && directions.test(pose.easingDirection), 'Unsupported pose easing');
        styles.add(pose.easingStyle.split('.').at(-1));
        const path = [...parent, pose.name];
        const key = JSON.stringify(path);
        requireValue(!seen.has(key), 'Duplicate pose path in one keyframe');
        seen.add(key);
        channels.set(key, { path, active: Boolean(pose.weight) || channels.get(key)?.active });
        inspect(pose.children, path);
      }
    }
    inspect(frame.poses, []);
  }
  requireValue(time === clip.duration && channels.size, 'Duration or pose hierarchy does not match the timeline');

  const tracks = [...channels.values()];
  const r6 = tracks.some(({ path, active }) => active && path.length > 1 && r6Paths.has(path.join('/')));
  const ball = tracks.some(({ path }) => path.some(name => ballNode.test(name)));
  // Some legacy camera rigs use only RootPart/Torso and an explicit camera alias.
  const torsoCamera = tracks.every(({ path }) => path.join('/') === 'RootPart' || path.join('/') === 'RootPart/Torso')
    && names.some(name => /cam(?:era)?$/i.test(name));
  const camera = torsoCamera || tracks.some(({ path }) => path.some(name => cameraNode.test(name)));
  const custom = r6 && tracks.some(({ path }) => !r6Paths.has(path.join('/'))
    && !path.some(name => ballNode.test(name) || cameraNode.test(name)));
  const rigs = [r6 && 'r6', ball && 'ball', camera && 'camera', custom && 'custom'].filter(Boolean);
  if (!rigs.length) rigs.push('custom');
  return { id, names, rig: r6 ? 'r6' : camera ? 'camera' : ball ? 'ball' : 'custom', rigs,
    duration: clip.duration, loop: clip.loop, priority: clip.priority, frames: clip.frames.length,
    tracks: channels.size, markers, easing: [...styles] };
}

function legacyClips() {
  const parts = readdirSync(referenceDir).filter(name => /^part-\d+\.txt$/.test(name));
  const json = parts.map((_, index) => readFileSync(new URL('part-' + index + '.txt', referenceDir), 'utf8')).join('');
  return JSON.parse(json).clips;
}

const toJson = data => JSON.stringify(data, (_, value) => Object.is(value, -0) ? JSON.rawJSON('-0') : value);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function timelineDigest(clip) {
  const enumName = value => value.split('.').at(-1);
  const pose = item => [item.name, item.cframe, item.weight, enumName(item.easingStyle),
    enumName(item.easingDirection), item.children.map(pose)];
  return digest(toJson([clip.duration, clip.loop, enumName(clip.priority), clip.frames.map(frame =>
    [frame.time, frame.name, frame.markers.map(marker => [marker.name, marker.value]), frame.poses.map(pose)])]));
}

function readResearch(file, placeId) {
  const bytes = readFileSync(file);
  const data = JSON.parse(bytes);
  const clips = Array.isArray(data.clips) ? data.clips : Object.values(data.clips ?? {});
  const version = data.version ?? data.schema_version;
  const place = data.placeId ?? data.snapshot?.placeId;
  requireValue(version === 1 && data.complete === true && clips.length && (place === undefined || String(place) === String(placeId)),
    'Expected a completed motion research export from the same place');
  return { clips, source: { file: basename(file), sha256: digest(bytes), placeVersion: data.placeVersion ?? data.snapshot?.placeVersion ?? null } };
}

function inside(path, root) {
  const child = relative(root, path);
  return child === '' || (!isAbsolute(child) && !/^\.\.(?:\/|$)/.test(child));
}

export function readPack(directory) {
  const manifest = JSON.parse(readFileSync(join(directory, 'catalogue.json'), 'utf8'));
  requireValue(manifest.version === 1 && Array.isArray(manifest.items), 'Unsupported animation pack');
  return manifest;
}

export async function prepareLibrary(source, output, { research = [], coverage } = {}) {
  source = realpathSync(source);
  const destination = resolve(output);
  const parent = realpathSync(dirname(destination));
  const target = join(parent, basename(destination));
  const sourceLibrary = basename(dirname(source)) === 'Library' ? dirname(source) : source;
  requireValue(!inside(target, sourceLibrary) && !inside(target, repository), 'Choose a pack path outside the source Library and repository.');
  requireValue(!statSync(target, { throwIfNoEntry: false }), 'Pack path exists. Choose a new directory.');
  const catalogue = JSON.parse(readFileSync(join(source, 'animation_catalogue.json'), 'utf8'));
  const progress = JSON.parse(readFileSync(join(source, 'progress.json'), 'utf8'));
  const root = join(source, 'animations');
  const files = readdirSync(root, { withFileTypes: true }).filter(entry => entry.name.endsWith('.json'));
  requireValue(catalogue.complete === true && progress.complete === true && Array.isArray(catalogue.items) && Array.isArray(progress.unavailable), 'Incomplete export');
  const declared = new Map();
  for (const item of catalogue.items) {
    requireValue(validId(item?.id) && item.asset === 'rbxassetid://' + item.id && textList(item.names) && !declared.has(item.id), 'Invalid or duplicate catalogue entry');
    declared.set(item.id, item);
  }
  const missing = new Map();
  for (const row of progress.unavailable) {
    requireValue(declared.has(row?.id) && typeof row.reason === 'string' && !missing.has(row.id), 'Invalid or duplicate unavailable entry');
    missing.set(row.id, row.reason);
  }
  requireValue(files.length === progress.success + progress.existing && files.length + missing.size === declared.size
    && progress.total === declared.size && progress.processed === declared.size, 'Catalogue, progress and files do not reconcile');

  const stage = await mkdtemp(join(parent, '.blr-animation-'));
  const items = new Map();
  const researchSources = [];
  const conflicts = [];
  const chosenDigests = new Map();
  let originalBytes = 0;
  let compressedBytes = 0;
  try {
    await mkdir(join(stage, 'clips'), { mode: 0o700 });
    async function store(bytes, metadata, sourceType) {
      const packed = gzipSync(bytes);
      requireValue(gunzipSync(packed).equals(bytes), 'Lossless round trip failed for ' + metadata.id);
      await writeFile(join(stage, 'clips', metadata.id + '.json.gz'), packed, { mode: 0o600 });
      return { ...metadata, source: sourceType, bytes: bytes.length, packedBytes: packed.length,
        sha256: digest(bytes) };
    }
    for (const entry of files) {
      const id = entry.name.slice(0, -5);
      try {
        requireValue(entry.isFile() && declared.has(id) && !missing.has(id), 'Unexpected animation file');
        const bytes = readFileSync(join(root, entry.name));
        const clip = JSON.parse(bytes);
        const metadata = inspectClip(clip, { id });
        const aliases = declared.get(id).names;
        requireValue(aliases.length === clip.names.length && aliases.every(alias => clip.names.includes(alias)), 'Catalogue and clip names differ');
        const item = await store(bytes, metadata, 'v481');
        items.set(id, item);
        originalBytes += item.bytes;
        compressedBytes += item.packedBytes;
      } catch (cause) {
        throw Error(entry.name + ': ' + cause.message, { cause });
      }
    }
    for (const [id, reason] of missing) {
      items.set(id, { id, names: declared.get(id).names, rig: null, rigs: [], source: null, exportIssue: reason });
    }
    const references = legacyClips();
    const referenceById = new Map(references.map(clip => [clip.id, clip]));
    for (const file of research) {
      let input;
      try {
        input = readResearch(file, catalogue.placeId);
      } catch (error) {
        throw Error(basename(file) + ': ' + error.message, { cause: error });
      }
      const { source, clips } = input;
      const sourceIndex = researchSources.length;
      const audit = { ...source, selected: 0, matched: 0, ignoredV481: 0, rejected: [] };
      researchSources.push(audit);
      for (const clip of clips) {
        const id = clip?.id;
        const current = items.get(id);
        let metadata, bytes;
        try {
          const names = unique([...(declared.get(id)?.names ?? []),
            ...(textList(clip?.names) ? clip.names : []), ...(referenceById.get(id)?.names ?? [])]);
          metadata = inspectClip(clip, { legacy: true, names: names.length ? names : ['Asset ' + id] });
          bytes = Buffer.from(toJson(clip));
          requireValue(isDeepStrictEqual(JSON.parse(bytes), clip), 'Research payload did not round trip');
        } catch (error) {
          audit.rejected.push({ id: validId(id) ? id : null, issue: error.message });
          continue;
        }
        if (current?.source === 'v481') {
          audit.ignoredV481++;
          continue;
        }
        const signature = timelineDigest(clip);
        if (current?.source === 'research') {
          if (signature === chosenDigests.get(id)) {
            audit.matched++;
          } else {
            conflicts.push({ id, selectedSource: current.researchSource, alternateSource: sourceIndex });
          }
          current.names = unique([...current.names, ...metadata.names]);
          continue;
        }
        const entry = await store(bytes, metadata, 'research');
        chosenDigests.set(id, signature);
        items.set(id, { ...current, ...entry, researchSource: sourceIndex });
        audit.selected++;
      }
    }
    const storedReferences = new Set();
    for (const clip of references) {
      const metadata = inspectClip(clip, { legacy: true });
      requireValue(!storedReferences.has(clip.id), 'Duplicate existing reference ' + clip.id);
      storedReferences.add(clip.id);
      const current = items.get(clip.id);
      if (current?.source) {
        current.legacyReference = true;
        continue;
      }
      const entry = await store(Buffer.from(toJson(clip)), metadata, 'legacy');
      const names = unique([...(current?.names ?? []), ...entry.names]);
      items.set(clip.id, { ...current, ...entry, names, legacyReference: true });
    }

    const counts = { r6: 0, camera: 0, ball: 0, custom: 0 };
    for (const item of items.values()) if (item.source === 'v481') counts[item.rig]++;
    const sorted = [...items.values()].sort((a, b) => a.id.localeCompare(b.id));
    const summary = { exported: files.length, exportUnavailable: missing.size, references: references.length,
      recoveredResearch: sorted.filter(item => item.source === 'research' && item.exportIssue).length,
      addedResearch: sorted.filter(item => item.source === 'research' && !declared.has(item.id) && !referenceById.has(item.id)).length,
      unavailable: sorted.filter(item => !item.source).length, counts, originalBytes, compressedBytes };
    const manifest = { version: 1, placeVersion: catalogue.placeVersion, summary,
      items: sorted, research: researchSources, conflicts, coverage: Boolean(coverage) };
    if (coverage) {
      const report = createCoverage({ ...readCoverageInputs(coverage), items: sorted });
      await writeFile(join(stage, 'coverage.json'), JSON.stringify(report), { mode: 0o600 });
      await writeFile(join(stage, 'coverage.html'), coveragePage(report), { mode: 0o600 });
    }
    await writeFile(join(stage, 'catalogue.json'), JSON.stringify(manifest), { mode: 0o600 });
    await rename(stage, target);
    return summary;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { positionals: [source, pack], values } = parseArgs({ allowPositionals: true,
      options: { research: { type: 'string', multiple: true }, coverage: { type: 'string' } } });
    if (!source || !pack) throw Error('Usage: node replays/animation-preview/library.mjs <versioned-library-dir> <new-private-pack-dir> [--research <file>]... [--coverage <research-database-dir>]');
    console.log(JSON.stringify(await prepareLibrary(source, pack, values), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
