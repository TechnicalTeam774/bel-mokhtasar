// Free practice with a real request: write or speak it, see what it is missing,
// optionally ask Claude, then send it to the Claude app through the share sheet.

import { esc, icon, toast, autoGrow } from '../ui.js';
import { TEMPLATES } from '../exercises.js';
import { analyzeRequest, ELEMENTS } from '../scoring.js';
import { speechAvailable, startListening } from '../speech.js';
import { renderTips, resultHead, claudeButton, bindClaude } from './shared.js';

const DRAFT_KEY = 'bm.coachDraft';

export default {
  root: false,
  title: (ctx) => ctx.t('coach_title'),
  mount(el, ctx) {
    const { t, store } = ctx;
    const lang = ctx.lang();
    const state = { text: '', rec: null, canSpeak: false, analysis: null, xp: 0 };
    try {
      state.text = sessionStorage.getItem(DRAFT_KEY) || '';
    } catch {
      state.text = '';
    }

    el.innerHTML = `
      <p class="lead">${esc(t('coach_lead'))}</p>
      <div class="chips" role="group" aria-label="${esc(t('templates'))}">
        ${Object.keys(TEMPLATES[lang]).map((k) => `<button class="chip" type="button" data-tpl="${k}">${esc(t(`tpl_${k}`))}</button>`).join('')}
      </div>
      <div class="compose">
        <textarea id="req" class="answer" rows="7" dir="auto" placeholder="${esc(t('coach_ph'))}">${esc(state.text)}</textarea>
        <div class="compose-actions">
          <button class="icon-btn" type="button" data-act="mic" id="mic" hidden aria-pressed="false" aria-label="${esc(t('speak_start'))}">${icon('mic', 22)}</button>
          <button class="btn primary" type="button" data-act="analyze" id="analyze" ${state.text.trim() ? '' : 'disabled'}>${esc(t('analyze'))}</button>
        </div>
      </div>
      <div id="out" aria-live="polite"></div>
    `;

    const ta = el.querySelector('#req');
    const mic = el.querySelector('#mic');
    autoGrow(ta);

    speechAvailable().then((ok) => {
      state.canSpeak = ok;
      mic.hidden = !ok;
    });

    const saveDraft = () => {
      try {
        sessionStorage.setItem(DRAFT_KEY, state.text);
      } catch {
        /* drafts are a convenience only */
      }
    };

    function renderResult() {
      const a = state.analysis;
      const out = el.querySelector('#out');
      out.innerHTML = `
        ${resultHead(t, a.score, state.xp)}
        <p class="muted small">${esc(t('coach_detected', { type: t(`tpl_${a.type}`), words: a.words }))}</p>
        <ul class="elements">
          ${ELEMENTS.map((e) => `<li class="${a.elements[e] ? 'ok' : 'no'}">${icon(a.elements[e] ? 'check' : 'cross', 16)}<span>${esc(t(`el_${e}`))}</span></li>`).join('')}
        </ul>
        ${a.fillers.length ? `<p class="flag">${esc(t('coach_fillers', { list: a.fillers.map((f) => `${f.word} ×${f.count}`).join('، ') }))}</p>` : ''}
        ${renderTips(t, a.tips)}
        <div class="row wrap">
          <button class="btn primary" type="button" data-act="share">${icon('share', 18)} ${esc(t('send_to_claude'))}</button>
          <button class="btn ghost" type="button" data-act="copy">${icon('copy', 18)} ${esc(t('copy'))}</button>
        </div>
        ${claudeButton(t, ctx.claude.hasKey())}
      `;
      bindClaude(out, ctx, () => ({ text: state.text, context: '' }));
    }

    async function analyze() {
      if (state.rec) await stopRec();
      const text = state.text.trim();
      if (!text) return;
      state.analysis = analyzeRequest(text);
      state.xp = 0;
      if (state.analysis.words >= 3) state.xp = await store.recordAttempt({ type: 'coach', score: state.analysis.score, title: t('coach_title') });
      renderResult();
      el.querySelector('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    async function startRec() {
      try {
        const base = state.text.trim();
        state.rec = await startListening({
          lang: store.settings.speechLang,
          onText: (txt) => {
            state.text = base ? `${base} ${txt}` : txt;
            ta.value = state.text;
            autoGrow(ta);
            el.querySelector('#analyze').disabled = !state.text.trim();
          },
          onError: (e) => toast(t(`speech_err_${e.code}`), { kind: 'error' }),
        });
        mic.classList.add('on');
        mic.setAttribute('aria-pressed', 'true');
        mic.innerHTML = icon('stop', 22);
      } catch (e) {
        state.rec = null;
        toast(t(`speech_err_${(e && e.code) || 'unknown'}`), { kind: 'error' });
      }
    }

    async function stopRec() {
      const rec = state.rec;
      state.rec = null;
      mic.classList.remove('on');
      mic.setAttribute('aria-pressed', 'false');
      mic.innerHTML = icon('mic', 22);
      if (rec) await rec.stop();
      saveDraft();
    }

    ta.addEventListener('input', () => {
      state.text = ta.value;
      autoGrow(ta);
      el.querySelector('#analyze').disabled = !state.text.trim();
      saveDraft();
    });

    el.addEventListener('click', async (e) => {
      const tpl = e.target.closest('[data-tpl]');
      if (tpl) {
        const body = TEMPLATES[lang][tpl.dataset.tpl];
        state.text = state.text.trim() ? `${state.text.trim()}\n${body}` : body;
        ta.value = state.text;
        autoGrow(ta);
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        el.querySelector('#analyze').disabled = false;
        saveDraft();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'analyze') analyze();
      else if (a === 'mic') (state.rec ? stopRec() : startRec());
      else if (a === 'copy') toast((await ctx.platform.copyText(state.text)) ? t('copied') : t('copy_failed'));
      else if (a === 'share') {
        const r = await ctx.platform.shareText(state.text, t('app_name'));
        if (r === 'copied') toast(t('shared_copied'));
        else if (r === 'failed') toast(t('copy_failed'), { kind: 'error' });
      }
    });

    return {
      destroy() {
        if (state.rec) state.rec.stop().catch(() => {});
      },
    };
  },
};
