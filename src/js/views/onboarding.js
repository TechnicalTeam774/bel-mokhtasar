// First-run introduction in three steps; the last one offers to add an API key.

import { esc, icon } from '../ui.js';

const STEPS = [
  { ic: 'bubble', title: 'ob1_title', body: 'ob1_body' },
  { ic: 'wand', title: 'ob2_title', body: 'ob2_body' },
  { ic: 'spark', title: 'ob3_title', body: 'ob3_body' },
];

export default {
  root: false,
  bare: true,
  title: (ctx) => ctx.t('app_name'),
  mount(el, ctx) {
    const { t } = ctx;
    let i = 0;
    const finish = async (then = 'home', params = {}) => {
      await ctx.store.setSettings({ onboarded: true });
      ctx.nav.go(then, params);
    };
    function render() {
      const s = STEPS[i];
      const last = i === STEPS.length - 1;
      el.innerHTML = `<section class="onboard" data-testid="onboarding">
        <div class="ob-art">${icon(s.ic, 56)}</div>
        <h1>${esc(t(s.title))}</h1>
        <p>${esc(t(s.body))}</p>
        <div class="dots" aria-hidden="true">${STEPS.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
        <div class="ob-actions">
          <button class="btn primary block" type="button" data-act="next">${esc(last ? t('ob_start') : t('ob_next'))}</button>
          ${last && !ctx.store.getApiKey() ? `<button class="btn ghost block" type="button" data-act="key">${icon('key', 18)} ${esc(t('ob_key'))}</button>` : ''}
          ${!last ? `<button class="btn link" type="button" data-act="skip">${esc(t('ob_skip'))}</button>` : ''}
        </div>
      </section>`;
    }
    el.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'skip') finish();
      else if (a === 'key') finish('settings', { focus: 'claude' });
      else if (a === 'next') {
        if (i < STEPS.length - 1) {
          i += 1;
          render();
        } else finish();
      }
    });
    render();
    return {
      back() {
        if (i > 0) {
          i -= 1;
          render();
          return true;
        }
        ctx.store.setSettings({ onboarded: true });
        return false;
      },
    };
  },
};
