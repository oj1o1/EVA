// Voice check-in: speech to text in, spoken reply out.
// Inside Claude it uses Claude's dictation + text-to-speech; elsewhere the browser's Web Speech API.

const LANG = { hi: 'hi-IN', mr: 'mr-IN', en: 'en-IN' };

function browserDictation(getLang) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  let rec = null;
  const cb = { partial: () => {}, final: () => {}, state: () => {} };
  return {
    start() {
      rec = new SR();
      rec.lang = LANG[getLang()] || 'hi-IN';
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          (res.isFinal ? cb.final : cb.partial)({ text: res[0].transcript });
        }
      };
      rec.onstart = () => cb.state({ state: 'listening' });
      rec.onend = () => cb.state({ state: 'idle' });
      rec.onerror = (ev) => cb.state({ state: 'idle', reason: ev.error });
      rec.start();
      return Promise.resolve();
    },
    stop() { rec && rec.stop(); return Promise.resolve(); },
    onPartial(f) { cb.partial = f; },
    onFinal(f) { cb.final = f; },
    onState(f) { cb.state = f; },
  };
}

function browserTts() {
  if (!window.speechSynthesis) return null;
  return {
    speak(text, o = {}) {
      return new Promise((res, rej) => {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = LANG[o.language] || 'en-IN';
        u.onend = res;
        u.onerror = rej;
        speechSynthesis.speak(u);
      });
    },
  };
}

/** Resolves {dictation, tts}; either may be null when the environment can't provide it. */
export async function getVoice(getLang) {
  const use = window.claude && window.claude.use;
  if (use) {
    const [dictation, tts] = await Promise.all([use('dictation').catch(() => null), use('tts').catch(() => null)]);
    return { dictation, tts };
  }
  return { dictation: browserDictation(getLang), tts: browserTts() };
}
