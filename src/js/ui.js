// Small DOM helpers shared by the views: escaping, icons, toast, dialogs, score ring.
// Anything typed by the person or returned by Claude goes through esc() before it
// becomes markup.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const PATHS = {
  home: 'M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  practice: 'M5 4h10l4 4v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm9 1v4h4M8 13h8M8 17h5',
  progress: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  settings: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7.4-2.5a7.4 7.4 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4z',
  back: 'M9 6l6 6-6 6',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm6-3a6 6 0 0 1-12 0M12 18v3',
  stop: 'M7 7h10v10H7z',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  copy: 'M9 9h10v12H9zM5 15V3h10',
  spark: 'M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  cross: 'M6 6l12 12M18 6 6 18',
  flame: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.4-4.6.3 1.6 1.1 2.6 2.1 2.6 0-3-1.6-5 .5-8z',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  wand: 'M4 20 15 9M14 4v3M19 9h-3M17.5 5.5l-2 2M6 6l1 1M20 14l-1-1',
  template: 'M4 5h16M4 10h10M4 15h16M4 20h7',
  play: 'M8 5v14l11-7z',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  key: 'M14.5 9.5a4 4 0 1 1-2.6-3.7L20 6v3h-2v2h-2v2h-1.6',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
};

export function icon(name, size = 22) {
  const d = PATHS[name] || '';
  const filled = name === 'stop' || name === 'play' || name === 'bolt' || name === 'flame' || name === 'spark';
  return `<svg class="ic ic-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" ${filled ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"'}/></svg>`;
}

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

// In-app confirmation; the WebView's own confirm() would block the page.
export function confirmDialog({ title, body = '', ok, cancel, danger = false }) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="scrim" data-act="cancel"></div>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t">
        <h2 id="dlg-t">${esc(title)}</h2>
        ${body ? `<p>${esc(body)}</p>` : ''}
        <div class="dialog-actions">
          <button class="btn ghost" data-act="cancel" type="button">${esc(cancel)}</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" data-act="ok" type="button">${esc(ok)}</button>
        </div>
      </div>`;
    root.classList.add('open');
    const close = (v) => {
      root.classList.remove('open');
      root.innerHTML = '';
      document.removeEventListener('bm:back', onBack);
      resolve(v);
    };
    const onBack = (e) => {
      e.preventDefault();
      close(false);
    };
    document.addEventListener('bm:back', onBack);
    root.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (act) close(act.dataset.act === 'ok');
    });
    root.querySelector('[data-act="ok"]').focus();
  });
}

export function isDialogOpen() {
  const root = document.getElementById('modal-root');
  return Boolean(root && root.classList.contains('open'));
}

export function scoreBand(score) {
  if (score >= 80) return 'good';
  if (score >= 55) return 'ok';
  return 'low';
}

export function scoreRing(score, size = 92) {
  const s = Math.max(0, Math.min(100, Math.round(score || 0)));
  const r = 40;
  const c = 2 * Math.PI * r;
  return `<div class="ring ring-${scoreBand(s)}" style="width:${size}px;height:${size}px" role="img" aria-label="${s}/100">
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="50" cy="50" r="${r}" class="ring-track"/>
      <circle cx="50" cy="50" r="${r}" class="ring-val" stroke-dasharray="${((s / 100) * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/>
    </svg>
    <span class="ring-num">${s}</span>
  </div>`;
}

export function bar(value, label = '') {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));
  return `<div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" aria-label="${esc(label)}"><span style="width:${v}%"></span></div>`;
}

export function autoGrow(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + 2}px`;
}
