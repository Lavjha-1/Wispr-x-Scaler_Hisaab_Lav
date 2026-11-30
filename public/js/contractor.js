// The contractor's side: opened from the WhatsApp link. Needs no account and
// no app; everything it needs is inside the link. Kannada by default.
import { decode, encode, applyReply } from './store.js';
import { I, TYPE_ICON } from './icons.js';
import { listen, stopListening, sttSupported } from './voice.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');

// Kannada strings are short, plain phrases; see README (native-speaker review advised).
const T = {
  kn: {
    title: 'ಕೆಲಸದ ಲೆಕ್ಕ', intro: 'ಪ್ರತಿ ದಿನವನ್ನು ಪರಿಶೀಲಿಸಿ', worker: 'ಕೆಲಸಗಾರ', full: 'ಪೂರ್ಣ ದಿನ', half: 'ಅರ್ಧ ದಿನ', absent: 'ರಜೆ',
    ot: 'ಓವರ್‌ಟೈಮ್', hours: 'ಗಂಟೆ', adv: 'ಮುಂಗಡ', ok: 'ಸರಿ', wrong: 'ತಪ್ಪು', all: 'ಎಲ್ಲವೂ ಸರಿ', due: 'ಒಟ್ಟು ಬಾಕಿ',
    perDay: 'ದಿನಕ್ಕೆ', send: 'ಉತ್ತರ ಕಳುಹಿಸಿ', thanks: 'ಧನ್ಯವಾದಗಳು', left: 'ಉಳಿದಿದೆ',
    say: 'ಮೈಕ್ ಒತ್ತಿ ಹೇಳಿ', sayEx: '“ಎಲ್ಲವೂ ಸರಿ”', listening: 'ಕೇಳುತ್ತಿದೆ…', wrongTap: 'ತಪ್ಪಾದ ದಿನದ ಮೇಲೆ ✗ ಒತ್ತಿ', again: 'ಮತ್ತೆ ಹೇಳಿ',
  },
  hi: {
    title: 'काम का हिसाब', intro: 'हर दिन देखकर हाँ या ना कीजिए', worker: 'मज़दूर', full: 'पूरा दिन', half: 'आधा दिन', absent: 'छुट्टी',
    ot: 'ओवरटाइम', hours: 'घंटे', adv: 'एडवांस', ok: 'सही', wrong: 'गलत', all: 'सब सही', due: 'कुल बाकी',
    perDay: 'रोज़', send: 'जवाब भेजें', thanks: 'धन्यवाद', left: 'बाकी',
    say: 'माइक दबाकर बोलिए', sayEx: '“सब सही है”', listening: 'सुन रहा हूँ…', wrongTap: 'गलत दिन पर ✗ दबाइए', again: 'फिर से बोलिए',
  },
  en: {
    title: 'Work record', intro: 'Check each day and confirm', worker: 'Worker', full: 'Full day', half: 'Half day', absent: 'No work',
    ot: 'Overtime', hours: 'h', adv: 'Advance', ok: 'Correct', wrong: 'Wrong', all: 'All correct', due: 'Total due',
    perDay: 'per day', send: 'Send reply', thanks: 'Thank you', left: 'left',
    say: 'Tap the mic and say', sayEx: '“All correct”', listening: 'Listening…', wrongTap: 'Tap ✗ on the wrong day', again: 'Please say it again',
  },
};
const LANG_ATTR = { kn: 'kn', hi: 'hi', en: 'en' };
const SR_LANG = { kn: 'kn-IN', hi: 'hi-IN', en: 'en-IN' };

// The contractor's spoken answer: "all correct" in Kannada, Hindi or English.
export function contractorIntent(text) {
  const t = String(text || '').toLowerCase();
  const wrong = /ತಪ್ಪು|ಇಲ್ಲ|tappu|galat|गलत|नहीं|wrong|\bno\b/.test(t);
  const ok = /ಸರಿ|ಹೌದು|ಓಕೆ|sari|houdu|sahi|सही|हाँ|हां|ठीक|correct|right|\bok\b|okay|yes|confirm/.test(t);
  if (wrong) return 'wrong';
  if (ok) return 'all';
  return 'unknown';
}

function valid(p) {
  return p && typeof p === 'object' && typeof p.w === 'string' && typeof p.c === 'string' && Array.isArray(p.e)
    && p.e.length <= 120 && p.e.every(r => Array.isArray(r) && typeof r[0] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r[1]) && ['full', 'half', 'absent'].includes(r[2]));
}

function badLink(main, msg) {
  main.className = 'app tview';
  main.innerHTML = `<div class="tv-wrap"><div class="card empty-state"><span class="big-ic">${I.x}</span><h2>Link not readable</h2><p>${esc(msg)}</p><a class="ghost-btn" href="#/">Open Hisaab</a></div></div>`;
}

export function renderContractor(main, raw) {
  let p;
  try { p = decode(raw); } catch { return badLink(main, 'This link looks incomplete. Ask the worker to send it again.'); }
  if (!valid(p)) return badLink(main, 'This link looks incomplete. Ask the worker to send it again.');
  let lang = ['kn', 'hi', 'en'].includes(p.lang) ? p.lang : 'kn';
  const verdict = {};
  let sent = false;
  let heard = '', listening = false, note = '';

  const dateLabel = iso => new Date(iso + 'T00:00:00').toLocaleDateString(lang === 'kn' ? 'kn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const earn = r => (r[2] === 'full' ? p.rate : r[2] === 'half' ? p.rate / 2 : 0) + r[3] * Math.round(p.rate / 8);

  function draw() {
    const t = T[lang];
    const decided = p.e.filter(r => verdict[r[0]]).length;
    const total = p.e.reduce((s, r) => s + earn(r) - r[4], 0);
    main.className = 'app tview';
    main.innerHTML = `
      <div class="tv-wrap" lang="${LANG_ATTR[lang]}">
        <header class="tv-head">
          <div class="brand"><span class="mark">${I.check}</span><span class="word"><b>Hisaab</b><small>${t.title}</small></span></div>
          <div class="langs" role="group" aria-label="Language">
            ${['kn', 'hi', 'en'].map(l => `<button class="${l === lang ? 'on' : ''}" data-lang="${l}">${l === 'kn' ? 'ಕನ್ನಡ' : l === 'hi' ? 'हिंदी' : 'EN'}</button>`).join('')}
          </div>
        </header>
        <section class="tv-intro card">
          <p class="who"><span class="avatar">${esc(p.w[0] || '?')}</span><span><small>${t.worker}</small><b>${esc(p.w)}</b></span></p>
          <p class="meta">${esc(p.c)} · ${esc(p.site || '')} · ${money(p.rate)} ${t.perDay}</p>
          <h1>${t.intro}</h1>
        </section>
        <ul class="tv-rows">
          ${p.e.map(r => `
            <li class="tv-row ${verdict[r[0]] || ''}">
              <div class="tv-day"><b>${dateLabel(r[1])}</b>
                <span>${TYPE_ICON[r[2]]}${t[r[2]]}${r[3] ? ` · ${t.ot} ${r[3]} ${t.hours}` : ''}${r[4] ? ` · ${t.adv} ${money(r[4])}` : ''}</span>
              </div>
              <div class="tv-amt">${money(earn(r) - r[4])}</div>
              <div class="tv-btns">
                <button class="ok ${verdict[r[0]] === 'c' ? 'on' : ''}" data-v="c" data-id="${esc(r[0])}" aria-label="${t.ok}">${I.check}<span>${t.ok}</span></button>
                <button class="bad ${verdict[r[0]] === 'd' ? 'on' : ''}" data-v="d" data-id="${esc(r[0])}" aria-label="${t.wrong}">${I.x}<span>${t.wrong}</span></button>
              </div>
            </li>`).join('')}
        </ul>
        ${!sent && sttSupported ? `<div class="tv-voice ${listening ? 'on' : ''}">
          <button class="tv-mic" id="tvMic" aria-label="${t.say}">${listening ? I.stop : I.mic}</button>
          <div><b>${listening ? t.listening : t.say}</b><span>${heard ? `“${esc(heard)}”` : t.sayEx}</span>${note ? `<em>${esc(note)}</em>` : ''}</div>
        </div>` : ''}
        <div class="tv-foot card">
          <div class="due"><span>${t.due}</span><b>${money(total)}</b></div>
          ${sent ? replyBlock(t) : `
          <button class="ghost-btn" data-all>${I.check}<span>${t.all}</span></button>
          <button class="wide-btn" data-send ${decided === p.e.length ? '' : 'disabled'}>${I.send}<span>${t.send}${decided < p.e.length ? ` · ${p.e.length - decided} ${t.left}` : ''}</span></button>`}
        </div>
      </div>`;
  }

  function replyBlock(t) {
    const reply = { v: 1, c: p.cid, r: p.e.map(r => [r[0], verdict[r[0]]]) };
    const base = location.href.split('#')[0];
    const link = `${base}#/r/${encode(reply)}`;
    const ok = reply.r.filter(x => x[1] === 'c').length;
    const msg = `${p.c}: ${ok}/${p.e.length} ✓\n${link}`;
    return `<p class="thanks">${I.check}<b>${t.thanks}</b></p>
      <a class="wa-btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${I.wa}<span>WhatsApp → ${esc(p.w)}</span></a>
      <a class="ghost-btn" href="#/r/${esc(link.split('#/r/')[1])}">${I.back}<span>Back to ${esc(p.w)}’s phone <small>(demo)</small></span></a>`;
  }

  main.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lang) { lang = b.dataset.lang; draw(); return; }
    if (b.dataset.v) { verdict[b.dataset.id] = b.dataset.v; draw(); return; }
    if (b.hasAttribute('data-all')) { p.e.forEach(r => { verdict[r[0]] = 'c'; }); draw(); return; }
    if (b.hasAttribute('data-send')) { sent = true; draw(); }
    if (b.id === 'tvMic') {
      if (listening) { stopListening(); return; }
      heard = ''; note = ''; listening = true; draw();
      listen({
        lang: SR_LANG[lang],
        onInterim: x => { heard = x; const sp = main.querySelector('.tv-voice span'); if (sp) sp.textContent = `“${x}”`; },
        onFinal: alts => {
          listening = false; heard = alts[0] || '';
          const intent = alts.map(contractorIntent).find(x => x !== 'unknown') || 'unknown';
          if (intent === 'all') { p.e.forEach(r => { verdict[r[0]] = 'c'; }); sent = true; }
          else note = intent === 'wrong' ? T[lang].wrongTap : T[lang].again;
          draw();
        },
        onError: () => { listening = false; note = T[lang].again; draw(); },
        onEnd: () => { if (listening) { listening = false; draw(); } },
      });
    }
  };
  draw();
}

// Back on the worker's phone: apply the contractor's answers.
export function renderReplyImport(main, raw, data) {
  main.onclick = null;
  let reply;
  try { reply = decode(raw); } catch { badLink(main, 'This reply link looks incomplete.'); return { ok: false }; }
  if (!reply || !Array.isArray(reply.r)) { badLink(main, 'This reply link looks incomplete.'); return { ok: false }; }
  const known = reply.r.filter(([id]) => data.entries.some(e => e.id === id));
  if (!known.length) { badLink(main, 'This reply is for another phone. Open it on the worker’s phone.'); return { ok: false }; }
  const res = applyReply(data, reply);
  const ok = reply.r.filter(x => x[1] === 'c').length;
  const bad = reply.r.length - ok;
  const c = data.contractors.find(x => x.id === reply.c);
  main.className = 'app tview';
  main.innerHTML = `<div class="tv-wrap"><div class="card empty-state arrived">
    <span class="big-ic ok">${I.check}</span>
    <h2 lang="hi">${esc(c ? (c.nameHi || c.name) : 'ठेकेदार')} जी ने ${ok} दिन पक्के किए</h2>
    <p>${ok} confirmed${bad ? `, ${bad} marked wrong` : ''}. Confirmed days: ${res.before} → <b>${res.after}</b></p>
  </div></div>`;
  return { ok: true, ...res };
}
