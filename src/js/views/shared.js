// Pieces of feedback UI used by both the exercise player and free practice.

import { esc, icon, scoreRing, scoreBand, toast } from '../ui.js';
import { ClaudeError } from '../claude.js';

export function renderParts(t, parts) {
  if (!parts || !parts.length) return '';
  return `<ul class="parts">${parts.map((p) => `<li class="${p.ok ? 'ok' : 'no'}">${icon(p.ok ? 'check' : 'cross', 18)}<span>${esc(t(p.key, p.vars))}</span></li>`).join('')}</ul>`;
}

export function renderTips(t, tips, max = 3) {
  const list = (tips || []).slice(0, max);
  if (!list.length) return '';
  return `<div class="tips"><h3>${esc(t('tips_title'))}</h3><ul>${list.map((tip) => `<li>${esc(t(tip.key, tip.vars))}</li>`).join('')}</ul></div>`;
}

export function verdict(t, score) {
  return t(`verdict_${scoreBand(score)}`);
}

export function resultHead(t, score, xp) {
  return `<div class="result-head">
    ${scoreRing(score)}
    <div>
      <h3 class="verdict" data-testid="verdict">${esc(verdict(t, score))}</h3>
      ${xp ? `<p class="xp-gain">+${xp} XP</p>` : ''}
    </div>
  </div>`;
}

export function claudeErrorText(t, err) {
  const code = err instanceof ClaudeError ? err.code : 'unknown';
  const key = `claude_err_${code}`;
  const msg = t(key);
  return msg === key ? t('claude_err_unknown') : msg;
}

export function renderClaudeFeedback(t, fb) {
  if (!fb.strengths.length && !fb.missing.length && !fb.improved && !fb.tip) {
    return `<div class="ai-card"><div class="ai-head">${icon('spark', 18)}<b>${esc(t('claude_says'))}</b></div><p class="ai-raw">${esc(fb.raw)}</p></div>`;
  }
  return `<div class="ai-card" data-testid="ai-card">
    <div class="ai-head">${icon('spark', 18)}<b>${esc(t('claude_says'))}</b>${fb.score != null ? `<span class="ai-score">${fb.score}/100</span>` : ''}</div>
    ${fb.strengths.length ? `<h4>${esc(t('ai_strengths'))}</h4><ul>${fb.strengths.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${fb.missing.length ? `<h4>${esc(t('ai_missing'))}</h4><ul>${fb.missing.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${fb.improved ? `<h4>${esc(t('ai_improved'))}</h4><pre class="ai-improved">${esc(fb.improved)}</pre><button class="btn ghost small" type="button" data-act="copy-improved">${icon('copy', 16)} ${esc(t('copy'))}</button>` : ''}
    ${fb.tip ? `<p class="ai-tip"><b>${esc(t('ai_tip'))}</b> ${esc(fb.tip)}</p>` : ''}
  </div>`;
}

// Wires the "Ask Claude" button inside `scope`: shows a spinner, calls the
// coach and swaps in the feedback card, or an error with what to do about it.
export function bindClaude(scope, ctx, getPayload) {
  const btn = scope.querySelector('[data-act="ask-claude"]');
  const slot = scope.querySelector('[data-slot="claude"]');
  if (!btn || !slot) return;
  let improved = '';
  btn.addEventListener('click', async () => {
    if (!ctx.claude.hasKey()) {
      ctx.nav.go('settings', { focus: 'claude' });
      return;
    }
    btn.disabled = true;
    slot.innerHTML = `<div class="ai-card loading" aria-busy="true"><span class="spinner"></span>${esc(ctx.t('claude_thinking'))}</div>`;
    try {
      const fb = await ctx.claude.coach(getPayload());
      improved = fb.improved;
      slot.innerHTML = renderClaudeFeedback(ctx.t, fb);
      btn.hidden = true;
    } catch (err) {
      slot.innerHTML = `<div class="ai-card error" role="alert">${esc(claudeErrorText(ctx.t, err))}</div>`;
      btn.disabled = false;
    }
  });
  slot.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-act="copy-improved"]')) return;
    const ok = await ctx.platform.copyText(improved);
    toast(ok ? ctx.t('copied') : ctx.t('copy_failed'));
  });
}

export function claudeButton(t, hasKey) {
  return `<button class="btn claude" type="button" data-act="ask-claude">${icon('spark', 18)} ${esc(hasKey ? t('ask_claude') : t('ask_claude_setup'))}</button><div data-slot="claude"></div>`;
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
