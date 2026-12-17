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
})();
