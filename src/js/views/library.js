// Library: every saved prompt with search, a type filter and sorting by newest
// or most copied, plus the ideas saved for later from "What's next".

import { esc, icon, relTime } from '../ui.js';
import { typeBadge } from './shared.js';
import { plainPreview } from '../markdown.js';
import { currentText } from '../store.js';
import { normalize } from '../engine/offline.js';

const view = { q: '', type: 'all', sort: 'new' };

export default {
  root: true,
  title: (ctx) => ctx.t('tab_library'),
  mount(el, ctx) {
    const { t, store } = ctx;

    el.innerHTML = `
      <section class="library" data-testid="library">
        <label class="search">
          ${icon('search', 18)}
          <span class="sr-only">${esc(t('lib_search'))}</span>
          <input id="lib-q" type="search" dir="auto" placeholder="${esc(t('lib_search'))}" autocomplete="off">
        </label>
        <div class="lib-tools">
          <div class="cat-row" id="lib-types" role="tablist"></div>
          <div class="seg small" role="radiogroup" aria-label="${esc(t('sort_new'))}">
            <button type="button" role="radio" data-sort="new">${esc(t('sort_new'))}</button>
            <button type="button" role="radio" data-sort="copied">${esc(t('sort_copied'))}</button>
          </div>
        </div>
        <p class="muted small" id="lib-count"></p>
        <div class="lib-list" id="lib-list"></div>
        <section class="ideas" id="ideas"></section>
      </section>`;

    const q = el.querySelector('#lib-q');
    q.value = view.q;

    function filtered() {
      const needle = normalize(view.q);
      let list = store.prompts.filter((p) => view.type === 'all' || p.type === view.type);
      if (needle) list = list.filter((p) => normalize(`${p.title} ${p.lazy} ${currentText(p)}`).includes(needle));
      return list.sort((a, b) => (view.sort === 'copied' ? b.copies - a.copies || b.updated.localeCompare(a.updated) : b.updated.localeCompare(a.updated)));
    }

    function render() {
      const all = store.prompts;
      const types = [...new Set(all.map((p) => p.type))];
      if (view.type !== 'all' && !types.includes(view.type)) view.type = 'all';
      el.querySelector('#lib-types').innerHTML = all.length
        ? ['all', ...types].map((k) => `<button type="button" role="tab" class="cat${view.type === k ? ' on' : ''}" aria-selected="${view.type === k}" data-ftype="${k}">${esc(k === 'all' ? t('lib_all') : t(`type_${k}`))}</button>`).join('')
        : '';
      for (const b of el.querySelectorAll('[data-sort]')) b.setAttribute('aria-checked', String(b.dataset.sort === view.sort));
      el.querySelector('.lib-tools').hidden = !all.length;
      q.closest('.search').hidden = !all.length;

      const list = filtered();
      el.querySelector('#lib-count').textContent = all.length ? t('lib_count', { n: list.length }) : '';
      const box = el.querySelector('#lib-list');
      if (!all.length) {
        box.innerHTML = `<div class="empty-state">${icon('library', 40)}<p>${esc(t('lib_empty'))}</p><button type="button" class="btn primary" data-act="new">${icon('plus', 18)} ${esc(t('lib_empty_cta'))}</button></div>`;
      } else if (!list.length) {
        box.innerHTML = `<p class="muted empty-line">${esc(t('lib_no_match'))}</p>`;
      } else {
        box.innerHTML = list.map((p) => `<button type="button" class="lib-card" data-open="${esc(p.id)}" data-testid="lib-card">
          <span class="lib-top"><b dir="auto">${esc(p.title || plainPreview(p.lazy, 60))}</b>${typeBadge(t, p.type)}</span>
          <span class="lib-preview muted small" dir="auto">${esc(plainPreview(currentText(p) || p.lazy, 150))}</span>
          <span class="lib-meta muted small"><span>${esc(relTime(p.updated, t))}</span>${p.copies ? `<span>${icon('copy', 13)} ${p.copies}</span>` : ''}${p.mode === 'template' ? `<span>${icon('template', 13)} ${esc(t('mode_template'))}</span>` : ''}</span>
        </button>`).join('');
      }

      const ideas = store.ideas;
      el.querySelector('#ideas').innerHTML = ideas.length
        ? `<div class="sec-head"><h3>${icon('bookmark', 18)} ${esc(t('ideas_title'))}</h3></div>
          <div class="next-grid">${ideas.map((x) => `<article class="next-card" data-testid="idea">
            <span class="kind kind-${x.kind}">${esc(t(`next_kind_${x.kind}`))}</span>
            <b dir="auto">${esc(x.title)}</b>
            <p class="muted small" dir="auto">${esc(x.desc || x.request)}</p>
            <div class="row">
              <button type="button" class="btn ghost small" data-unsave="${esc(x.id)}">${icon('trash', 16)} ${esc(t('idea_remove'))}</button>
              <button type="button" class="btn primary small" data-idea="${esc(x.id)}">${esc(t('make_prompt'))} ${icon('forward', 16)}</button>
            </div>
          </article>`).join('')}</div>`
        : '';
    }

    render();
    const off = store.subscribe(render);

    q.addEventListener('input', () => {
      view.q = q.value;
      render();
      q.focus();
    });

    el.addEventListener('click', async (e) => {
      const open = e.target.closest('[data-open]');
      if (open) return ctx.nav.go('prompt', { id: open.dataset.open });
      const ft = e.target.closest('[data-ftype]');
      if (ft) {
        view.type = ft.dataset.ftype;
        return render();
      }
      const so = e.target.closest('[data-sort]');
      if (so) {
        view.sort = so.dataset.sort;
        return render();
      }
      const un = e.target.closest('[data-unsave]');
      if (un) return store.removeIdea(un.dataset.unsave);
      const idea = e.target.closest('[data-idea]');
      if (idea) {
        const x = store.ideas.find((i) => i.id === idea.dataset.idea);
        if (!x) return undefined;
        const p = await store.createPrompt({ lazy: x.request, type: 'auto', mode: 'prompt', outLang: store.settings.outLang, memories: store.settings.useMemory ? store.activeMemories() : [] });
        await store.removeIdea(x.id);
        ctx.actions.generate(p.id);
        return ctx.nav.go('prompt', { id: p.id });
      }
      if (e.target.closest('[data-act="new"]')) return ctx.nav.go('home');
      return undefined;
    });

    return { destroy: off };
  },
};
