// Memory: standing instructions applied to every new prompt (how replies
// should look, facts about the person's work). Each can be switched off,
// edited or deleted; a master switch turns memory off for new prompts.

import { esc, icon, toast, autoGrow } from '../ui.js';
import { LIMITS } from '../store.js';

const PRESETS = ['preset_1', 'preset_2', 'preset_3', 'preset_4', 'preset_5', 'preset_6'];

export default {
  root: true,
  title: (ctx) => ctx.t('tab_memories'),
  mount(el, ctx) {
    const { t, store } = ctx;
    let editing = null;

    el.innerHTML = `
      <section class="memories" data-testid="memories">
        <p class="lead">${esc(t('mem_sub'))}</p>
        <label class="switch-row">
          <span>${icon('brain', 20)} ${esc(t('mem_use'))}</span>
          <input type="checkbox" class="switch" id="mem-use" data-testid="mem-use">
        </label>
        <form class="mem-add" id="mem-add" novalidate>
          <label class="sr-only" for="mem-text">${esc(t('mem_add'))}</label>
          <textarea id="mem-text" rows="2" dir="auto" maxlength="${LIMITS.memoryChars}" placeholder="${esc(t('mem_add_ph'))}"></textarea>
          <button type="submit" class="btn primary">${icon('plus', 18)} ${esc(t('mem_add'))}</button>
        </form>
        <div id="mem-list"></div>
        <div class="presets">
          <h3>${esc(t('mem_presets'))}</h3>
          <div class="chips" id="presets"></div>
        </div>
      </section>`;

    const use = el.querySelector('#mem-use');
    const text = el.querySelector('#mem-text');

    function render() {
      use.checked = store.settings.useMemory;
      const list = store.memories;
      el.querySelector('#mem-list').innerHTML = list.length
        ? `<ul class="mem-list">${list.map((m) => `<li class="mem${m.on ? '' : ' off'}" data-testid="memory">
            ${editing === m.id
              ? `<textarea class="mem-edit" data-edit="${esc(m.id)}" dir="auto" maxlength="${LIMITS.memoryChars}">${esc(m.text)}</textarea>
                 <div class="row end"><button type="button" class="btn ghost small" data-cancel>${esc(t('cancel'))}</button><button type="button" class="btn primary small" data-saveedit="${esc(m.id)}">${esc(t('save'))}</button></div>`
              : `<p dir="auto">${esc(m.text)}</p>
                 <div class="mem-tools">
                   <input type="checkbox" class="switch" data-toggle="${esc(m.id)}" ${m.on ? 'checked' : ''} aria-label="${esc(t('mem_toggle'))}">
                   <button type="button" class="icon-btn sm" data-editm="${esc(m.id)}" aria-label="${esc(t('edit'))}">${icon('edit', 18)}</button>
                   <button type="button" class="icon-btn sm" data-del="${esc(m.id)}" aria-label="${esc(t('delete'))}">${icon('trash', 18)}</button>
                 </div>`}
          </li>`).join('')}</ul>`
        : `<p class="muted empty-line">${esc(t('mem_empty'))}</p>`;
      const have = new Set(list.map((m) => m.text));
      el.querySelector('#presets').innerHTML = PRESETS.map((k) => t(k)).filter((s) => !have.has(s))
        .map((s) => `<button type="button" class="chip" data-preset="${esc(s)}">${icon('plus', 14)} ${esc(s)}</button>`).join('');
      const ed = el.querySelector('.mem-edit');
      if (ed) {
        autoGrow(ed);
        ed.focus();
      }
    }

    async function add(value) {
      const v = String(value || '').trim();
      if (!v) return false;
      if (store.memories.length >= LIMITS.memories) {
        toast(t('mem_full'), { kind: 'error' });
        return false;
      }
      const m = await store.addMemory(v);
      toast(t(m ? 'mem_added' : 'mem_exists'));
      return Boolean(m);
    }

    render();
    const off = store.subscribe(render);

    use.addEventListener('change', () => store.setSettings({ useMemory: use.checked }));
    text.addEventListener('input', () => autoGrow(text, 200));

    el.querySelector('#mem-add').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (await add(text.value)) {
        text.value = '';
        autoGrow(text, 200);
      }
    });

    el.addEventListener('change', (e) => {
      const tg = e.target.closest('[data-toggle]');
      if (tg) store.updateMemory(tg.dataset.toggle, { on: tg.checked });
    });

    el.addEventListener('click', async (e) => {
      const pre = e.target.closest('[data-preset]');
      if (pre) {
        const v = pre.dataset.preset;
        // A preset with [brackets] needs the person's details: put it in the box instead.
        if (/\[[^\]]+\]/.test(v)) {
          text.value = v;
          autoGrow(text, 200);
          text.focus();
          const at = v.indexOf('[');
          text.setSelectionRange(at, v.indexOf(']', at) + 1);
        } else {
          await add(v);
        }
        return;
      }
      const ed = e.target.closest('[data-editm]');
      if (ed) {
        editing = ed.dataset.editm;
        render();
        return;
      }
      if (e.target.closest('[data-cancel]')) {
        editing = null;
        render();
        return;
      }
      const sv = e.target.closest('[data-saveedit]');
      if (sv) {
        const box = el.querySelector(`[data-edit="${sv.dataset.saveedit}"]`);
        const v = box ? box.value.trim() : '';
        editing = null;
        if (v) await store.updateMemory(sv.dataset.saveedit, { text: v });
        else render();
        return;
      }
      const del = e.target.closest('[data-del]');
      if (del) await store.removeMemory(del.dataset.del);
    });

    return {
      back() {
        if (editing) {
          editing = null;
          render();
          return true;
        }
        return false;
      },
      destroy: off,
    };
  },
};
