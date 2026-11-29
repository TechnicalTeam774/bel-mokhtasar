import { esc, icon, bar } from '../ui.js';
import { levelOf, liveStreak, lastDays, SKILLS, dayKey } from '../store.js';

export default {
  root: true,
  title: (ctx) => ctx.t('tab_progress'),
  mount(el, ctx) {
    const { t, store } = ctx;
    const p = store.progress;
    const lvl = levelOf(p.xp);
    const week = lastDays(p, 7);
    const max = Math.max(1, ...week.map((d) => d.count));
    const goal = store.settings.dailyGoal;
    const fmt = new Intl.DateTimeFormat(ctx.lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const dayName = new Intl.DateTimeFormat(ctx.lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'short' });

    el.innerHTML = `
      <section class="level-card">
        <div class="level-top">
          <span class="level-badge">${icon('bolt', 18)} ${esc(t('level_n', { n: lvl.level }))}</span>
          <span class="muted">${p.xp} XP</span>
        </div>
        ${bar((lvl.into / lvl.need) * 100, t('stat_level'))}
        <p class="muted small">${esc(t('level_next', { n: lvl.need - lvl.into }))}</p>
        <div class="level-stats">
          <div><b>${liveStreak(p)}</b><small>${esc(t('stat_streak'))}</small></div>
          <div><b>${p.history.length}</b><small>${esc(t('stat_attempts'))}</small></div>
          <div><b>${(p.days[dayKey()] || 0)}/${goal}</b><small>${esc(t('stat_today'))}</small></div>
        </div>
      </section>

      <h2 class="section-title">${esc(t('week_title'))}</h2>
      <div class="panel week" role="img" aria-label="${esc(t('week_title'))}">
        ${week.map((d) => `<div class="day ${d.key === dayKey() ? 'today' : ''}">
          <span class="day-n">${d.count || ''}</span>
          <span class="day-bar"><span style="height:${Math.round((d.count / max) * 100)}%" class="${d.count >= goal ? 'met' : ''}"></span></span>
          <span class="day-name">${esc(dayName.format(new Date(`${d.key}T12:00:00`)))}</span>
        </div>`).join('')}
      </div>

      <h2 class="section-title">${esc(t('skills_title'))}</h2>
      <div class="panel skills">
        ${SKILLS.map((s) => {
          const v = p.skills[s];
          return `<div class="skill"><span class="skill-name">${esc(t(`skill_${s}`))}</span>${bar(v.n ? v.avg : 0, t(`skill_${s}`))}<span class="skill-val">${v.n ? Math.round(v.avg) : '–'}</span></div>`;
        }).join('')}
        <p class="muted small">${esc(t('skills_hint'))}</p>
      </div>

      <h2 class="section-title">${esc(t('history_title'))}</h2>
      ${p.history.length
        ? `<ul class="history" data-testid="history">${p.history.slice(0, 30).map((h) => `<li>
            <span class="h-type">${esc(t(`type_${h.type}`))}</span>
            <span class="h-time">${esc(fmt.format(new Date(h.t)))}</span>
            <b class="h-score score-${h.score >= 80 ? 'good' : h.score >= 55 ? 'ok' : 'low'}">${h.score}</b>
          </li>`).join('')}</ul>`
        : `<div class="panel empty"><p>${esc(t('history_empty'))}</p><button class="btn primary" type="button" data-act="start">${esc(t('start_now'))}</button></div>`}
    `;
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-act="start"]')) ctx.nav.go('practice');
    });
  },
};
