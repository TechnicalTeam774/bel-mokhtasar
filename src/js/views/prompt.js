// One prompt: the rough request, the written prompt (copy, share, edit by hand,
// fill template variables), a panel with Improve (clarifying questions),
// Context, Versions and Settings, "What's next" ideas, and a bar at the bottom
// to ask for any change in a sentence.

import { esc, icon, toast, autoGrow, relTime, confirmDialog, pickSheet, TYPE_ICONS } from '../ui.js';
import { renderMarkdown } from '../markdown.js';
import { templateVars, fillTemplate } from '../engine/offline.js';
import { currentText, OUT_LANGS, MODES } from '../store.js';
import { typeBadge, pickConcreteType, claudeErrorText, wireMic, copyPrompt, engineLabel } from './shared.js';

const PANEL_TABS = ['improve', 'context', 'versions', 'settings'];
const BUSY_TEXT = { generate: 'writing_3', answers: 'applying', refine: 'refining', type: 'writing_3', mode: 'writing_3', lang: 'writing_3', questions: 'thinking', followup: 'thinking' };
const PLACEHOLDER = /\[[^[\]\n]{1,60}\](?!\()/;

// Screen state per prompt, kept while the app is open (tab, typed answers, template values).
const memo = new Map();

export default {
  title: (ctx, params) => {
    const p = ctx.store.getPrompt(params.id);
    return (p && p.title) || ctx.t('great_label');
  },
  mount(el, ctx, params) {
    const { t, store, jobs, actions } = ctx;
    const id = params.id;
    if (!store.getPrompt(id)) {
      el.innerHTML = `<div class="panel empty"><p>${esc(t('not_found'))}</p></div>`;
      return {};
    }
    const state = memo.get(id) || { tab: 'improve', answers: {}, fill: {}, editingLazy: false, editingPrompt: false };
    memo.set(id, state);
    let alive = true;
    let last = null;
    let loaderStep = 0;

    el.innerHTML = `
      <div class="pp" data-testid="prompt-page">
        <div class="pp-head" id="pp-head"></div>
        <div class="pp-grid">
          <div class="pp-main" id="pp-main"></div>
          <aside class="pp-panel card" id="pp-panel"></aside>
          <section class="pp-next" id="pp-next"></section>
        </div>
      </div>
      <form class="refine-bar" id="refine" novalidate>
        <div class="refine-inner">
          <label class="sr-only" for="refine-text">${esc(t('refine_send'))}</label>
          <textarea id="refine-text" rows="1" dir="auto" placeholder="${esc(t('refine_ph'))}"></textarea>
          <button type="button" class="icon-btn round" id="refine-mic"></button>
          <button type="submit" class="send-btn small" aria-label="${esc(t('refine_send'))}" data-testid="refine-send">${icon('send', 20)}</button>
        </div>
      </form>`;
    document.body.classList.add('has-refine');

    const P = () => store.getPrompt(id);
    const refineText = el.querySelector('#refine-text');
    const refineMic = wireMic(ctx, el.querySelector('#refine-mic'), refineText, { onChange: () => autoGrow(refineText, 140) });

    const busyMsg = (kind) => {
      if (kind === 'generate') return t(`writing_${(loaderStep % 3) + 1}`);
      return t(BUSY_TEXT[kind] || 'thinking');
    };

    function engineNote(v) {
      if (!v) return '';
      if (v.engine === 'manual') return `<span class="muted small">${esc(t('version_kind_edit'))}</span>`;
      if (v.engine === 'offline') {
        return `<span class="muted small">${esc(t('written_offline'))}</span>${store.getApiKey() ? '' : ` <button type="button" class="link-btn" data-act="add-key">${esc(t('add_key'))}</button>`}`;
      }
      return `<span class="muted small">${icon('spark', 14)} ${esc(t('written_by', { engine: engineLabel(t, v.engine) }))}</span>`;
    }

    function errorBox(fail, withLead) {
      const needsKey = fail.err && fail.err.code === 'auth';
      return `<div class="err-box" role="alert" data-testid="error">
        <p>${icon('info', 18)}<span>${withLead ? `${esc(t('gen_failed'))} ` : ''}${esc(claudeErrorText(t, fail.err))}</span></p>
        <div class="row wrap">
          <button type="button" class="btn primary small" data-act="retry">${icon('refresh', 16)} ${esc(t('retry'))}</button>
          <button type="button" class="btn ghost small" data-act="offline">${esc(t('use_offline'))}</button>
          ${needsKey ? `<button type="button" class="btn ghost small" data-act="add-key">${icon('key', 16)} ${esc(t('add_key'))}</button>` : ''}
        </div>
      </div>`;
    }

    function loader(kind) {
      return `<div class="loader" data-testid="loader" aria-busy="true">
        <div class="skel w40"></div><div class="skel"></div><div class="skel w80"></div><div class="skel w60"></div>
        <div class="skel w30"></div><div class="skel"></div><div class="skel w70"></div>
        <p class="loader-text"><span class="spinner"></span><span class="loader-msg">${esc(busyMsg(kind))}</span></p>
      </div>`;
    }

    function renderHead(p) {
      el.querySelector('#pp-head').innerHTML = `
        <div class="pp-meta">
          ${typeBadge(t, p.type, { button: true })}
          ${p.mode === 'template' ? `<span class="badge badge-tpl">${icon('template', 14)}<span>${esc(t('mode_template'))}</span></span>` : ''}
          <span class="muted small">${esc(relTime(p.updated, t))}</span>
          <span class="grow"></span>
          <button type="button" class="icon-btn" data-act="menu" aria-label="${esc(t('menu'))}" data-testid="menu">${icon('more', 22)}</button>
        </div>`;
    }

    function renderMain(p) {
      const busy = jobs.busy(id);
      const kind = jobs.kind(id);
      const fail = jobs.error(id);
      const text = currentText(p);
      const v = p.versions[p.current];

      let body;
      if (!text && busy) body = loader(kind);
      else if (!text && fail) body = errorBox(fail, true);
      else if (!text) body = `<div class="empty-box"><p>${esc(t('not_generated'))}</p><button type="button" class="btn primary" data-act="generate">${icon('spark', 18)} ${esc(t('generate_now'))}</button></div>`;
      else if (state.editingPrompt) {
        body = `<textarea id="prompt-edit" class="prompt-edit" dir="auto" aria-label="${esc(t('edit_prompt'))}">${esc(text)}</textarea>
          <div class="row end"><button type="button" class="btn ghost small" data-act="cancel-edit">${esc(t('cancel'))}</button>
          <button type="button" class="btn primary small" data-act="save-edit">${icon('check', 16)} ${esc(t('save_edit'))}</button></div>`;
      } else {
        body = `${fail ? errorBox(fail, false) : ''}
          <div class="md-wrap${busy ? ' is-busy' : ''}">
            <div class="md" data-testid="prompt-text">${renderMarkdown(text)}</div>
            ${busy ? `<div class="busy-overlay" data-testid="busy"><span class="spinner"></span><span class="loader-msg">${esc(busyMsg(kind))}</span></div>` : ''}
          </div>`;
      }

      const vars = text && p.mode === 'template' && !state.editingPrompt ? templateVars(text) : [];
      const fill = vars.length
        ? `<div class="fill" data-testid="fill"><h4>${icon('template', 16)} ${esc(t('template_fill'))}</h4>
            ${vars.map((name) => `<label class="field"><span dir="auto">${esc(name)}</span><input data-var="${esc(name)}" dir="auto" value="${esc(state.fill[name] ?? p.fill[name] ?? '')}" placeholder="${esc(t('fill_ph', { name }))}"></label>`).join('')}
            <button type="button" class="btn primary block" data-act="copy-filled">${icon('copy', 18)} ${esc(t('copy_filled'))}</button></div>`
        : '';
      const hint = text && p.mode !== 'template' && !state.editingPrompt && PLACEHOLDER.test(text) ? `<p class="hint">${icon('info', 16)} ${esc(t('placeholders_hint'))}</p>` : '';

      el.querySelector('#pp-main').innerHTML = `
        <section class="card lazy-card" data-testid="lazy-card">
          <div class="card-head">
            <h3>${icon('bubble', 16)} ${esc(t('lazy_label'))}</h3>
            <div class="card-tools">
              <button type="button" class="icon-btn sm" data-act="copy-lazy" aria-label="${esc(t('copy'))}">${icon('copy', 18)}</button>
              <button type="button" class="icon-btn sm" data-act="edit-lazy" aria-label="${esc(t('edit_lazy'))}" ${busy ? 'disabled' : ''}>${icon('edit', 18)}</button>
            </div>
          </div>
          ${state.editingLazy
            ? `<textarea id="lazy-edit" class="lazy-edit" dir="auto" aria-label="${esc(t('edit_lazy'))}">${esc(p.lazy)}</textarea>
               <div class="row end"><button type="button" class="btn ghost small" data-act="cancel-lazy">${esc(t('cancel'))}</button>
               <button type="button" class="btn primary small" data-act="rerun">${icon('refresh', 16)} ${esc(t('rerun'))}</button></div>`
            : `<p class="lazy-text" dir="auto">${esc(p.lazy)}</p>`}
        </section>
        <section class="card great-card" data-testid="great-card">
          <div class="card-head">
            <h3>${icon('spark', 16)} ${esc(t('great_label'))}${p.versions.length > 1 ? ` <button type="button" class="ver-chip" data-act="versions">${esc(t('version_n', { n: p.current + 1 }))}</button>` : ''}</h3>
            ${text && !state.editingPrompt ? `<div class="card-tools">
              <button type="button" class="icon-btn sm" data-act="edit" aria-label="${esc(t('edit_prompt'))}" ${busy ? 'disabled' : ''}>${icon('edit', 18)}</button>
              <button type="button" class="icon-btn sm" data-act="share" aria-label="${esc(t('share'))}">${icon('share', 18)}</button>
              <button type="button" class="pill accent" data-act="copy" data-testid="copy">${icon('copy', 16)}<span>${esc(t('copy'))}</span></button>
            </div>` : ''}
          </div>
          ${body}
          ${hint}
          ${fill}
          ${text ? `<div class="card-foot">${engineNote(v)}${p.copies ? `<span class="muted small">${esc(t('copied_n', { n: p.copies }))}</span>` : ''}</div>` : ''}
        </section>`;

      const pe = el.querySelector('#prompt-edit');
      if (pe) autoGrow(pe);
      const le = el.querySelector('#lazy-edit');
      if (le) autoGrow(le);
    }

    function improveBody(p) {
      const busy = jobs.busy(id);
      const kind = jobs.kind(id);
      if (busy && (kind === 'questions' || kind === 'answers')) return `<p class="loader-text"><span class="spinner"></span>${esc(busyMsg(kind))}</p>`;
      if (!currentText(p)) return `<p class="muted">${esc(t('no_questions'))}</p>`;
      if (!p.questions.length) {
        return `<p class="muted">${esc(t('no_questions'))}</p>
          <button type="button" class="btn ghost block" data-act="suggest" ${busy ? 'disabled' : ''}>${icon('spark', 16)} ${esc(t('suggest_more'))}</button>`;
      }
      const filled = Object.values(state.answers).filter((a) => String(a || '').trim()).length;
      return `<h4>${esc(t('improve_title'))}</h4>
        <p class="muted small">${esc(t('improve_hint'))}</p>
        <div class="questions" data-testid="questions">
          ${p.questions.map((q, i) => {
            const a = state.answers[i] || '';
            const typed = a && !q.options.includes(a) ? a : '';
            return `<div class="qa" data-q="${i}">
              <p class="qa-q" dir="auto">${esc(q.q)}</p>
              ${q.options.length ? `<div class="chips">${q.options.map((o) => `<button type="button" class="chip${a === o ? ' on' : ''}" aria-pressed="${a === o}" data-opt="${i}" data-val="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}
              <input class="qa-input" data-ans="${i}" dir="auto" placeholder="${esc(t('answer_ph'))}" value="${esc(typed)}">
            </div>`;
          }).join('')}
        </div>
        <button type="button" class="btn primary block" data-act="apply" data-testid="apply" ${filled && !busy ? '' : 'disabled'}>${icon('check', 18)} ${esc(t('apply_answers'))}</button>`;
    }

    function contextBody(p) {
      const answers = p.answers.length
        ? `<h4>${esc(t('context_answers'))}</h4><dl class="ctx-list">${p.answers.map((a) => `<dt dir="auto">${esc(a.q)}</dt><dd dir="auto">${esc(a.a)}</dd>`).join('')}</dl>`
        : `<p class="muted">${esc(t('context_empty'))}</p>`;
      const mem = p.memories.length ? `<h4>${esc(t('context_memories'))}</h4><ul class="ctx-mem">${p.memories.map((m) => `<li dir="auto">${esc(m)}</li>`).join('')}</ul>` : '';
      return answers + mem;
    }

    function versionsBody(p) {
      if (!p.versions.length) return `<p class="muted">${esc(t('not_generated'))}</p>`;
      const busy = jobs.busy(id);
      const rows = p.versions.map((v, i) => ({ v, i })).reverse();
      return `<ol class="ver-list" data-testid="versions">${rows.map(({ v, i }) => `<li class="ver${i === p.current ? ' cur' : ''}">
        <div class="ver-text"><span><b>${esc(t('version_n', { n: i + 1 }))}</b> · ${esc(t(`version_kind_${v.kind}`))}</span>
          <span class="muted">${esc(relTime(v.t, t))}${v.engine !== 'manual' ? ` · ${esc(engineLabel(t, v.engine))}` : ''}</span></div>
        ${i === p.current ? `<span class="badge badge-cur">${esc(t('version_current'))}</span>` : `<button type="button" class="btn ghost small" data-ver="${i}" ${busy ? 'disabled' : ''}>${esc(t('version_use'))}</button>`}
      </li>`).join('')}</ol>`;
    }

    function settingsBody(p) {
      const busy = jobs.busy(id) || !currentText(p);
      return `<h4>${esc(t('pick_type'))}</h4>
        <button type="button" class="pill wide" data-act="pick-type" ${busy ? 'disabled' : ''}>${icon(TYPE_ICONS[p.type], 16)}<span>${esc(t(`type_${p.type}`))}</span>${icon('down', 14)}</button>
        <h4>${esc(t('set_mode'))}</h4>
        <div class="seg" role="radiogroup" aria-label="${esc(t('set_mode'))}">${MODES.map((m) => `<button type="button" role="radio" aria-checked="${p.mode === m}" data-pmode="${m}" ${busy ? 'disabled' : ''}>${esc(t(`mode_${m}`))}</button>`).join('')}</div>
        <h4>${esc(t('set_out'))}</h4>
        <div class="seg" role="radiogroup" aria-label="${esc(t('set_out'))}">${OUT_LANGS.map((l) => `<button type="button" role="radio" aria-checked="${p.outLang === l}" data-pout="${l}" ${busy ? 'disabled' : ''}>${esc(t(`out_${l}`))}</button>`).join('')}</div>
        <p class="muted small">${esc(t('set_type_hint'))}</p>
        <button type="button" class="btn ghost danger-text block" data-act="delete">${icon('trash', 18)} ${esc(t('delete_prompt'))}</button>`;
    }

    function renderPanel(p) {
      const bodies = { improve: improveBody, context: contextBody, versions: versionsBody, settings: settingsBody };
      el.querySelector('#pp-panel').innerHTML = `
        <div class="ptabs" role="tablist">${PANEL_TABS.map((k) => `<button type="button" role="tab" class="ptab" aria-selected="${state.tab === k}" data-ptab="${k}">${esc(t(`p_tab_${k}`))}${k === 'improve' && p.questions.length ? `<span class="dot" aria-hidden="true"></span>` : ''}</button>`).join('')}</div>
        <div class="ptab-body" role="tabpanel" data-testid="panel-${state.tab}">${bodies[state.tab](p)}</div>`;
    }

    function renderNext(p) {
      const sec = el.querySelector('#pp-next');
      if (!currentText(p)) {
        sec.hidden = true;
        sec.innerHTML = '';
        return;
      }
      sec.hidden = false;
      const busy = jobs.busy(id);
      sec.innerHTML = `
        <div class="sec-head">
          <h3>${esc(t('next_title'))}</h3>
          <button type="button" class="pill accent" data-act="follow-up" data-testid="follow-up" ${busy ? 'disabled' : ''}>${icon('star', 16)}<span>${esc(t('follow_up'))}</span>${icon('forward', 14)}</button>
        </div>
        <p class="muted small">${esc(t('follow_up_hint'))}</p>
        ${p.next.length ? `<div class="next-grid">${p.next.map((n, i) => `<article class="next-card">
          <span class="kind kind-${n.kind}">${esc(t(`next_kind_${n.kind}`))}</span>
          <b dir="auto">${esc(n.title)}</b>
          <p class="muted small" dir="auto">${esc(n.desc)}</p>
          <div class="row">
            <button type="button" class="btn ghost small" data-save="${i}">${icon('bookmark', 16)} ${esc(t('save_later'))}</button>
            <button type="button" class="btn primary small" data-make="${i}">${esc(t('make_prompt'))} ${icon('forward', 16)}</button>
          </div>
        </article>`).join('')}</div>` : ''}`;
    }

    function renderRefine(p) {
      const off = jobs.busy(id) || !currentText(p);
      refineText.disabled = off;
      el.querySelector('#refine').classList.toggle('off', off);
      el.querySelector('[data-testid="refine-send"]').disabled = off;
    }

    function render() {
      const p = P();
      if (!p) {
        el.querySelector('.pp').innerHTML = `<div class="panel empty"><p>${esc(t('not_found'))}</p></div>`;
        return;
      }
      last = p;
      ctx.setTitle(p.title || t('great_label'));
      renderHead(p);
      renderMain(p);
      renderPanel(p);
      renderNext(p);
      renderRefine(p);
    }

    render();

    const offStore = store.subscribe(() => {
      if (P() !== last) render();
    });
    const offJobs = jobs.subscribe((jid) => {
      if (jid === id) render();
    });
    const ticker = setInterval(() => {
      if (!jobs.busy(id)) return;
      loaderStep += 1;
      for (const m of el.querySelectorAll('.loader-msg')) m.textContent = busyMsg(jobs.kind(id));
    }, 2200);

    const guard = () => {
      if (jobs.busy(id)) {
        toast(t('busy'));
        return false;
      }
      return true;
    };

    function updateQa(i) {
      const p = P();
      const box = el.querySelector(`.qa[data-q="${i}"]`);
      if (!box || !p.questions[i]) return;
      const a = state.answers[i] || '';
      for (const c of box.querySelectorAll('.chip')) {
        const on = c.dataset.val === a;
        c.classList.toggle('on', on);
        c.setAttribute('aria-pressed', String(on));
      }
      const btn = el.querySelector('[data-act="apply"]');
      if (btn) btn.disabled = !Object.values(state.answers).some((x) => String(x || '').trim());
    }

    async function makeFromIdea(idea) {
      const np = await store.createPrompt({ lazy: idea.request, type: 'auto', mode: 'prompt', outLang: P().outLang, memories: store.settings.useMemory ? store.activeMemories() : [] });
      actions.generate(np.id);
      ctx.nav.go('prompt', { id: np.id });
    }

    async function doCopy() {
      await copyPrompt(ctx, id, currentText(P()));
    }

    async function doShare() {
      const p = P();
      const r = await ctx.platform.shareText(currentText(p), p.title || t('app_name'));
      if (r === 'copied') toast(t('copied'));
      if (r === 'shared' || r === 'copied') await store.countCopy(id);
    }

    el.addEventListener('input', (e) => {
      const ans = e.target.closest('[data-ans]');
      if (ans) {
        const i = Number(ans.dataset.ans);
        state.answers[i] = ans.value;
        updateQa(i);
        return;
      }
      const v = e.target.closest('[data-var]');
      if (v) {
        state.fill[v.dataset.var] = v.value;
        return;
      }
      if (e.target.matches('#prompt-edit, #lazy-edit')) autoGrow(e.target);
      if (e.target === refineText) autoGrow(refineText, 140);
    });

    refineText.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        el.querySelector('#refine').requestSubmit();
      }
    });

    el.querySelector('#refine').addEventListener('submit', async (e) => {
      e.preventDefault();
      await refineMic.stop();
      const change = refineText.value.trim();
      if (!change || !guard() || !currentText(P())) return;
      try {
        await actions.refine(id, change);
        if (alive) {
          refineText.value = '';
          autoGrow(refineText, 140);
        }
      } catch {
        /* shown by the error box */
      }
    });

    el.addEventListener('click', async (e) => {
      const tab = e.target.closest('[data-ptab]');
      if (tab) {
        state.tab = tab.dataset.ptab;
        renderPanel(P());
        return;
      }
      const opt = e.target.closest('[data-opt]');
      if (opt) {
        const i = Number(opt.dataset.opt);
        state.answers[i] = state.answers[i] === opt.dataset.val ? '' : opt.dataset.val;
        const input = el.querySelector(`[data-ans="${i}"]`);
        if (input) input.value = '';
        updateQa(i);
        return;
      }
      const ver = e.target.closest('[data-ver]');
      if (ver) {
        if (guard()) await store.setCurrent(id, Number(ver.dataset.ver));
        return;
      }
      const pm = e.target.closest('[data-pmode]');
      if (pm) {
        if (pm.dataset.pmode !== P().mode && guard()) actions.change(id, { mode: pm.dataset.pmode });
        return;
      }
      const po = e.target.closest('[data-pout]');
      if (po) {
        if (po.dataset.pout !== P().outLang && guard()) actions.change(id, { outLang: po.dataset.pout });
        return;
      }
      const save = e.target.closest('[data-save]');
      if (save) {
        const idea = P().next[Number(save.dataset.save)];
        if (idea && (await store.saveIdea(idea, P().type))) toast(t('saved_later'));
        return;
      }
      const make = e.target.closest('[data-make]');
      if (make) {
        const idea = P().next[Number(make.dataset.make)];
        if (idea) await makeFromIdea(idea);
        return;
      }

      const act = e.target.closest('[data-act]');
      if (!act || act.disabled) return;
      const a = act.dataset.act;
      const p = P();
      if (a === 'copy') await doCopy();
      else if (a === 'share') await doShare();
      else if (a === 'copy-lazy') toast((await ctx.platform.copyText(p.lazy)) ? t('copied') : t('copy_failed'));
      else if (a === 'edit') {
        if (!guard()) return;
        state.editingPrompt = true;
        renderMain(p);
        el.querySelector('#prompt-edit').focus();
      } else if (a === 'cancel-edit') {
        state.editingPrompt = false;
        renderMain(p);
      } else if (a === 'save-edit') {
        const value = el.querySelector('#prompt-edit').value.trim();
        state.editingPrompt = false;
        if (value && value !== currentText(p)) await actions.editText(id, value);
        else renderMain(p);
      } else if (a === 'edit-lazy') {
        if (!guard()) return;
        state.editingLazy = true;
        renderMain(p);
        el.querySelector('#lazy-edit').focus();
      } else if (a === 'cancel-lazy') {
        state.editingLazy = false;
        renderMain(p);
      } else if (a === 'rerun') {
        const value = el.querySelector('#lazy-edit').value.trim();
        if (!value) return;
        state.editingLazy = false;
        actions.rerun(id, value);
      } else if (a === 'generate') {
        actions.generate(id);
      } else if (a === 'retry' || a === 'offline') {
        const f = jobs.error(id);
        if (f && f.retry) f.retry({ offline: a === 'offline' });
      } else if (a === 'add-key') {
        ctx.nav.go('settings', { focus: 'claude' });
      } else if (a === 'versions') {
        state.tab = 'versions';
        renderPanel(p);
        el.querySelector('#pp-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (a === 'apply') {
        const answers = p.questions
          .map((q, i) => ({ q: q.q, a: String(state.answers[i] || '').trim(), ...(q.id ? { id: q.id } : {}) }))
          .filter((x) => x.a);
        if (!answers.length || !guard()) return;
        state.answers = {};
        actions.applyAnswers(id, answers);
      } else if (a === 'suggest') {
        if (!guard()) return;
        try {
          const qs = await actions.suggestQuestions(id);
          if (alive && !qs.length) toast(t('suggest_none'));
        } catch {
          /* shown by the error box */
        }
      } else if (a === 'copy-filled') {
        const values = { ...p.fill, ...state.fill };
        await store.updatePrompt(id, { fill: values });
        await copyPrompt(ctx, id, fillTemplate(currentText(P()), values));
      } else if (a === 'pick-type') {
        if (!guard() || !currentText(p)) return;
        const v = await pickConcreteType(t, p.type);
        if (v && v !== p.type) actions.change(id, { type: v });
      } else if (a === 'follow-up') {
        if (!guard()) return;
        try {
          const np = await actions.followUp(id, t('follow_up'));
          if (alive && np) ctx.nav.go('prompt', { id: np.id });
        } catch {
          /* shown by the error box */
        }
      } else if (a === 'delete') {
        const ok = await confirmDialog({ title: t('delete_title'), body: t('delete_body'), ok: t('delete'), cancel: t('cancel'), danger: true });
        if (!ok) return;
        memo.delete(id);
        await store.deletePrompt(id);
        toast(t('deleted'));
        if (ctx.nav.depth() > 1) ctx.nav.pop();
        else ctx.nav.go('library');
      } else if (a === 'menu') {
        const text = currentText(p);
        const options = [
          ...(text ? [
            { value: 'copy', label: t('copy_prompt'), icon: 'copy' },
            { value: 'share', label: t('share'), icon: 'share' },
            { value: 'edit', label: t('edit_prompt'), icon: 'edit' },
          ] : []),
          { value: 'edit-lazy', label: t('edit_lazy'), icon: 'refresh' },
          { value: 'delete', label: t('delete_prompt'), icon: 'trash', danger: true },
        ];
        const choice = await pickSheet({ title: p.title || t('great_label'), options, testid: 'menu-sheet' });
        if (!choice || !alive) return;
        const target = el.querySelector(`[data-act="${choice}"]`);
        if (choice === 'copy') await doCopy();
        else if (choice === 'share') await doShare();
        else if (target) target.click();
        else if (choice === 'delete') {
          state.tab = 'settings';
          renderPanel(P());
          el.querySelector('[data-act="delete"]').click();
        }
      }
    });

    return {
      back() {
        if (state.editingPrompt || state.editingLazy) {
          state.editingPrompt = false;
          state.editingLazy = false;
          renderMain(P());
          return true;
        }
        return false;
      },
      destroy() {
        alive = false;
        offStore();
        offJobs();
        clearInterval(ticker);
        refineMic.stop();
        document.body.classList.remove('has-refine');
      },
    };
  },
};
