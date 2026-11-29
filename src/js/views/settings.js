import { esc, icon, toast, confirmDialog } from '../ui.js';
import { ENGINES, OUT_LANGS } from '../store.js';
import { claudeErrorText } from './shared.js';

const seg = (name, options, value, label) => `<div class="seg" role="radiogroup" aria-label="${esc(label)}">
  ${options.map(([v, text]) => `<button type="button" role="radio" aria-checked="${String(v) === String(value)}" data-set="${name}" data-value="${v}">${esc(text)}</button>`).join('')}
</div>`;

export default {
  root: true,
  title: (ctx) => ctx.t('tab_settings'),
  mount(el, ctx, params = {}) {
    const { t, store } = ctx;
    const s = store.settings;
    const key = store.getApiKey();
    const masked = key ? `${key.slice(0, 7)}…${key.slice(-4)}` : '';

    el.innerHTML = `
      <div class="settings" data-testid="settings">
      <section class="panel form" id="claude">
        <h2>${icon('spark', 18)} ${esc(t('set_claude'))}</h2>
        <p class="muted small">${esc(t('set_claude_info'))}</p>
        <p class="small"><a href="https://platform.claude.com/docs/en/get-api-key" target="_blank" rel="noopener">${esc(t('set_claude_get'))}</a></p>
        ${key ? `<p class="key-line" data-testid="key-saved">${icon('key', 16)} <span dir="ltr">${esc(masked)}</span></p>` : ''}
        <label class="field">
          <span>${esc(t('set_key'))}</span>
          <input id="api-key" type="password" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…">
        </label>
        <div class="row wrap">
          <button class="btn primary" type="button" data-act="save-key">${esc(t('set_key_save'))}</button>
          ${key ? `<button class="btn ghost" type="button" data-act="test-key">${esc(t('set_key_test'))}</button>
          <button class="btn ghost danger-text" type="button" data-act="remove-key">${esc(t('set_key_remove'))}</button>` : ''}
        </div>
        <p class="status" id="key-status" role="status"></p>
        <label class="field">
          <span>${esc(t('set_engine'))}</span>
          <select id="model">${ENGINES.map((m) => `<option value="${m}" ${m === s.model ? 'selected' : ''}>${esc(t(`engine_${m}`))} — ${esc(t(`engine_${m}_desc`))}</option>`).join('')}</select>
        </label>
        <p class="muted small">${esc(t('set_claude_privacy'))}</p>
      </section>

      <section class="panel form">
        <h2>${icon('globe', 18)} ${esc(t('set_lang'))}</h2>
        ${seg('lang', [['ar', 'العربية'], ['en', 'English']], s.lang, t('set_lang'))}
        <h3>${esc(t('set_out'))}</h3>
        ${seg('outLang', OUT_LANGS.map((l) => [l, t(`out_${l}`)]), s.outLang, t('set_out'))}
        <h3>${esc(t('set_speech'))}</h3>
        ${seg('speechLang', [['ar-EG', t('speech_ar')], ['en-US', t('speech_en')]], s.speechLang, t('set_speech'))}
        <h3>${esc(t('set_theme'))}</h3>
        ${seg('theme', [['dark', t('theme_dark')], ['light', t('theme_light')], ['system', t('theme_system')]], s.theme, t('set_theme'))}
      </section>

      <section class="panel form">
        <h2>${icon('library', 18)} ${esc(t('set_data'))}</h2>
        <div class="row wrap">
          <button class="btn ghost" type="button" data-act="export">${icon('share', 18)} ${esc(t('set_export'))}</button>
          <button class="btn ghost" type="button" data-act="import">${icon('plus', 18)} ${esc(t('set_import'))}</button>
          <button class="btn ghost danger-text" type="button" data-act="clear">${icon('trash', 18)} ${esc(t('set_clear'))}</button>
        </div>
        <input type="file" id="import-file" accept=".json,application/json,text/plain" hidden>
        <p class="muted small">${esc(t('set_data_info'))}</p>
      </section>

      <section class="panel form about">
        <h2>${icon('info', 18)} ${esc(t('set_about'))}</h2>
        <p>${esc(t('app_name'))} <span dir="ltr">v${esc(ctx.version)}</span></p>
        <p class="muted small">${esc(t('set_about_info'))}</p>
        ${ctx.errors.length ? `<details><summary>${esc(t('set_errors', { n: ctx.errors.length }))}</summary><pre class="log" dir="ltr">${esc(ctx.errors.join('\n'))}</pre>
          <button class="btn ghost small" type="button" data-act="copy-log">${icon('copy', 16)} ${esc(t('copy'))}</button></details>` : ''}
      </section>
      </div>
    `;

    const status = el.querySelector('#key-status');
    const setStatus = (msg, kind = '') => {
      status.textContent = msg;
      status.dataset.kind = kind;
    };

    if (params.focus === 'claude') {
      el.querySelector('#claude').scrollIntoView({ block: 'start' });
      if (!key) setStatus(t('set_claude_needed'));
      el.querySelector('#api-key').focus({ preventScroll: true });
    }

    el.querySelector('#model').addEventListener('change', async (e) => {
      await store.setSettings({ model: e.target.value });
      toast(t('saved'));
    });

    el.querySelector('#import-file').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const r = await store.importJson(await file.text());
        toast(t('import_done', { p: r.prompts, m: r.memories }));
      } catch {
        toast(t('import_bad'), { kind: 'error' });
      }
    });

    el.addEventListener('click', async (e) => {
      const opt = e.target.closest('[data-set]');
      if (opt) {
        await store.setSettings({ [opt.dataset.set]: opt.dataset.value });
        if (opt.dataset.set === 'lang' || opt.dataset.set === 'theme') ctx.applyPrefs();
        ctx.nav.refresh();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'save-key') {
        const v = el.querySelector('#api-key').value.trim();
        if (!v) {
          setStatus(t('set_key_empty'), 'error');
          return;
        }
        if (!/^sk-ant-/.test(v)) {
          setStatus(t('set_key_format'), 'error');
          return;
        }
        await store.setApiKey(v);
        if (store.settings.model === 'offline') await store.setSettings({ model: ENGINES[1] });
        setStatus(t('claude_testing'));
        try {
          await ctx.claude.test();
          toast(t('set_key_ok'));
          ctx.nav.refresh();
        } catch (err) {
          setStatus(claudeErrorText(t, err), 'error');
        }
      } else if (a === 'test-key') {
        setStatus(t('claude_testing'));
        try {
          await ctx.claude.test();
          setStatus(t('set_key_ok'), 'ok');
        } catch (err) {
          setStatus(claudeErrorText(t, err), 'error');
        }
      } else if (a === 'remove-key') {
        await store.setApiKey('');
        toast(t('set_key_removed'));
        ctx.nav.refresh();
      } else if (a === 'export') {
        const json = store.exportJson();
        if (!ctx.platform.isNative()) {
          const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = `bel-mokhtasar-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          return;
        }
        const r = await ctx.platform.shareText(json, t('set_export'));
        if (r === 'copied') toast(t('export_copied'));
      } else if (a === 'import') {
        el.querySelector('#import-file').click();
      } else if (a === 'clear') {
        const ok = await confirmDialog({ title: t('clear_title'), body: t('clear_body'), ok: t('clear_ok'), cancel: t('cancel'), danger: true });
        if (ok) {
          await store.clearAll();
          toast(t('cleared'));
        }
      } else if (a === 'copy-log') {
        toast((await ctx.platform.copyText(ctx.errors.join('\n'))) ? t('copied') : t('copy_failed'));
      }
    });
  },
};
