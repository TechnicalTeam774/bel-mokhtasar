// Speech to text for the speaking drills. On the phone it uses Android's
// recognizer through @capgo/capacitor-speech-recognition; in a browser the Web
// Speech API. Both stop by themselves after a pause, so while the person has not
// pressed stop the session is restarted and the text so far is kept.

import { SpeechRecognition } from '@capgo/capacitor-speech-recognition';
import { isNative } from './platform.js';

export class SpeechError extends Error {
  constructor(code, message = '') {
    super(message || code);
    this.name = 'SpeechError';
    this.code = code;
  }
}

const join = (...parts) => parts.map((p) => (p || '').trim()).filter(Boolean).join(' ');

function errorCode(raw) {
  const s = String(raw || '').toLowerCase();
  if (/permission|not-allowed|denied|insufficient|\b9\b/.test(s)) return 'denied';
  if (/network|\b[12]\b/.test(s)) return 'network';
  if (/no.?match|no-speech|speech.?timeout|\b[67]\b|aborted/.test(s)) return 'silence';
  return 'unknown';
}

function webRecognizer() {
  return typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition || null : null;
}

export async function speechAvailable() {
  if (isNative()) {
    try {
      return (await SpeechRecognition.available()).available === true;
    } catch {
      return false;
    }
  }
  return Boolean(webRecognizer());
}

// start() resolves to a session with stop(): Promise<string> (the final text).
export async function startListening({ lang = 'ar-EG', onText = () => {}, onEnd = () => {}, onError = () => {} }) {
  return isNative() ? startNative({ lang, onText, onEnd, onError }) : startWeb({ lang, onText, onEnd, onError });
}

async function startNative({ lang, onText, onEnd, onError }) {
  const perm = await SpeechRecognition.checkPermissions().catch(() => ({ speechRecognition: 'prompt' }));
  if (perm.speechRecognition !== 'granted') {
    const asked = await SpeechRecognition.requestPermissions().catch(() => ({ speechRecognition: 'denied' }));
    if (asked.speechRecognition !== 'granted') throw new SpeechError('denied');
  }
  let committed = '';
  let current = '';
  let active = true;
  let restarts = 0;
  const handles = [];
  const options = { language: lang, maxResults: 1, partialResults: true, popup: false, keepListeningMs: 60000 };

  const emit = () => onText(join(committed, current));
  const finish = async () => {
    active = false;
    await Promise.all(handles.map((h) => h.remove().catch(() => {})));
    handles.length = 0;
  };

  handles.push(await SpeechRecognition.addListener('partialResults', (e) => {
    current = join(e.accumulated, e.matches && e.matches[0]);
    emit();
  }));
  handles.push(await SpeechRecognition.addListener('error', (e) => {
    const code = errorCode(`${e.code} ${e.message}`);
    if (code === 'denied' || code === 'network') {
      onError(new SpeechError(code, e.message));
      finish().then(() => onEnd(join(committed, current)));
    }
  }));
  handles.push(await SpeechRecognition.addListener('listeningState', (e) => {
    const stopped = e.state === 'stopped' || e.status === 'stopped';
    if (!stopped || !active) return;
    // The recognizer ended on a pause; keep what was heard and listen again.
    committed = join(committed, current);
    current = '';
    if (restarts < 20) {
      restarts += 1;
      SpeechRecognition.start(options).catch(() => {
        finish().then(() => onEnd(committed));
      });
    } else {
      finish().then(() => onEnd(committed));
    }
  }));

  try {
    await SpeechRecognition.start(options);
  } catch (e) {
    await finish();
    throw new SpeechError(errorCode(e && e.message), e && e.message);
  }

  return {
    async stop() {
      if (!active) return join(committed, current);
      active = false;
      try {
        await SpeechRecognition.stop();
      } catch {
        /* already stopped */
      }
      try {
        const last = await SpeechRecognition.getLastPartialResult();
        if (last && last.available && last.text && !current) current = last.text;
      } catch {
        /* nothing cached */
      }
      await finish();
      const text = join(committed, current);
      onEnd(text);
      return text;
    },
  };
}

async function startWeb({ lang, onText, onEnd, onError }) {
  const Rec = webRecognizer();
  if (!Rec) throw new SpeechError('unavailable');
  let committed = '';
  let interim = '';
  let active = true;
  let rec = null;

  const spawn = () => {
    rec = new Rec();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const r = ev.results[i];
        if (r.isFinal) committed = join(committed, r[0].transcript);
        else interim = join(interim, r[0].transcript);
      }
      onText(join(committed, interim));
    };
    rec.onerror = (ev) => {
      const code = errorCode(ev.error);
      if (code === 'denied' || code === 'network') {
        active = false;
        onError(new SpeechError(code, ev.error));
      }
    };
    rec.onend = () => {
      if (active) {
        committed = join(committed, interim);
        interim = '';
        try {
          spawn();
        } catch {
          active = false;
          onEnd(committed);
        }
      } else {
        onEnd(join(committed, interim));
      }
    };
    rec.start();
  };

  try {
    spawn();
  } catch (e) {
    throw new SpeechError('unavailable', e && e.message);
  }

  return {
    async stop() {
      active = false;
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
      return join(committed, interim);
    },
  };
}
