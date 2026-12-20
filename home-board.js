// Homepage-only progressive enhancements:
// 1. Keep the Latest Patch Dispatch synced with wiki/announcement-data.mjs.
// 2. Focus the hero search bar with "/" when not typing in a field.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatUtcDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return iso || '';
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${Number(m[3])}, ${m[1]}` : iso;
}

async function syncLatestPatch() {
  const host = document.getElementById('latest-patch');
  if (!host) return;
  try {
    const mod = await import('/wiki/announcement-data.mjs');
    const latest = mod?.default?.rows?.[0];
    if (!Array.isArray(latest) || latest.length < 7) return;
    const [date, , title, , , , summary] = latest;
    const timeEl = host.querySelector('time');
    const titleEl = host.querySelector('.hb-patch-title');
    const summaryEl = host.querySelector('.hb-patch-summary');
    const formatted = formatUtcDate(date);
    if (timeEl && date) {
      timeEl.setAttribute('datetime', date);
      timeEl.textContent = formatted;
    }
    if (titleEl && title) titleEl.textContent = title;
    if (summaryEl && summary) summaryEl.textContent = summary;
    const telemetryDate = document.querySelector('[data-hb-patch-date]');
    if (telemetryDate && formatted) {
      telemetryDate.textContent = formatted.replace(/,\s*\d{4}$/, '');
    }
  } catch {
    // Keep the static HTML fallback when offline or blocked.
  }
}

document.addEventListener('keydown', (event) => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  const input = document.getElementById('kb-search');
  if (!input) return;
  event.preventDefault();
  event.stopPropagation();
  requestAnimationFrame(() => {
    input.focus();
    input.select();
  });
}, { capture: true });

syncLatestPatch();
