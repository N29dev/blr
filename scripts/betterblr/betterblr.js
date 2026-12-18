(() => {
  'use strict';
  const mode = document.getElementById('reduction-switch');
  const descriptions = {
    0: 'Original effects. No reduction.',
    50: 'Balanced: half particle and mesh burst density.',
    100: 'Maximum reduction: particles and mesh bursts suppressed; native beam, trail, screen and spin effects reduced.'
  };
  let reduction = 0;
  mode.addEventListener('click', () => {
    reduction = (reduction + 50) % 150;
    mode.dataset.mode = String(reduction);
    mode.setAttribute('aria-label', 'Cutscene FX Reduction: ' + reduction + ' percent; click to change');
    document.getElementById('reduction-value').textContent = reduction + '%';
    document.getElementById('reduction-description').textContent = descriptions[reduction];
  });
  const cache = new Map();
  async function getSource(path) {
    if (!cache.has(path)) {
      cache.set(path, fetch(path).then(response => {
        if (!response.ok) throw new Error('Source unavailable');
        return response.text();
      }).catch(error => { cache.delete(path); throw error; }));
    }
    return cache.get(path);
  }
  const status = document.getElementById('copy-status');
  let timer;
  function announce(message) {
    clearTimeout(timer);
    status.textContent = message;
    status.hidden = false;
    timer = setTimeout(() => { status.hidden = true; }, 3200);
  }
  document.querySelectorAll('[data-copy], [data-file]').forEach(button => {
    button.addEventListener('click', async () => {
      try {
        const content = button.dataset.copy
          ? document.getElementById(button.dataset.copy).textContent
          : await getSource(button.dataset.file);
        await navigator.clipboard.writeText(content);
        announce('Source copied.');
      } catch {
        announce('Copy unavailable. Open the source or download the file.');
      }
    });
  });
  document.querySelectorAll('details[data-source]').forEach(details => {
    details.addEventListener('toggle', async () => {
      if (!details.open || details.dataset.loaded === '1') return;
      const code = details.querySelector('code');
      code.textContent = 'Loading source…';
      try {
        code.textContent = await getSource(details.dataset.source);
        details.dataset.loaded = '1';
      } catch {
        code.textContent = 'Unable to load source. Use the download link to review the file.';
      }
    });
  });

  // Build a standard, uncompressed ZIP of the original native proposals.
  // Fetches the same files shown in the guide; no third-party dependency.
  const kitFiles = [
    'README.md', 'CutsceneVFXPolicy.lua', 'ReductionSwitch.lua',
    'TeamPresentation.lua', 'PerformanceStats.lua', 'PresentationQoL.lua',
    'TeamChat.lua', 'PassAwareness.lua', 'CreatorPreviewOptions.lua',
    'TrainingViews.lua'
  ];
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const value of bytes) {
      crc ^= value;
      for (let bit = 0; bit < 8; bit++)
        crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
  function zipStore(entries) {
    const encoder = new TextEncoder(), chunks = [], directory = [];
    let offset = 0, directoryLength = 0;
    for (const [filename, source] of entries) {
      const name = encoder.encode(filename), body = encoder.encode(source);
      const crc = crc32(body);
      const local = new Uint8Array(30 + name.length);
      const l = new DataView(local.buffer);
      l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true);
      l.setUint16(6, 0x800, true); l.setUint16(12, 33, true);
      l.setUint32(14, crc, true); l.setUint32(18, body.length, true);
      l.setUint32(22, body.length, true); l.setUint16(26, name.length, true);
      local.set(name, 30);
      const central = new Uint8Array(46 + name.length);
      const c = new DataView(central.buffer);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
      c.setUint16(6, 20, true); c.setUint16(8, 0x800, true);
      c.setUint16(14, 33, true); c.setUint32(16, crc, true);
      c.setUint32(20, body.length, true); c.setUint32(24, body.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.set(name, 46);
      chunks.push(local, body); directory.push(central);
      offset += local.length + body.length; directoryLength += central.length;
    }
    const eocd = new Uint8Array(22), e = new DataView(eocd.buffer);
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, entries.length, true); e.setUint16(10, entries.length, true);
    e.setUint32(12, directoryLength, true); e.setUint32(16, offset, true);
    return new Blob([...chunks, ...directory, eocd], {type:'application/zip'});
  }
  const kitButton = document.getElementById('download-kit');
  if (kitButton) kitButton.addEventListener('click', async () => {
    kitButton.disabled = true;
    const oldText = kitButton.textContent;
    kitButton.textContent = 'Preparing native kit…';
    try {
      const entries = await Promise.all(kitFiles.map(async name => [
        'BetterBLR-native/' + name, await getSource('native/' + name)
      ]));
      const url = URL.createObjectURL(zipStore(entries));
      const a = document.createElement('a');
      a.href = url; a.download = 'BetterBLR-native-kit-v0.2.27.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      announce('Native integration kit ready.');
    } catch {
      announce('Kit unavailable. Download the individual modules below.');
    } finally {
      kitButton.disabled = false;
      kitButton.textContent = oldText;
    }
  });
})();
