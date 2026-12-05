import { createClipCache } from './cache.mjs';
import { createAnimationTimeline, createPlaybackClock } from './playback.mjs';

const $ = id => document.getElementById(id);
const motion = globalThis.ReplayMotion;
const labels = { r6: 'R6 character', ball: 'Ball', camera: 'Camera', custom: 'Custom rig' };
const featured = [
  ['Side Step Dribble', 'SideStepDribble'],
  ['Trap Shot', 'TrapShot'],
  ['Kaiser Impact', 'KaiserImpact'],
  ['Zero Reset Turn', 'ZeroResetTurnAnim']
];
const digits = new Intl.NumberFormat();
const shortName = name => name.split('.').at(-1).replace(/([a-z0-9])([A-Z])/g, '$1 $2');
const searchKey = value => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const summaryOf = item => item.source ? item.rigs.map(rig => labels[rig]).join(' + ') : 'Unavailable';
const sourceLabels = { v481: 'v481 export', research: 'Research recovery', legacy: 'Existing reference' };
const timeLabel = time => time.toFixed(3) + ' s';
const canvas = $('stage');
const compareCanvas = $('compare-stage');
const clock = createPlaybackClock();
const now = () => performance.now() / 1000;
let entries = [];
let current = null;
let primary = null;
let secondary = null;
let selection = 0;
let blendSelection = 0;
let secondaryItem = null;
let timeline = createAnimationTimeline();
let playbackFrame = 0;
let visible = 60;
let trackFrame = null;
let compareTrackKey = null;
let compareFrame = null;

async function json(path) {
  const response = await fetch(path, { credentials: 'omit' });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.json();
}

const load = createClipCache(async id => {
  const clip = await json('/api/clips/' + id);
  if (clip.id !== id) throw Error('Unexpected asset ID');
  return motion.compileSequence(clip);
});

function setStatus(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value;
}

function selectButton(item, title = item.label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.asset = item.id;
  button.textContent = title;
  button.setAttribute('aria-pressed', String(item === current));
  button.onclick = () => choose(item);
  return button;
}

function results() {
  const query = searchKey($('search').value.replace(/^rbxassetid:\/\//i, ''));
  const rig = $('rig-filter').value;
  const found = entries.filter(item => (!query || item.search.includes(query))
    && (!rig || (rig === 'missing' ? !item.source : item.rigs.includes(rig))));
  $('results-count').textContent = digits.format(found.length) + (found.length === 1 ? ' animation' : ' animations');
  $('results').replaceChildren(...found.slice(0, visible).map(item => {
    const row = document.createElement('li');
    const button = selectButton(item);
    const hint = document.createElement('small');
    hint.textContent = summaryOf(item) + ' · ' + item.id;
    button.append(hint);
    row.append(button);
    return row;
  }));
  $('more').hidden = found.length <= visible;
}

function pause() {
  clock.pause(now());
  cancelAnimationFrame(playbackFrame);
  $('play').textContent = 'Play';
}

const comparing = () => $('mode').value === 'compare';

function planTimeline() {
  const compare = comparing();
  const mix = Number($('mix').value);
  const tracks = primary ? [{ id: 'primary', target: 'main', sequence: primary, hold: true, loop: false,
    weight: !compare && secondary ? 1 - mix : 1 }] : [];
  if (secondary) tracks.push({ id: 'secondary', target: compare ? 'compare' : 'main', sequence: secondary,
    hold: true, loop: false, weight: compare ? 1 : mix });
  timeline = createAnimationTimeline({ tracks });
  $('comparison').hidden = $('clip-times').hidden = !compare;
}

function updateDuration() {
  const duration = Math.max(primary?.clip.duration ?? 0, secondary?.clip.duration ?? 0);
  for (const control of [$('seek'), $('seconds')]) {
    control.disabled = !primary;
    control.max = String(duration);
  }
  for (const id of ['play', 'loop', 'speed']) $(id).disabled = !duration;
  $('duration').textContent = primary ? '/ ' + timeLabel(duration) : '';
  clock.configure({ duration, loop: $('loop').checked, rate: Number($('speed').value) }, now());
  planTimeline();
  syncFrame(clock.read(now()).time);
}

function syncFrame(time) {
  $('seek').value = String(time);
  if (document.activeElement !== $('seconds')) $('seconds').value = String(time);
  render(time);
}

function seek(time) {
  syncFrame(clock.seek(time, now()).time);
}

function defaultTrack(sequence, rig) {
  const active = [...sequence.tracks].filter(([, track]) => track.active);
  const preferred = active.find(([, track]) => ({
    r6: track.path.join('/') === 'HumanoidRootPart/Torso',
    ball: /^ballx?(?:\.\d+)?$/i.test(track.path.at(-1)),
    camera: /^(?:camera|campart)$/i.test(track.path.at(-1))
  })[rig]);
  return preferred?.[0] ?? active[0]?.[0] ?? sequence.tracks.keys().next().value;
}

function trackBounds(track) {
  if (!track) return null;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const { cf } of track.keys) {
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis], cf[axis]);
      max[axis] = Math.max(max[axis], cf[axis]);
    }
  }
  const center = min.map((value, axis) => (value + max[axis]) / 2);
  const size = Math.max(1, Math.hypot(...max.map((value, axis) => value - min[axis])));
  return { center, size };
}

function setTrack() {
  trackFrame = trackBounds(primary?.tracks.get($('track').value));
  render();
}

function setSecondaryOptions() {
  const compare = comparing();
  const previous = $('blend').value;
  const options = entries.filter(entry => entry.id !== current?.id && entry.source && (compare || entry.rig === current?.rig))
    .map(entry => new Option(entry.label + ' · ' + entry.id, entry.id));
  $('blend').replaceChildren(new Option('None', ''), ...options);
  if (options.some(option => option.value === previous)) $('blend').value = previous;
  $('blend').disabled = !primary || !options.length;
  $('secondary-label').textContent = compare ? 'Compare with' : 'Blend with';
  $('mix-controls').hidden = compare;
}

function markerList() {
  const list = $('markers');
  list.replaceChildren();
  if (!primary) return;
  if (!primary.markers.length) {
    const row = document.createElement('li');
    row.textContent = 'No exported markers.';
    list.append(row);
  }
  for (const { time: at, name, value, frame } of primary.markers) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = timeLabel(at) + ' · ' + name;
    button.onclick = () => {
      pause();
      seek(at);
    };
    row.append(button, document.createTextNode([value, frame].filter(Boolean).map(text => ' · ' + text).join('')));
    list.append(row);
  }
}

async function choose(item) {
  const revision = ++selection;
  blendSelection++;
  pause();
  current = item;
  primary = secondary = secondaryItem = null;
  clock.seek(0, now());
  trackFrame = null;
  const title = item.label;
  setStatus('selection', title);
  setStatus('metadata', [item.id, summaryOf(item), ...(item.source ? [
    sourceLabels[item.source], digits.format(item.frames) + ' keyframes', item.priority.split('.').at(-1) + ' priority'
  ] : [])].join(' · '));
  setStatus('blend-status', '');
  setStatus('clip-status', item.source ? 'Loading animation…' : item.exportIssue || 'No keyframes available.');
  $('blend').replaceChildren(new Option('None', ''));
  $('track').replaceChildren();
  for (const id of ['blend', 'track', 'track-view', 'mix', 'loop', 'mode', 'speed']) $(id).disabled = true;
  $('track-view').checked = false;
  document.querySelectorAll('[data-asset]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.asset === item.id)));
  markerList();
  updateDuration();
  if (!item.source) return;

  try {
    const sequence = await load(item.id, item.bytes);
    if (revision !== selection) return;
    primary = sequence;
    setStatus('clip-status', item.exportIssue ? sourceLabels[item.source] + ' for this asset ID fills a v481 export gap.' : '');
    $('loop').checked = sequence.clip.loop;
    $('loop').disabled = sequence.clip.duration === 0;
    const options = [...sequence.tracks].map(([key, track]) => new Option(track.path.join(' / '), key));
    $('track').append(...options);
    $('track').value = defaultTrack(sequence, item.rig) ?? '';
    $('track').disabled = !options.length;
    $('track-view').checked = item.rig !== 'r6';
    $('track-view').disabled = item.rig !== 'r6';
    $('mode').disabled = false;
    setSecondaryOptions();
    setTrack();
    markerList();
    updateDuration();
  } catch (error) {
    if (revision === selection) setStatus('clip-status', 'Could not load animation. Select it to retry. ' + error.message);
  }
}

async function chooseSecondary() {
  const revision = ++blendSelection;
  const item = entries.find(entry => entry.id === $('blend').value);
  const compare = comparing();
  secondary = secondaryItem = null;
  $('mix').disabled = true;
  updateDuration();
  setStatus('blend-status', item ? 'Loading second animation…' : '');
  if (!item) return;
  try {
    const sequence = await load(item.id, item.bytes);
    if (revision !== blendSelection) return;
    const shared = [...primary.tracks].some(([key, track]) => track.active && sequence.tracks.get(key)?.active);
    if (!compare && !shared) throw Error('These animations share no active pose channels.');
    secondary = sequence;
    secondaryItem = item;
    compareTrackKey = defaultTrack(sequence, item.rig);
    compareFrame = trackBounds(sequence.tracks.get(compareTrackKey));
    $('mix').disabled = compare;
    setStatus('blend-status', compare ? 'Both previews follow the same time in seconds.' : 'Both clips sample the same time. Pose channels blend by priority.');
    updateDuration();
  } catch (error) {
    if (revision !== blendSelection) return;
    $('blend').value = '';
    setStatus('blend-status', error.message);
  }
}

function drawLine(context, from, to, stroke, width = 1) {
  context.strokeStyle = stroke;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(from[0], from[1]);
  context.lineTo(to[0], to[1]);
  context.stroke();
}

function drawPolygon(context, points, fill, outline, width) {
  context.fillStyle = fill;
  context.strokeStyle = outline;
  context.lineWidth = width;
  context.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index) context.lineTo(x, y);
    else context.moveTo(x, y);
  }
  context.closePath();
  context.fill();
  context.stroke();
}

function drawStage(canvas, caption, item, channelView, bounds, pose, track, ready) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const context = canvas.getContext('2d'), pixels = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * pixels) || canvas.height !== Math.round(height * pixels)) {
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
  }
  context.setTransform(pixels, 0, 0, pixels, 0, 0);
  context.clearRect(0, 0, width, height);
  if (!item) {
    setStatus(caption, ready);
    return;
  }
  const { center, size } = channelView && bounds ? bounds : { center: [0, 0, 0], size: 9 };
  const scale = Math.min(width, height) * 0.84 / size;
  const view = ([x, y, z]) => {
    x -= center[0]; y -= center[1]; z -= center[2];
    return [0.866 * x - 0.5 * z, 0.94 * y - 0.171 * x - 0.296 * z, -0.47 * x - 0.342 * y - 0.814 * z];
  };
  const project = point => {
    const [x, y] = view(point);
    return [width / 2 + x * scale, height * 0.48 - y * scale];
  };
  if (!channelView) {
    for (let i = -5; i <= 5; i++) {
      drawLine(context, project([-5, -3, i]), project([5, -3, i]), '#283a45');
      drawLine(context, project([i, -3, -5]), project([i, -3, 5]), '#283a45');
    }
    ReplayAvatars.drawRig({ actor: { cf: [0, 0, 0, 0, 0] }, team: '#76e4a9',
      view, pose: motion.r6Pose(pose), poly: (points, ...args) => drawPolygon(context, points.map(project), ...args) });
    setStatus(caption, 'Standard R6 preview');
    return;
  }
  const cf = track?.cf;
  if (cf) {
    const origin = project(cf), length = size / 6;
    drawLine(context, origin, project(motion.point(cf, length, 0, 0)), '#ff9292', 2);
    drawLine(context, origin, project(motion.point(cf, 0, length, 0)), '#86f4ba', 2);
    drawLine(context, origin, project(motion.point(cf, 0, 0, length)), '#8abcf8', 2);
    context.fillStyle = '#f0f9ff';
    context.beginPath();
    context.arc(origin[0], origin[1], item.rig === 'ball' ? 8 : 4, 0, Math.PI * 2);
    context.fill();
  }
  setStatus(caption, labels[item.rig] + ' · local channel transform');
}

function render(time = clock.read(now()).time) {
  const { tracks, poses } = timeline.sampleAt(time);
  const [main, second] = tracks;
  const inspect = $('track').value;
  const compare = comparing();
  const sample = secondary && !compare ? poses.get('main') : main?.sample;
  const track = sample?.get(inspect);
  drawStage(canvas, 'stage-caption', main ? current : null, $('track-view').checked, trackFrame, sample, track, '');
  if (compare) {
    drawStage(compareCanvas, 'compare-caption', secondaryItem, secondaryItem?.rig !== 'r6', compareFrame,
      second?.sample, second?.sample.get(compareTrackKey), 'Choose a second animation');
    const caption = (item, state, sequence) => item && state
      ? item.label + ' · ' + timeLabel(state.localTime) + ' / ' + timeLabel(sequence.clip.duration) : '';
    setStatus('primary-time', caption(current, main, primary));
    setStatus('secondary-time', caption(secondaryItem, second, secondary));
  }
  if ($('transform').closest('details').open) {
    const key = main?.sample.get(inspect)?.key;
    const source = key ? 'Key at ' + String(key.time) + ' s · ' + key.style + ' / ' + key.direction + ' · weight ' + key.weight : '';
    setStatus('transform', track ? [source, ...[0, 3, 6, 9].map(offset =>
      track.cf.slice(offset, offset + 3).map(String).join('  '))].filter(Boolean).join('\n') : '');
  }
}

function tick(ms) {
  const state = clock.read(ms / 1000);
  syncFrame(state.time);
  if (state.playing) playbackFrame = requestAnimationFrame(tick);
  else pause();
}

$('play').onclick = () => {
  if (clock.read(now()).playing) {
    pause();
  } else {
    syncFrame(clock.play(now()).time);
    $('play').textContent = 'Pause';
    playbackFrame = requestAnimationFrame(tick);
  }
};
$('seek').oninput = () => {
  pause();
  seek($('seek').valueAsNumber);
};
$('seconds').onchange = () => {
  pause();
  if (Number.isFinite($('seconds').valueAsNumber)) seek($('seconds').valueAsNumber);
  $('seconds').value = String(clock.read(now()).time);
};
$('mode').onchange = () => {
  setSecondaryOptions();
  chooseSecondary();
};
$('blend').onchange = chooseSecondary;
$('speed').onchange = () => syncFrame(clock.configure({ rate: Number($('speed').value) }, now()).time);
$('loop').onchange = () => syncFrame(clock.configure({ loop: $('loop').checked }, now()).time);
$('mix').oninput = () => {
  $('weight').textContent = Math.round(Number($('mix').value) * 100) + '%';
  planTimeline();
  render();
};
$('track').onchange = setTrack;
$('track-view').onchange = () => render();
$('transform').closest('details').ontoggle = () => render();
$('search').oninput = $('rig-filter').onchange = () => {
  visible = 60;
  $('results').scrollTop = 0;
  results();
};
$('more').onclick = () => {
  visible += 60;
  results();
};
const resize = new ResizeObserver(() => render());
resize.observe(canvas);
resize.observe(compareCanvas);

try {
  const manifest = await json('/api/catalogue');
  entries = manifest.items.map(item => ({
    ...item,
    label: featured.find(([, alias]) => item.names.some(name => name.split('.').at(-1) === alias))?.[0] ?? shortName(item.names[0]),
    search: item.names.map(searchKey).concat(item.id).join(' ')
  })).sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
  const { exported, recoveredResearch, unavailable, exportUnavailable } = manifest.summary;
  const inventory = ['v' + manifest.placeVersion, digits.format(exported) + ' exported'];
  if (recoveredResearch) inventory.push(recoveredResearch + ' recovered from research');
  inventory.push(unavailable === undefined ? exportUnavailable + ' export gaps' : unavailable + ' unavailable');
  setStatus('library-status', inventory.join(' · '));
  $('coverage-link').hidden = !manifest.coverage;
  const picks = featured.flatMap(([label, alias]) => {
    const match = entries.find(item => item.names.some(name => name.split('.').at(-1) === alias));
    return match ? [selectButton(match, label)] : [];
  });
  $('featured').append(...picks);
  results();
  const requested = new URLSearchParams(location.search).get('asset');
  const open = entries.find(item => item.id === requested);
  if (open) choose(open);
} catch (error) {
  setStatus('library-status', 'Could not load the local catalogue. Start the preview server with a prepared pack.');
}
