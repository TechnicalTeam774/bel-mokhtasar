// Small DOM helpers shared by the views: escaping, icons, toast, dialogs, the
// bottom-sheet picker and relative times. Anything typed by the person or
// returned by Claude goes through esc() before it becomes markup.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const PATHS = {
  plus: 'M12 5v14M5 12h14',
  library: 'M5 4h4v16H5zM11 4h4v16h-4zM16.6 5.2l3-.8 3.2 15-3 .8z',
  brain: 'M9.5 4.5A2.5 2.5 0 0 0 7 7a3 3 0 0 0-2.5 4.6A3 3 0 0 0 6 17a3 3 0 0 0 3.5 2.5V4.5zM14.5 4.5A2.5 2.5 0 0 1 17 7a3 3 0 0 1 2.5 4.6A3 3 0 0 1 18 17a3 3 0 0 1-3.5 2.5V4.5z',
  settings: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7.4-2.5a7.4 7.4 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4z',
  back: 'M9 6l6 6-6 6',
  forward: 'M5 12h14M13 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm6-3a6 6 0 0 1-12 0M12 18v3',
  stop: 'M7 7h10v10H7z',
  send: 'M12 19V5M6 11l6-6 6 6',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  copy: 'M9 9h10v12H9zM5 15V3h10',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  cross: 'M6 6l12 12M18 6 6 18',
  spark: 'M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  wand: 'M4 20 15 9M14 4v3M19 9h-3M17.5 5.5l-2 2M6 6l1 1M20 14l-1-1',
  history: 'M12 21a9 9 0 1 0-9-9M3 4v5h5M12 7v5l3 2',
  bookmark: 'M6 4h12v17l-6-4-6 4z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z',
  key: 'M14.5 9.5a4 4 0 1 1-2.6-3.7L20 6v3h-2v2h-2v2h-1.6',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
  template: 'M4 5h16M4 10h10M4 15h16M4 20h7',
  bubble: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  robot: 'M7 9h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM12 5v4M9.5 14h.01M14.5 14h.01',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01',
  video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3',
  code: 'M9 8l-4 4 4 4M15 8l4 4-4 4',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01',
};

const FILLED = new Set(['stop', 'bolt', 'spark', 'star']);
const HEAVY = new Set(['more']);

export function icon(name, size = 22) {
  const d = PATHS[name] || '';
  const paint = FILLED.has(name)
    ? 'fill="currentColor" stroke="none"'
    : `fill="none" stroke="currentColor" stroke-width="${HEAVY.has(name) ? 3.2 : 1.9}" stroke-linecap="round" stroke-linejoin="round"`;
  return `<svg class="ic ic-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" ${paint}/></svg>`;
}

export const TYPE_ICONS = { auto: 'wand', standard: 'bubble', research: 'search', writing: 'edit', planning: 'list', agent: 'robot', image: 'image', video: 'video', code: 'code', automation: 'bolt' };

let toastTimer = null;
export function toast(message, { kind = 'info', ms = 2800 } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.dataset.kind = kind;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// Opens a modal in #modal-root; the hardware back button and a tap outside close it.
function openModal(html, { onAct, focus = '[data-act]' } = {}) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = html;
    root.classList.add('open');
    const close = (v) => {
      root.classList.remove('open');
      root.innerHTML = '';
      document.removeEventListener('bm:back', onBack);
      root.removeEventListener('click', onClick);
      resolve(v);
    };
    const onBack = (e) => {
      e.preventDefault();
      close(null);
    };
    const onClick = (e) => {
      const act = e.target.closest('[data-act]');
      if (act && !act.disabled) onAct(act, close);
    };
    document.addEventListener('bm:back', onBack);
    root.addEventListener('click', onClick);
    const f = root.querySelector(focus);
    if (f) f.focus({ preventScroll: true });
  });
}

// In-app confirmation; the WebView's own confirm() would block the page.
export async function confirmDialog({ title, body = '', ok, cancel, danger = false }) {
  const html = `<div class="scrim" data-act="cancel"></div>
    <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t">
      <h2 id="dlg-t">${esc(title)}</h2>
      ${body ? `<p>${esc(body)}</p>` : ''}
      <div class="dialog-actions">
        <button class="btn ghost" data-act="cancel" type="button">${esc(cancel)}</button>
        <button class="btn ${danger ? 'danger' : 'primary'}" data-act="ok" type="button">${esc(ok)}</button>
      </div>
    </div>`;
  const v = await openModal(html, { onAct: (act, close) => close(act.dataset.act === 'ok'), focus: '[data-act="ok"]' });
  return v === true;
}

// A list to choose from, sliding up from the bottom. Resolves to the chosen
// value, or null when closed.
export function pickSheet({ title, options, value = null, testid = 'sheet' }) {
  const html = `<div class="scrim" data-act="cancel"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t" data-testid="${esc(testid)}">
      <div class="sheet-grip" aria-hidden="true"></div>
      <h2 id="sheet-t">${esc(title)}</h2>
      <div class="sheet-list" role="listbox">
        ${options.map((o) => `<button type="button" class="sheet-opt${o.danger ? ' danger-text' : ''}" role="option" aria-selected="${o.value === value}" data-act="pick" data-value="${esc(o.value)}" ${o.disabled ? 'disabled' : ''}>
          ${o.icon ? `<span class="sheet-ic">${icon(o.icon, 20)}</span>` : ''}
          <span class="sheet-text"><b>${esc(o.label)}</b>${o.desc ? `<small>${esc(o.desc)}</small>` : ''}</span>
          ${o.note ? `<span class="sheet-note">${esc(o.note)}</span>` : ''}
          ${o.value === value ? `<span class="sheet-check">${icon('check', 18)}</span>` : ''}
        </button>`).join('')}
      </div>
    </div>`;
  return openModal(html, {
    onAct: (act, close) => close(act.dataset.act === 'pick' ? act.dataset.value : null),
    focus: '.sheet-opt[aria-selected="true"], .sheet-opt',
  });
}

export function isDialogOpen() {
  const root = document.getElementById('modal-root');
  return Boolean(root && root.classList.contains('open'));
}

export function autoGrow(el, max = 0) {
  if (!el) return;
  el.style.height = 'auto';
  const h = el.scrollHeight + 2;
  el.style.height = `${max ? Math.min(h, max) : h}px`;
  el.style.overflowY = max && h > max ? 'auto' : 'hidden';
}

export function relTime(iso, t, now = Date.now()) {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return '';
  const min = Math.max(0, Math.round((now - then) / 60000));
  if (min < 1) return t('time_now');
  if (min < 60) return t('time_min', { n: min });
  const h = Math.round(min / 60);
  if (h < 24) return t('time_hour', { n: h });
  const d = Math.round(h / 24);
  if (d === 1) return t('time_yesterday');
  if (d < 30) return t('time_day', { n: d });
  return new Date(then).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
}
