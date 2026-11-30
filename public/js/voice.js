// Browser speech: recognition (Web Speech API) and spoken replies (speechSynthesis).
// No keys. Where the browser has no recogniser, the app falls back to typing.

const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const sttSupported = Boolean(SR);
export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

let rec = null;

/**
 * listen({lang, onInterim, onFinal, onError, onEnd})
 * onFinal receives an array of alternatives (best first) and the top confidence.
 */
export function listen({ lang = 'hi-IN', onInterim, onFinal, onError, onEnd }) {
  if (!SR) { onError && onError('unsupported'); return null; }
  stopListening();
  rec = new SR();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 4;
  let finalSent = false;
  rec.onresult = ev => {
    let interim = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) {
        const alts = [];
        for (let j = 0; j < r.length; j++) alts.push(r[j].transcript.trim());
        finalSent = true;
        onFinal && onFinal(alts, r[0].confidence);
      } else interim += r[0].transcript;
    }
    if (interim && onInterim) onInterim(interim);
  };
  rec.onerror = ev => { onError && onError(ev.error || 'error'); };
  rec.onend = () => { const r = rec; rec = null; onEnd && onEnd(finalSent, r); };
  try { rec.start(); } catch (e) { onError && onError('busy'); return null; }
  return rec;
}

export function stopListening() {
  if (rec) { try { rec.stop(); } catch { /* already stopped */ } }
}
export function abortListening() {
  if (rec) { const r = rec; rec = null; r.onend = null; r.onresult = null; r.onerror = null; try { r.abort(); } catch { /* noop */ } }
}

// ---------- speaking ----------

let voices = [];
function loadVoices() { voices = ttsSupported ? window.speechSynthesis.getVoices() : []; }
if (ttsSupported) { loadVoices(); window.speechSynthesis.onvoiceschanged = loadVoices; }

export function voiceFor(lang = 'hi-IN') {
  if (!voices.length) loadVoices();
  const base = lang.split('-')[0];
  return voices.find(v => v.lang === lang && /google/i.test(v.name))
    || voices.find(v => v.lang === lang)
    || voices.find(v => v.lang && v.lang.toLowerCase().startsWith(base))
    || null;
}
export function canSpeak(lang = 'hi-IN') { return ttsSupported && Boolean(voiceFor(lang)); }

export function speak(text, lang = 'hi-IN') {
  return new Promise(resolve => {
    if (!ttsSupported) return resolve(false);
    const v = voiceFor(lang);
    if (!v) return resolve(false);
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/₹/g, ' ₹'));
    u.voice = v; u.lang = v.lang; u.rate = 0.95; u.pitch = 1;
    let done = false;
    const finish = ok => { if (!done) { done = true; clearTimeout(guard); resolve(ok); } };
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    // some engines never fire onend; don't hang the conversation
    const guard = setTimeout(() => finish(true), Math.min(20000, 2500 + text.length * 90));
    window.speechSynthesis.speak(u);
  });
}
export function stopSpeaking() { if (ttsSupported) window.speechSynthesis.cancel(); }
export function isSpeaking() { return ttsSupported && window.speechSynthesis.speaking; }
