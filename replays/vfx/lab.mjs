import { createAnimationTimeline } from '../animation-preview/playback.mjs';

const prefix = '/visual-lab/assets/';
const localPath = path => typeof path === 'string' && /^[\w.-]+$/.test(path) && path !== '..' && path !== '.';

export async function loadVisualLab() {
  if (location.hostname !== '127.0.0.1') throw Error('The visual lab needs the loopback server.');
  const get = async name => {
    const response = await fetch(prefix + name, { credentials: 'omit' });
    if (!response.ok) throw Error('Local lab file unavailable: ' + name);
    return response.json();
  };
  const config = await get('scene');
  const [recording, animations, vfx] = await Promise.all([get('recording'), get('animation-catalogue'), get('vfx-catalogue')]);
  return { config, recording, animations, vfx,
    async clip(id, limit) {
      if (!/^[1-9]\d{0,15}$/.test(id)) throw Error('Invalid animation asset ID');
      return localBlob('animation/' + id, limit);
    },
    resource: (path, limit) => localBlob('vfx/' + path, limit),
    audio: createAudioTransport(config.audio ?? []) };
}

async function localBlob(path, limit) {
  const response = await fetch(prefix + path, { credentials: 'omit' });
  if (!response.ok || Number(response.headers.get('content-length')) > limit) throw Error('Local resource unavailable or too large.');
  const data = await response.blob();
  if (data.size > limit) throw Error('Local resource exceeds its size limit.');
  return data;
}

function createAudioTransport(cues) {
  const timeline = createAnimationTimeline({ cues });
  let enabled = false, current = null, audio = null, wasPlaying = false;
  function stop() {
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    current = audio = null;
    wasPlaying = false;
  }
  return {
    enable(value) {
      enabled = value;
      if (!enabled) stop();
    },
    sync(time, playing, speed) {
      const cue = enabled && timeline.cuesAt(time, 'sfx').find(entry => localPath(entry.file));
      if (!cue) { if (audio) stop(); return; }
      if (current !== cue) {
        stop();
        current = cue;
        audio = new Audio(prefix + 'audio/' + cue.file);
        audio.preload = 'auto';
        audio.volume = Math.max(0, Math.min(1, cue.volume ?? 1));
      }
      const offset = time - cue.time;
      if (audio.readyState >= 1 && Math.abs(audio.currentTime - offset) > (playing ? 0.12 : 0.008)) audio.currentTime = offset;
      if (audio.playbackRate !== speed) audio.playbackRate = speed;
      if (!playing && wasPlaying) audio.pause();
      if (playing && !wasPlaying) audio.play().catch(() => {});
      wasPlaying = playing;
    },
    stop
  };
}

export function inspectionTimeline(start, duration, effectId, actorId) {
  return createAnimationTimeline({ cues: [{ kind: 'vfx', id: 'inspection', time: start, duration,
    effectId, anchor: { target: 'actor', actorId, part: 'HumanoidRootPart' } }] });
}
