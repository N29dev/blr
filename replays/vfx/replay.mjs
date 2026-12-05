import { createVfxPlayback, resolveReplayAnchor } from '../visual-timeline.mjs';
import { createVfxRenderer } from './renderer.mjs';
export { openVfxFolder, createVfxLibrary } from './library.mjs';

export function createReplayVfx(library) {
  let scene = null, target = null, renderer = null, last = null;
  const disabled = new Set();
  const playback = createVfxPlayback({
    timeline: { cuesAt: (time, kind) => scene?.timeline?.cuesAt(time, kind) ?? [] },
    resolveEffect: id => library.getEffect(id),
    resolveAnchor: (anchor, time) => {
      const anchors = scene.anchors(time);
      return anchors ? resolveReplayAnchor(anchor, anchors) : null;
    }
  });
  return {
    library, disabled,
    draw(options) {
      if (target !== options.ctx) {
        target = options.ctx;
        renderer = createVfxRenderer(target, { library, playback });
      }
      scene = options;
      last = renderer.draw({ ...options, enabled: id => !disabled.has(id) });
      return last;
    },
    get stats() { return last; },
    reset() {
      disabled.clear();
      scene = null;
      renderer = null;
      target = null;
      last = null;
    }
  };
}
