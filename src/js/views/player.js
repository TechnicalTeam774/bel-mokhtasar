// Runs one practice session: a few items of one exercise type, feedback after
// each answer, and a summary at the end. Every checked answer is saved at once,
// so leaving half way keeps what was done.

import { esc, icon, toast, confirmDialog, autoGrow, scoreRing } from '../ui.js';
import { buildSession, TEMPLATES } from '../exercises.js';
import { scoreChoice, scoreStructure, scoreCorrection, scoreShorten, analyzeSpeech, analyzeRequest, detectType, wordCount, ELEMENTS } from '../scoring.js';
import { recentIds } from '../store.js';
import { speechAvailable, startListening } from '../speech.js';
import { renderParts, renderTips, resultHead, claudeButton, bindClaude, fmtTime } from './shared.js';

export default {
  root: false,
  title: (ctx, params) => ctx.t(`type_${params.type}`),
  mount(el, ctx, params) {
    const { t, store } = ctx;
    const lang = ctx.lang();
    const type = params.type;
    const items = buildSession(type, { size: params.size || 5, recentIds: recentIds(store.progress, type) });
    const state = { i: 0, phase: 'answer', results: [], xp: 0, answer: '', choice: null, result: null, rec: null, recStart: 0, spoken: 0, timer: null, canSpeak: false };

    speechAvailable().then((ok) => {
      state.canSpeak = ok;
      if (type === 'speak' && state.phase === 'answer') render();
    });

    const item = () => items[state.i];
    const L = () => item()[lang];

    function progressBar() {
      const pct = Math.round((state.i / items.length) * 100);
      return `<div class="session-top"><span>${esc(t('item_of', { n: state.i + 1, total: items.length }))}</span><div class="meter thin"><span style="width:${pct}%"></span></div></div>`;
    }

    function answerView() {
      const it = item();
      const L1 = L();
      if (type === 'gap') {
        return `<div class="q-card"><span class="q-label">${esc(t('gap_q'))}</span><p class="q-text quote">${esc(L1.text)}</p></div>
          <div class="choices" role="group" aria-label="${esc(t('gap_q'))}">
            ${ELEMENTS.map((e) => `<button class="choice" type="button" data-choice="${e}"><b>${esc(t(`el_${e}`))}</b><small>${esc(t(`el_${e}_hint`))}</small></button>`).join('')}
          </div>`;
      }
      const box = (ph, rows = 6) => `<textarea id="answer" class="answer" rows="${rows}" dir="auto" placeholder="${esc(ph)}">${esc(state.answer)}</textarea>`;
      const check = `<button class="btn primary block" type="button" data-act="check" ${state.answer.trim() ? '' : 'disabled'}>${esc(t('check'))}</button>`;
      if (type === 'structure') {
        return `<div class="q-card"><span class="q-label">${esc(t('structure_q'))}</span><p class="q-text quote">${esc(L1.messy)}</p></div>
          <div class="tools-row"><button class="btn ghost small" type="button" data-act="template">${icon('template', 16)} ${esc(t('insert_template'))}</button></div>
          ${box(t('structure_ph'), 7)}${check}`;
      }
      if (type === 'correct') {
        return `<div class="q-card"><span class="q-label">${esc(t('correct_q'))}</span><p class="q-text">${esc(L1.scenario)}</p></div>${box(t('correct_ph'), 3)}${check}`;
      }
      if (type === 'shorten') {
        const n = wordCount(state.answer);
        return `<div class="q-card"><span class="q-label">${esc(t('shorten_q', { max: it.maxWords }))}</span><p class="q-text quote long">${esc(L1.long)}</p><span class="q-meta">${esc(t('words_count', { n: wordCount(L1.long) }))}</span></div>
          ${box(t('shorten_ph'), 4)}<p class="counter ${n > it.maxWords ? 'over' : ''}" id="counter">${n} / ${it.maxWords}</p>${check}`;
      }
      // speak
      const recording = Boolean(state.rec);
      const elapsed = recording ? (Date.now() - state.recStart) / 1000 : state.spoken;
      return `<div class="q-card"><span class="q-label">${esc(t('speak_q'))}</span><p class="q-text">${esc(L1.scenario)}</p><p class="hint">${esc(L1.hint)}</p></div>
        ${state.canSpeak ? `<div class="rec">
          <button class="mic-btn ${recording ? 'on' : ''}" type="button" data-act="mic" aria-pressed="${recording}" aria-label="${esc(recording ? t('stop') : t('speak_start'))}">${icon(recording ? 'stop' : 'mic', 34)}</button>
          <span class="rec-time" id="rec-time">${fmtTime(elapsed)} / ${fmtTime(it.seconds)}</span>
          <span class="rec-label">${esc(recording ? t('listening') : t('speak_start'))}</span>
        </div>` : `<p class="note">${esc(t('speech_unavailable'))}</p>`}
        ${box(t('speak_ph'), 5)}${check}`;
    }

    function feedbackView() {
      const r = state.result;
      const it = item();
      if (type === 'gap') {
        return `<div class="q-card"><p class="q-text quote">${esc(L().text)}</p></div>
          <div class="verdict-box ${r.correct ? 'good' : 'low'}" data-testid="verdict">
            ${icon(r.correct ? 'check' : 'cross', 22)}
            <div><b>${esc(r.correct ? t('gap_right') : t('gap_wrong', { answer: t(`el_${it.answer}`) }))}</b><p>${esc(L().why)}</p></div>
          </div>
          <p class="xp-gain">+${r.xp} XP</p>
          ${nextButton()}`;
      }
      const model = type === 'speak' ? '' : L().model;
      return `${resultHead(t, r.score, r.xp)}
        ${r.typed ? `<p class="note">${esc(t('speak_typed_note'))}</p>` : ''}
        ${r.wpm ? `<p class="muted small">${esc(t('speak_stats', { wpm: r.wpm, sec: Math.round(r.seconds) }))}</p>` : ''}
        ${renderParts(t, r.parts)}
        ${renderTips(t, r.tips)}
        ${model ? `<details class="model"><summary>${esc(t('model_answer'))}</summary><pre class="model-text">${esc(model)}</pre></details>` : ''}
        ${claudeButton(t, ctx.claude.hasKey())}
        ${nextButton()}`;
    }

    function nextButton() {
      const last = state.i >= items.length - 1;
      return `<button class="btn primary block" type="button" data-act="next">${esc(last ? t('finish') : t('next'))}</button>`;
    }

    function summaryView() {
      const avg = state.results.length ? Math.round(state.results.reduce((n, x) => n + x, 0) / state.results.length) : 0;
      return `<div class="summary">
        ${scoreRing(avg, 120)}
        <h2>${esc(t('summary_title'))}</h2>
        <p>${esc(t('summary_line', { n: state.results.length, avg, xp: state.xp }))}</p>
        <div class="row">
          <button class="btn primary" type="button" data-act="again">${esc(t('again'))}</button>
          <button class="btn ghost" type="button" data-act="done">${esc(t('done'))}</button>
        </div>
      </div>`;
    }

    function render() {
      if (state.phase === 'summary') {
        el.innerHTML = summaryView();
        return;
      }
      el.innerHTML = `${progressBar()}<div class="session-body">${state.phase === 'answer' ? answerView() : feedbackView()}</div>`;
      const ta = el.querySelector('#answer');
      if (ta) autoGrow(ta);
      if (state.phase === 'feedback' && type !== 'gap') {
        bindClaude(el, ctx, () => ({ text: state.answer, context: contextText() }));
      }
    }

    function contextText() {
      const L1 = L();
      return L1.messy || L1.scenario || L1.long || L1.text || '';
    }

    async function save(score) {
      const gained = await store.recordAttempt({ type, itemId: item().id, score, title: t(`type_${type}`) });
      state.results.push(score);
      state.xp += gained;
      return gained;
    }

    async function check() {
      if (state.rec) await stopRec();
      const text = state.answer.trim();
      if (!text) return;
      let r;
      if (type === 'structure') r = scoreStructure(item(), text, lang);
      else if (type === 'correct') r = scoreCorrection(item(), text);
      else if (type === 'shorten') r = scoreShorten(item(), text, lang);
      else if (state.spoken >= 3) r = analyzeSpeech(text, state.spoken);
      else {
        const a = analyzeRequest(text);
        r = { score: a.score, parts: ELEMENTS.slice(0, 3).map((e) => ({ key: `el_${e}`, ok: a.elements[e] })).concat([{ key: 'part_fillers', ok: a.fillerCount <= 1, vars: { count: a.fillerCount } }]), tips: a.tips, typed: true };
      }
      r.xp = await save(r.score);
      state.result = r;
      state.phase = 'feedback';
      render();
    }

    async function choose(choice) {
      const r = scoreChoice(item(), choice);
      r.xp = await save(r.score);
      state.result = r;
      state.phase = 'feedback';
      render();
    }

    function next() {
      if (state.i >= items.length - 1) {
        state.phase = 'summary';
        render();
        return;
      }
      state.i += 1;
      Object.assign(state, { phase: 'answer', answer: '', result: null, spoken: 0 });
      render();
    }

    function tick() {
      const it = item();
      const secs = (Date.now() - state.recStart) / 1000;
      const node = el.querySelector('#rec-time');
      if (node) node.textContent = `${fmtTime(secs)} / ${fmtTime(it.seconds)}`;
      if (secs >= it.seconds) stopRec();
    }

    async function startRec() {
      try {
        state.recStart = Date.now();
        state.rec = await startListening({
          lang: store.settings.speechLang,
          onText: (txt) => {
            state.answer = txt;
            const ta = el.querySelector('#answer');
            if (ta) {
              ta.value = txt;
              autoGrow(ta);
            }
            const btn = el.querySelector('[data-act="check"]');
            if (btn) btn.disabled = !txt.trim();
          },
          onError: (e) => toast(t(`speech_err_${e.code}`), { kind: 'error' }),
        });
        state.timer = setInterval(tick, 250);
        render();
      } catch (e) {
        state.rec = null;
        toast(t(`speech_err_${(e && e.code) || 'unknown'}`), { kind: 'error' });
        if (e && e.code === 'denied') {
          state.canSpeak = false;
          render();
        }
      }
    }

    async function stopRec() {
      clearInterval(state.timer);
      state.timer = null;
      const rec = state.rec;
      if (!rec) return;
      state.rec = null;
      state.spoken = (Date.now() - state.recStart) / 1000;
      const txt = await rec.stop();
      if (txt) state.answer = txt;
      render();
    }

    el.addEventListener('input', (e) => {
      if (e.target.id !== 'answer') return;
      state.answer = e.target.value;
      autoGrow(e.target);
      const btn = el.querySelector('[data-act="check"]');
      if (btn) btn.disabled = !state.answer.trim();
      const counter = el.querySelector('#counter');
      if (counter) {
        const n = wordCount(state.answer);
        counter.textContent = `${n} / ${item().maxWords}`;
        counter.classList.toggle('over', n > item().maxWords);
      }
    });

    el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-choice]');
      if (c && state.phase === 'answer') {
        choose(c.dataset.choice);
        return;
      }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'check') check();
      else if (a === 'next') next();
      else if (a === 'mic') (state.rec ? stopRec() : startRec());
      else if (a === 'template') {
        const tpl = TEMPLATES[lang][detectType(L().messy)];
        state.answer = state.answer.trim() ? `${state.answer.trim()}\n${tpl}` : tpl;
        render();
        const ta = el.querySelector('#answer');
        if (ta) {
          ta.focus();
          ta.setSelectionRange(ta.value.length, ta.value.length);
        }
      } else if (a === 'again') ctx.nav.replace('player', { ...params });
      else if (a === 'done') ctx.nav.pop();
    });

    render();

    return {
      destroy() {
        clearInterval(state.timer);
        if (state.rec) state.rec.stop().catch(() => {});
      },
      // Leaving mid-session asks first; answers already checked stay saved.
      back() {
        if (state.phase === 'summary' || (state.i === 0 && state.phase === 'answer' && !state.answer.trim())) return false;
        confirmDialog({ title: t('leave_title'), body: t('leave_body'), ok: t('leave_ok'), cancel: t('stay') }).then((ok) => {
          if (ok) ctx.nav.pop();
        });
        return true;
      },
    };
  },
};
