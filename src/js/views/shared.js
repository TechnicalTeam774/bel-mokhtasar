// Pieces used by more than one screen: Claude error text, the type badge,
// the engine label, the microphone button and the type/engine pickers.

import { esc, icon, toast, pickSheet, TYPE_ICONS } from '../ui.js';
import { ClaudeError } from '../claude.js';
import { TYPE_CHOICES, TYPES } from '../engine/types.js';
import { ENGINES } from '../store.js';
import { speechAvailable, startListening, SpeechError } from '../speech.js';

export function claudeErrorText(t, err) {
  const code = err instanceof ClaudeError ? err.code : 'unknown';
  const key = `claude_err_${code}`;
  const msg = t(key);
  return msg === key ? t('claude_err_unknown') : msg;
}

export function typeBadge(t, type, { button = false } = {}) {
  const inner = `${icon(TYPE_ICONS[type] || 'bubble', 14)}<span>${esc(t(`type_${type}`))}</span>`;
  return button
    ? `<button type="button" class="badge badge-${esc(type)}" data-act="pick-type" aria-label="${esc(t('pick_type'))}: ${esc(t(`type_${type}`))}">${inner}${icon('down', 14)}</button>`
    : `<span class="badge badge-${esc(type)}">${inner}</span>`;
}

export function engineLabel(t, engine) {
  return t(`engine_${engine}`);
}

export async function pickType(t, value) {
  return pickSheet({
    title: t('pick_type'),
    value,
    testid: 'type-sheet',
    options: TYPE_CHOICES.map((k) => ({ value: k, label: t(`type_${k}`), desc: t(`type_${k}_desc`), icon: TYPE_ICONS[k] })),
  });
}

export async function pickConcreteType(t, value) {
  return pickSheet({
    title: t('pick_type'),
    value,
    testid: 'type-sheet',
    options: TYPES.map((k) => ({ value: k, label: t(`type_${k}`), desc: t(`type_${k}_desc`), icon: TYPE_ICONS[k] })),
  });
}

// The engine picker. Without a key the Claude models are listed but lead to Settings.
export async function pickEngine(ctx) {
  const { t, store } = ctx;
  const hasKey = Boolean(store.getApiKey());
  const choice = await pickSheet({
    title: t('pick_engine'),
    value: hasKey ? store.settings.model : 'offline',
    testid: 'engine-sheet',
    options: ENGINES.map((e) => ({
      value: e,
      label: t(`engine_${e}`),
      desc: t(`engine_${e}_desc`),
      icon: e === 'offline' ? 'template' : 'spark',
      note: e !== 'offline' && !hasKey ? t('engine_needs_key') : '',
    })),
  });
  if (!choice) return null;
  if (choice !== 'offline' && !hasKey) {
    await store.setSettings({ model: choice });
    ctx.nav.go('settings', { focus: 'claude' });
    return null;
  }
  await store.setSettings({ model: choice });
  return choice;
}

// Current engine: the chosen Claude model when a key is saved, otherwise offline.
export function currentEngine(ctx) {
  const m = ctx.store.settings.model;
  return ctx.store.getApiKey() && m !== 'offline' ? m : 'offline';
}

// Wires a microphone button to a text box: speech is added after what is
// already typed. Returns { stop } so the view can stop it when it goes away.
export function wireMic(ctx, button, field, { onChange = () => {} } = {}) {
  const { t } = ctx;
  let session = null;
  let base = '';
  const setOn = (on) => {
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? t('mic_stop') : t('mic_start'));
    button.innerHTML = icon(on ? 'stop' : 'mic', 20);
  };
  setOn(false);

  async function start() {
    if (!(await speechAvailable())) {
      toast(t('speech_err_unavailable'), { kind: 'error' });
      return;
    }
    base = field.value.trim();
    try {
      session = await startListening({
        lang: ctx.store.settings.speechLang,
        onText: (text) => {
          field.value = [base, text].filter(Boolean).join(base ? ' ' : '');
          onChange();
        },
        onEnd: () => {
          session = null;
          setOn(false);
        },
        onError: (e) => toast(t(`speech_err_${e.code || 'unknown'}`), { kind: 'error' }),
      });
      setOn(true);
      toast(t('listening'), { ms: 1500 });
    } catch (e) {
      session = null;
      setOn(false);
      toast(t(`speech_err_${e instanceof SpeechError ? e.code : 'unknown'}`), { kind: 'error' });
    }
  }

  async function stop() {
    const s = session;
    session = null;
    setOn(false);
    if (s) await s.stop().catch(() => '');
  }

  button.addEventListener('click', () => (session ? stop() : start()));
  return { stop };
}

// Copies text and counts it as a copy of the prompt.
export async function copyPrompt(ctx, id, text) {
  const ok = await ctx.platform.copyText(text);
  toast(ok ? ctx.t('copied') : ctx.t('copy_failed'), { kind: ok ? 'info' : 'error' });
  if (ok && id) await ctx.store.countCopy(id);
  return ok;
}
