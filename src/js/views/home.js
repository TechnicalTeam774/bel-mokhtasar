import { esc, icon, bar } from '../ui.js';
import { dailyPick } from '../exercises.js';
import { dayKey, levelOf, liveStreak, SKILLS } from '../store.js';

export default {
  root: true,
  title: (ctx) => ctx.t('app_name'),
  mount(el, ctx) {
    const { t, store } = ctx;
    const p = store.progress;
    const goal = store.settings.dailyGoal;
    const today = p.days[dayKey()] || 0;
    const streak = liveStreak(p);
    const lvl = levelOf(p.xp);
    const daily = dailyPick(dayKey());
    const hour = new Date().getHours();
    const greet = hour < 12 ? t('greet_morning') : t('greet_evening');
    const last = p.history[0];
    const goalPct = Math.min(100, Math.round((today / goal) * 100));

    el.innerHTML = `
      <section class="hero">
        <p class="hero-greet">${esc(greet)}</p>
        <h1 class="hero-title">${esc(t('home_title'))}</h1>
        <p class="hero-sub">${esc(t('home_sub'))}</p>
        <div class="stats">
          <div class="stat"><span class="stat-ic flame">${icon('flame', 20)}</span><b data-testid="streak">${streak}</b><small>${esc(t('stat_streak'))}</small></div>
          <div class="stat"><span class="stat-ic bolt">${icon('bolt', 20)}</span><b>${lvl.level}</b><small>${esc(t('stat_level'))}</small></div>
          <div class="stat"><b data-testid="today">${today}/${goal}</b><small>${esc(t('stat_today'))}</small>${bar(goalPct, t('stat_today'))}</div>
        </div>
      </section>

      <button class="card daily" type="button" data-act="daily">
        <span class="card-kicker">${esc(t('daily_title'))}</span>
        <span class="card-main">${esc(t(`type_${daily.type}`))}</span>
        <span class="card-meta">${esc(t('daily_meta', { n: daily.size }))}</span>
        <span class="card-go">${icon('play', 18)}</span>
      </button>

      <button class="card coach-cta" type="button" data-act="coach">
        <span class="cta-ic">${icon('wand', 26)}</span>
        <span>
          <span class="card-main">${esc(t('coach_cta_title'))}</span>
          <span class="card-meta">${esc(t('coach_cta_sub'))}</span>
        </span>
      </button>

      <h2 class="section-title">${esc(t('skills_title'))}</h2>
      <div class="panel skills">
        ${SKILLS.map((s) => {
          const v = p.skills[s];
          return `<div class="skill"><span class="skill-name">${esc(t(`skill_${s}`))}</span>${bar(v.n ? v.avg : 0, t(`skill_${s}`))}<span class="skill-val">${v.n ? Math.round(v.avg) : '–'}</span></div>`;
        }).join('')}
        ${p.history.length ? '' : `<p class="muted small">${esc(t('skills_empty'))}</p>`}
      </div>

      <h2 class="section-title">${esc(t('last_title'))}</h2>
      ${last
        ? `<div class="panel last"><span>${esc(t(`type_${last.type}`))}</span><b>${last.score}/100</b><small>+${last.xp} XP</small></div>`
        : `<div class="panel empty"><p>${esc(t('last_empty'))}</p></div>`}
    `;

    el.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'daily') ctx.nav.go('player', { type: daily.type, size: daily.size, daily: true });
      if (act.dataset.act === 'coach') ctx.nav.go('coach');
    });
  },
};
