// Cache compiled clips, with in-flight requests deduplicated by asset ID.
export function createClipCache(load, { maxBytes = 24 * 1024 * 1024, maxClips = 8 } = {}) {
  const ready = new Map();
  const pending = new Map();
  let bytes = 0;
  function peek(id) {
    if (ready.has(id)) {
      const entry = ready.get(id);
      ready.delete(id);
      ready.set(id, entry);
      return entry.clip;
    }
  }
  function get(id, size) {
    const cached = peek(id);
    if (cached !== undefined) return Promise.resolve(cached);
    if (pending.has(id)) return pending.get(id);
    const request = Promise.resolve().then(() => load(id)).then(clip => {
      ready.set(id, { clip, size });
      bytes += size;
      // Keep the last clip available even when a single export exceeds the budget.
      while (ready.size > 1 && (bytes > maxBytes || ready.size > maxClips)) {
        const oldest = ready.keys().next().value;
        bytes -= ready.get(oldest).size;
        ready.delete(oldest);
      }
      return clip;
    }).finally(() => pending.delete(id));
    pending.set(id, request);
    return request;
  }
  get.peek = peek;
  return get;
}
