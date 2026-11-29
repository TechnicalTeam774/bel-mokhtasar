import { esc, icon } from '../ui.js';
import { TYPES, itemsOf } from '../exercises.js';

const ICONS = { gap: 'template', structure: 'practice', correct: 'check', shorten: 'cross', speak: 'mic' };

export default {
  root: true,
  title: (ctx) => ctx.t('tab_practice'),
  mount(el, ctx) {
    const { t, store } = ctx;
    const by = store.progress.byType;
    el.innerHTML = `
      <p class="lead">${esc(t('practice_lead'))}</p>
      <ul class="type-list">
        ${TYPES.map((type) => {
          const s = by[type] || { done: 0, best: 0 };
          return `<li>
            <button class="type-card" type="button" data-type="${type}" data-testid="type-${type}">
              <span class="type-ic">${icon(ICONS[type], 24)}</span>
              <span class="type-text">
                <span class="type-name">${esc(t(`type_${type}`))}</span>
                <span class="type-desc">${esc(t(`type_${type}_desc`))}</span>
                <span class="type-meta">${esc(t('type_meta', { n: itemsOf(type).length, done: s.done, best: s.best }))}</span>
              </span>
              <span class="type-go">${icon('back', 20)}</span>
            </button>
          </li>`;
        }).join('')}
      </ul>
      <button class="card coach-cta" type="button" data-act="coach">
        <span class="cta-ic">${icon('wand', 26)}</span>
        <span><span class="card-main">${esc(t('coach_cta_title'))}</span><span class="card-meta">${esc(t('coach_cta_sub'))}</span></span>
      </button>
    `;
    el.addEventListener('click', (e) => {
      const card = e.target.closest('[data-type]');
      if (card) ctx.nav.go('player', { type: card.dataset.type, size: 5 });
      if (e.target.closest('[data-act="coach"]')) ctx.nav.go('coach');
    });
  },
};
