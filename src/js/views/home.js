// "New": the request box, type and engine pickers, memory switch, microphone,
// prompt/template switch, the person's recent prompts and ready-made prompts.

import { esc, icon, toast, autoGrow, relTime, TYPE_ICONS } from '../ui.js';
import { typeBadge, pickType, pickEngine, currentEngine, wireMic, engineLabel } from './shared.js';
import { CATEGORIES, DISCOVER, discoverIn } from '../discover.js';

// Kept while the app is open, so a half-written request survives leaving the tab.
const draft = { text: '', type: 'auto', mode: 'prompt', cat: 'picks' };

export default {
  root: true,
  title: (ctx) => ctx.t('app_name'),
  mount(el, ctx) {
    const { t, store } = ctx;
    const lang = store.settings.lang;
    let phIndex = 0;
    let mic = null;

    el.innerHTML = `
      <section class="home" data-testid="home">
        <div class="home-hero">
          <h2 class="home-title" id="home-title"></h2>
          <p class="home-sub" id="home-sub"></p>
        </div>
        <form class="composer" id="composer" novalidate>
          <label class="sr-only" for="lazy">${esc(t('composer_label'))}</label>
          <textarea id="lazy" rows="3" dir="auto" enterkeyhint="enter" autocomplete="off"></textarea>
          <div class="composer-bar">
            <div class="bar-group">
              <button type="button" class="pill" data-act="type" data-testid="type-btn"></button>
              <button type="button" class="pill ghost" data-act="engine" data-testid="engine-btn"></button>
            </div>
            <div class="bar-group end">
              <button type="button" class="icon-btn round" data-act="memory" data-testid="memory-btn"></button>
              <button type="button" class="icon-btn round" id="mic" data-testid="mic"></button>
              <button type="submit" class="send-btn" id="send" aria-label="${esc(t('send'))}" data-testid="send">${icon('send', 22)}</button>
            </div>
          </div>
        </form>
        <div class="seg mode-seg" role="radiogroup" aria-label="${esc(t('set_mode'))}">
          <button type="button" role="radio" data-mode="prompt">${icon('bubble', 18)}<span>${esc(t('mode_prompt'))}</span></button>
          <button type="button" role="radio" data-mode="template">${icon('template', 18)}<span>${esc(t('mode_template'))}</span></button>
        </div>
        <section class="recent" id="recent"></section>
        <section class="discover">
          <div class="sec-head"><div><h3>${esc(t('discover_title'))}</h3><p class="muted small">${esc(t('discover_sub'))}</p></div></div>
          <div class="cat-row" role="tablist" aria-label="${esc(t('discover_title'))}">
            ${CATEGORIES.map((c) => `<button type="button" role="tab" class="cat" data-cat="${c}">${esc(t(`cat_${c}`))}</button>`).join('')}
          </div>
          <div class="disc-grid" id="disc"></div>
        </section>
      </section>`;

    const box = el.querySelector('#lazy');
    const form = el.querySelector('#composer');
    box.value = draft.text;

    function renderMode() {
      const tpl = draft.mode === 'template';
      el.querySelector('#home-title').textContent = t(tpl ? 'home_title_tpl' : 'home_title');
      el.querySelector('#home-sub').textContent = t(tpl ? 'home_sub_tpl' : 'home_sub');
      for (const b of el.querySelectorAll('[data-mode]')) b.setAttribute('aria-checked', String(b.dataset.mode === draft.mode));
      setPlaceholder();
    }

    function setPlaceholder() {
      box.placeholder = draft.mode === 'template' ? t('composer_ph_tpl') : t(`ph_${(phIndex % 4) + 1}`);
    }

    function renderBar() {
      el.querySelector('[data-act="type"]').innerHTML = `${icon(TYPE_ICONS[draft.type], 16)}<span>${esc(t('type_label', { type: t(`type_${draft.type}`) }))}</span>${icon('down', 14)}`;
      const eng = currentEngine(ctx);
      el.querySelector('[data-act="engine"]').innerHTML = `${icon(eng === 'offline' ? 'template' : 'spark', 16)}<span>${esc(engineLabel(t, eng))}</span>${icon('down', 14)}`;
      const memBtn = el.querySelector('[data-act="memory"]');
      const memOn = store.settings.useMemory && store.activeMemories().length > 0;
      memBtn.innerHTML = icon('brain', 20);
      memBtn.classList.toggle('lit', memOn);
      memBtn.setAttribute('aria-pressed', String(memOn));
      memBtn.setAttribute('aria-label', t(memOn ? 'memory_on' : 'memory_off'));
      memBtn.title = t(memOn ? 'memory_on' : 'memory_off');
    }

    function renderRecent() {
      const list = [...store.prompts].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 3);
      const sec = el.querySelector('#recent');
      if (!list.length) {
        sec.innerHTML = '';
        sec.hidden = true;
        return;
      }
      sec.hidden = false;
      sec.innerHTML = `<div class="sec-head"><h3>${esc(t('recent_title'))}</h3><button type="button" class="link-btn" data-act="all">${esc(t('see_all'))}</button></div>
        <div class="recent-list">${list.map((p) => `<button type="button" class="recent-item" data-open="${esc(p.id)}">
          <span class="recent-title" dir="auto">${esc(p.title || p.lazy)}</span>
          <span class="recent-meta">${typeBadge(t, p.type)}<span class="muted small">${esc(relTime(p.updated, t))}</span></span>
        </button>`).join('')}</div>`;
    }

    function renderDiscover() {
      for (const b of el.querySelectorAll('[data-cat]')) {
        const on = b.dataset.cat === draft.cat;
        b.setAttribute('aria-selected', String(on));
        b.classList.toggle('on', on);
      }
      el.querySelector('#disc').innerHTML = discoverIn(draft.cat).map((d) => {
        const x = d[lang] || d.ar;
        return `<button type="button" class="disc-card" data-disc="${esc(d.id)}">
          ${typeBadge(t, d.type)}
          <b dir="auto">${esc(x.title)}</b>
          <span class="muted small" dir="auto">${esc(x.desc)}</span>
        </button>`;
      }).join('');
    }

    renderMode();
    renderBar();
    renderRecent();
    renderDiscover();
    autoGrow(box, 320);

    const rotate = setInterval(() => {
      if (box.value || document.activeElement === box) return;
      phIndex += 1;
      setPlaceholder();
    }, 3500);

    box.addEventListener('input', () => {
      draft.text = box.value;
      autoGrow(box, 320);
    });
    // Ctrl/Cmd+Enter sends from a keyboard.
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        form.requestSubmit();
      }
    });

    mic = wireMic(ctx, el.querySelector('#mic'), box, {
      onChange: () => {
        draft.text = box.value;
        autoGrow(box, 320);
      },
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (mic) await mic.stop();
      const text = box.value.trim();
      if (!text) {
        toast(t('empty_request'));
        box.focus();
        return;
      }
      const memories = store.settings.useMemory ? store.activeMemories() : [];
      const p = await store.createPrompt({ lazy: text, type: draft.type, mode: draft.mode, outLang: store.settings.outLang, memories });
      draft.text = '';
      ctx.actions.generate(p.id);
      ctx.nav.go('prompt', { id: p.id });
    });

    el.addEventListener('click', async (e) => {
      const modeBtn = e.target.closest('[data-mode]');
      if (modeBtn) {
        draft.mode = modeBtn.dataset.mode;
        renderMode();
        return;
      }
      const cat = e.target.closest('[data-cat]');
      if (cat) {
        draft.cat = cat.dataset.cat;
        renderDiscover();
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) {
        ctx.nav.go('prompt', { id: open.dataset.open });
        return;
      }
      const disc = e.target.closest('[data-disc]');
      if (disc) {
        const d = DISCOVER.find((x) => x.id === disc.dataset.disc);
        if (!d) return;
        const x = d[lang] || d.ar;
        box.value = x.lazy;
        draft.text = x.lazy;
        draft.type = d.type;
        renderBar();
        autoGrow(box, 320);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        box.focus({ preventScroll: true });
        const at = x.lazy.indexOf('[');
        const end = x.lazy.indexOf(']', at);
        if (at >= 0 && end > at) box.setSelectionRange(at, end + 1);
        toast(t('discover_filled'));
        return;
      }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'type') {
        const v = await pickType(t, draft.type);
        if (v) {
          draft.type = v;
          renderBar();
        }
      } else if (a === 'engine') {
        if (await pickEngine(ctx)) renderBar();
      } else if (a === 'memory') {
        if (!store.activeMemories().length) {
          toast(t('memory_none'));
          return;
        }
        await store.setSettings({ useMemory: !store.settings.useMemory });
        renderBar();
        toast(t(store.settings.useMemory ? 'memory_on' : 'memory_off'), { ms: 1400 });
      } else if (a === 'all') {
        ctx.nav.go('library');
      }
    });

    return {
      destroy() {
        clearInterval(rotate);
        if (mic) mic.stop();
      },
    };
  },
};
