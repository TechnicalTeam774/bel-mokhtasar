import { esc, icon } from '../ui.js';

const STEPS = [
  { ic: 'wand', title: 'ob1_title', body: 'ob1_body' },
  { ic: 'template', title: 'ob2_title', body: 'ob2_body' },
  { ic: 'spark', title: 'ob3_title', body: 'ob3_body' },
];

export default {
  root: false,
  bare: true,
  title: (ctx) => ctx.t('app_name'),
  mount(el, ctx) {
    const { t } = ctx;
    let i = 0;
    const finish = async () => {
      await ctx.store.setSettings({ onboarded: true });
      ctx.nav.go('home');
    };
    function render() {
      const s = STEPS[i];
      el.innerHTML = `<section class="onboard">
        <div class="ob-art">${icon(s.ic, 56)}</div>
        <h1>${esc(t(s.title))}</h1>
        <p>${esc(t(s.body))}</p>
        <div class="dots" aria-hidden="true">${STEPS.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
        <div class="ob-actions">
          <button class="btn primary block" type="button" data-act="next">${esc(i === STEPS.length - 1 ? t('ob_start') : t('next'))}</button>
          ${i < STEPS.length - 1 ? `<button class="btn link" type="button" data-act="skip">${esc(t('ob_skip'))}</button>` : ''}
        </div>
      </section>`;
    }
    el.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'skip') finish();
      if (act.dataset.act === 'next') {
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
