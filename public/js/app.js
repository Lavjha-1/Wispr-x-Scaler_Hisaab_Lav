import * as store from './store.js';
import { respond, newState, rupees, TYPE_HI, TYPE_EN } from './dialog.js';
import * as voice from './voice.js';
import { I, TYPE_ICON } from './icons.js';
import { renderContractor, renderReplyImport } from './contractor.js';

// ---------- state ----------
let data = store.load();
const st = newState();
const ui = {
  mode: 'idle',           // idle | listening | thinking | speaking
  heard: '', heardVia: '',
  reply: { hi: 'बोलिए, आज कहाँ काम किया?', en: 'Tap the mic and tell me about your day, in your own words.' },
  choices: [], card: null, typing: !voice.sttSupported, muted: false,
  noSpeech: 0, lastVia: 'voice', notice: '',
};

const $ = (sel, root = document) => root.querySelector(sel);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const dateOf = iso => new Date(iso + 'T00:00:00');
const dayHi = iso => { const d = dateOf(iso); return `${WD_HI[d.getDay()]} ${d.getDate()}`; };
const dayEn = iso => dateOf(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const cName = id => { const c = data.contractors.find(x => x.id === id); return c ? (c.nameHi || c.name) : ''; };
const cNameEn = id => { const c = data.contractors.find(x => x.id === id); return c ? c.name : ''; };

const CHOICE = {
  yes: { hi: 'हाँ', en: 'Yes', say: 'हाँ', cls: 'yes', icon: I.check },
  no: { hi: 'नहीं', en: 'No', say: 'नहीं', cls: 'no', icon: I.x },
  full: { hi: 'पूरा दिन', en: 'Full day', say: 'पूरा दिन', icon: I.sun },
  half: { hi: 'आधा दिन', en: 'Half day', say: 'आधा दिन', icon: I.half },
  absent: { hi: 'छुट्टी', en: 'No work', say: 'छुट्टी', icon: I.rain },
  balance: { hi: 'हिसाब', en: 'My balance', say: 'कितना बनता है', icon: I.rupee },
};
function choiceDef(key) {
  if (key.startsWith('c:')) {
    const c = data.contractors.find(x => x.id === key.slice(2));
    return c ? { hi: c.nameHi || c.name, en: c.name, say: c.nameHi || c.name, icon: I.helmet } : null;
  }
  return CHOICE[key];
}

const SAMPLES = [
  'आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, 200 एडवांस लिया',
  'राजू जी का कितना बनता है?',
  'राजू जी को हिसाब भेजो',
];

// ---------- skeleton ----------
function renderWorkerShell() {
  const main = $('#app');
  main.className = 'app worker';
  main.innerHTML = `
    <header class="top">
      <div class="brand"><span class="mark">${I.check}</span><span class="word"><b lang="hi">हिसाब</b><small>Hisaab</small></span></div>
      <div class="top-right">
        ${data.demo ? '<span class="demo-pill" title="Sample data for the demo. Reset it from the menu.">Demo data</span>' : ''}
        <span class="who" lang="hi">${esc(data.worker.nameHi || data.worker.name)}</span>
        <button class="icon-btn" id="menuBtn" aria-label="Menu">${I.menu}</button>
      </div>
    </header>
    <section class="proof" id="proof"></section>
    <section class="stage" id="stage" aria-live="polite"></section>
    <section class="week" id="week" aria-label="This week"></section>
    <section class="accounts" id="accounts" aria-label="Contractors"></section>
    <p class="footnote">Everything stays on this phone. Voice is understood on the device; the browser’s speech service turns audio into text.</p>
    <div class="dock" id="dock"></div>
    <dialog id="menu" class="sheet">
      <form method="dialog">
        <h3>Menu</h3>
        <button type="button" data-act="type">${I.keyboard}<span><b lang="hi">लिखकर बताएँ</b><small>Type instead of speaking</small></span></button>
        <button type="button" data-act="mute">${I.volume}<span><b lang="hi">आवाज़ चालू / बंद</b><small>Spoken replies on or off</small></span></button>
        <button type="button" data-act="cert">${I.doc}<span><b lang="hi">काम का सर्टिफिकेट</b><small>Work record for the welfare board</small></span></button>
        <button type="button" data-act="reset">${I.replay}<span><b lang="hi">डेमो फिर से शुरू</b><small>Reset the sample data</small></span></button>
        <button class="close" value="close">Close</button>
      </form>
    </dialog>`;
  updateAll();
}

function updateAll() { updateProof(); updateStage(); updateWeek(); updateAccounts(); updateDock(); }

// ---------- proof ring ----------
function updateProof() {
  const el = $('#proof'); if (!el) return;
  const done = store.confirmedDays(data);
  const waiting = store.pendingDays(data);
  const pct = Math.min(1, done / store.GOAL_DAYS);
  const R = 34, C = 2 * Math.PI * R;
  const reached = done >= store.GOAL_DAYS;
  el.className = 'proof' + (reached ? ' reached' : '');
  el.innerHTML = `
    <div class="ring" role="img" aria-label="${done} of ${store.GOAL_DAYS} confirmed days">
      <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="${R}" class="track"/><circle cx="40" cy="40" r="${R}" class="fill" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
      <span><b>${done}</b><small>/${store.GOAL_DAYS}</small></span>
    </div>
    <div class="proof-text">
      ${reached
        ? `<p class="hi" lang="hi">90 दिन पूरे! बोर्ड में नाम लिखवा सकते हैं</p><p class="en">Ready to apply to the Construction Workers Welfare Board</p>
           <a class="pill-btn" href="#/certificate">${I.doc}<span lang="hi">सर्टिफिकेट देखें</span></a>`
        : `<p class="hi" lang="hi">${done} पक्के दिन, ${store.GOAL_DAYS - done} और चाहिए</p>
           <p class="en">Contractor-confirmed work days toward welfare board registration</p>
           ${waiting ? `<p class="wait"><i></i><span><span lang="hi">${waiting} दिन ठेकेदार की हाँ का इंतज़ार</span><small>${waiting} days waiting for the contractor’s confirmation</small></span></p>` : ''}`}
    </div>`;
}

// ---------- stage ----------
function slotChips(d, saved) {
  if (!d) return '';
  const c = d.contractor ? cName(d.contractor) : (d.pendingNewName || '');
  const dateHi = ['आज', 'कल', 'परसों'][d.date ?? 0];
  const chip = (icon, label, filled, extra = '') => `<span class="chip ${filled ? 'on' : 'off'} ${extra}">${icon}<span lang="hi">${esc(label)}</span></span>`;
  return `<div class="slots ${saved ? 'saved' : ''}">
    ${chip(I.cal, saved ? dayHi(saved.date) : dateHi, true)}
    ${chip(I.helmet, c || 'ठेकेदार ?', !!c)}
    ${chip(TYPE_ICON[d.type] || I.sun, d.type ? TYPE_HI[d.type] : 'दिन ?', !!d.type)}
    ${d.overtime ? chip(I.clock, `${d.overtime} घंटे OT`, true) : ''}
    ${chip(I.rupee, d.advance ? `${rupees(d.advance)} एडवांस` : (d.loose ? `${rupees(d.loose)} ?` : 'एडवांस नहीं'), !!d.advance || d.advance === 0, d.advance ? '' : 'muted')}
  </div>`;
}

function updateStage() {
  const el = $('#stage'); if (!el) return;
  const draft = st.draft;
  const card = ui.card;
  let body = '';
  if (ui.heard) body += `<p class="heard"><span class="via">${ui.heardVia === 'voice' ? I.ear : ui.heardVia === 'text' ? I.keyboard : I.check}</span><q lang="hi">${esc(ui.heard)}</q></p>`;
  body += `<p class="say-hi" lang="hi">${esc(ui.reply.hi)}</p><p class="say-en">${esc(ui.reply.en)}</p>`;
  if (ui.notice) body += `<p class="notice">${esc(ui.notice)}</p>`;
  if (draft) body += slotChips(draft);
  else if (card && card.type === 'saved') body += slotChips(card.entry, card.entry);
  if (ui.choices.length) {
    body += `<div class="choices">${ui.choices.map(k => { const c = choiceDef(k); return c ? `<button class="choice ${c.cls || ''}" data-say="${esc(c.say)}">${c.icon || ''}<span><b lang="hi">${esc(c.hi)}</b><small>${esc(c.en)}</small></span></button>` : ''; }).join('')}</div>`;
  }
  if (card && card.type === 'balance') body += balanceCard(card.contractor);
  if (card && card.type === 'share') body += shareCard(card.contractor);
  if (!ui.heard && !draft && !card) {
    body += `<div class="samples"><p class="label">Try saying <span lang="hi">· ऐसे बोलिए</span></p>${SAMPLES.map(s => `<button class="sample" data-say="${esc(s)}" lang="hi">“${esc(s)}”</button>`).join('')}</div>`;
  }
  el.innerHTML = body;
  el.dataset.mode = ui.mode;
}

function balanceCard(cid) {
  const b = store.balance(data, cid);
  const rows = b.entries.map(e => `
    <li class="${e.status}">
      <span class="d" lang="hi">${dayHi(e.date)}</span>
      <span class="t">${TYPE_ICON[e.type]}<span lang="hi">${TYPE_HI[e.type]}</span>${e.overtime ? `<em>+${e.overtime}h</em>` : ''}</span>
      <span class="a">${e.advance ? `<em class="adv">−${rupees(e.advance)}</em>` : ''}${rupees(store.entryEarning(e, b.contractor))}</span>
      <i class="dot" title="${e.status}"></i>
    </li>`).join('');
  return `<div class="card balance">
    <div class="card-head"><span>${I.helmet}<b lang="hi">${esc(cName(cid))} जी</b> · ${esc(b.contractor.site || '')}</span><small>${rupees(b.contractor.rate)}/day${b.since ? ` · since ${dayEn(b.since)}` : ''}</small></div>
    ${rows ? `<ul class="rows">${rows}</ul>` : '<p class="empty" lang="hi">पिछले भुगतान के बाद कोई काम दर्ज नहीं।</p>'}
    <div class="sum">
      <span>Earned <b>${rupees(b.earned)}</b></span>
      ${b.advance ? `<span>Advance <b>−${rupees(b.advance)}</b></span>` : ''}
      ${b.carry ? `<span>Unpaid before <b>+${rupees(b.carry)}</b></span>` : ''}
    </div>
    <div class="due"><span lang="hi">बनता है</span><b>${rupees(b.due)}</b></div>
    <div class="legend"><span><i class="dot confirmed"></i>confirmed</span><span><i class="dot pending"></i>waiting</span><span><i class="dot disputed"></i>disputed</span></div>
    ${b.entries.some(e => e.status !== 'confirmed') ? `<button class="wide-btn" data-say="${esc(cName(cid))} जी को हिसाब भेजो">${I.send}<span lang="hi">${esc(cName(cid))} जी को भेजें</span></button>` : ''}
  </div>`;
}

function shareLinks(cid) {
  const payload = store.contractorPayload(data, cid);
  const base = location.href.split('#')[0];
  const link = `${base}#/t/${store.encode(payload)}`;
  const c = data.contractors.find(x => x.id === cid);
  const name = data.worker.name;
  const msg = `ನಮಸ್ಕಾರ ${c.nameKn || c.name}. ${name} ಅವರ ಕೆಲಸದ ಲೆಕ್ಕ: ${payload.e.length} ದಿನ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ.\nनमस्ते ${c.nameHi || c.name} जी, ${data.worker.nameHi || name} का ${payload.e.length} दिन का हिसाब। कृपया देखकर हाँ कीजिए।\n${link}`;
  return { link, wa: `https://wa.me/${c.phone || ''}?text=${encodeURIComponent(msg)}`, count: payload.e.length };
}

function shareCard(cid) {
  const s = shareLinks(cid);
  return `<div class="card share">
    <div class="card-head"><span>${I.send}<b lang="hi">${esc(cName(cid))} जी को ${s.count} दिन</b></span><small>They open it, check each day, tap confirm.</small></div>
    <a class="wa-btn" href="${esc(s.wa)}" target="_blank" rel="noopener">${I.wa}<span lang="hi">व्हाट्सऐप पर भेजें</span></a>
    <div class="row2">
      <button class="ghost-btn" data-copy="${esc(s.link)}">${I.copy}<span>Copy link</span></button>
      <a class="ghost-btn" href="${esc('#/t/' + s.link.split('#/t/')[1])}">${I.helmet}<span>Open as contractor <small>(demo)</small></span></a>
    </div>
  </div>`;
}

// ---------- week ----------
function updateWeek() {
  const el = $('#week'); if (!el) return;
  const today = new Date();
  let tiles = '';
  for (let i = 6; i >= 0; i--) {
    const d = store.addDays(today, -i);
    const iso = store.isoDate(d);
    const e = data.entries.find(x => x.date === iso);
    const fresh = ui.card && ui.card.type === 'saved' && ui.card.entry.date === iso;
    tiles += `<div class="tile ${e ? e.type + ' ' + e.status : 'none'} ${i === 0 ? 'today' : ''} ${fresh ? 'fresh' : ''}" title="${dayEn(iso)}${e ? ': ' + TYPE_EN[e.type] + ', ' + e.status : ''}">
      <span class="wd" lang="hi">${i === 0 ? 'आज' : WD_HI[d.getDay()]}</span>
      <span class="ic">${e ? TYPE_ICON[e.type] : '<i class="blank"></i>'}</span>
      <i class="dot"></i>
    </div>`;
  }
  el.innerHTML = `<div class="sec-head"><h2 lang="hi">यह हफ़्ता</h2><span>This week</span></div><div class="tiles">${tiles}</div>`;
}

// ---------- accounts ----------
function updateAccounts() {
  const el = $('#accounts'); if (!el) return;
  const cards = data.contractors.map(c => {
    const b = store.balance(data, c.id);
    const waiting = data.entries.filter(e => e.contractor === c.id && e.status === 'pending').length;
    return `<article class="acct">
      <div class="acct-main"><span class="avatar">${esc((c.name || '?')[0])}</span>
        <div><b lang="hi">${esc(c.nameHi || c.name)} जी</b><small>${esc(c.site || 'site')} · ${rupees(c.rate)}/day</small></div>
        <div class="acct-due"><b>${rupees(b.due)}</b><small lang="hi">${b.due ? 'बनता है' : 'बराबर'}</small></div>
      </div>
      <div class="acct-actions">
        <button data-say="${esc(c.nameHi || c.name)} जी का कितना बनता है">${I.rupee}<span lang="hi">हिसाब सुनें</span></button>
        <button data-say="${esc(c.nameHi || c.name)} जी को हिसाब भेजो" ${waiting ? '' : 'disabled'}>${I.send}<span lang="hi">भेजें${waiting ? ` · ${waiting}` : ''}</span></button>
      </div>
    </article>`;
  }).join('');
  el.innerHTML = `<div class="sec-head"><h2 lang="hi">ठेकेदार</h2><span>Contractors</span></div>${cards}`;
}

// ---------- dock ----------
function updateDock() {
  const el = $('#dock'); if (!el) return;
  const labels = {
    idle: ['बोलिए', voice.sttSupported ? 'Tap to speak' : 'Voice needs Chrome or Edge'],
    listening: ['सुन रहा हूँ…', 'Listening. Tap to finish'],
    thinking: ['समझ रहा हूँ…', 'Understanding'],
    speaking: ['बोल रहा हूँ…', 'Tap to interrupt'],
  };
  const [hi, en] = labels[ui.mode];
  el.dataset.mode = ui.mode;
  el.innerHTML = `
    ${ui.typing ? `<form class="typebar" id="typebar"><input id="typed" lang="hi" autocomplete="off" placeholder="जैसे: आज राजू के यहाँ पूरा दिन" aria-label="Type what you would say"><button aria-label="Send">${I.send}</button></form>` : ''}
    <div class="dock-row">
      <button class="side-btn" id="replayBtn" aria-label="Replay the last reply" ${ui.reply ? '' : 'disabled'}>${ui.muted ? I.mute : I.replay}</button>
      <button class="mic" id="micBtn" aria-label="${ui.mode === 'listening' ? 'Stop listening' : 'Start speaking'}" ${voice.sttSupported ? '' : 'data-off="1"'}>
        <span class="rings"><i></i><i></i><i></i></span>
        <span class="core">${ui.mode === 'speaking' || ui.mode === 'listening' ? I.stop : I.mic}</span>
        <span class="bars"><i></i><i></i><i></i><i></i><i></i></span>
      </button>
      <button class="side-btn ${ui.typing ? 'on' : ''}" id="typeBtn" aria-label="Type instead">${I.keyboard}</button>
    </div>
    <p class="dock-label"><b lang="hi">${hi}</b><small>${en}</small></p>`;
}

function setMode(m) { ui.mode = m; updateDock(); const s = $('#stage'); if (s) s.dataset.mode = m; }

// ---------- conversation ----------
async function handleInput(alts, via) {
  if (!alts || !alts.length || !alts[0].trim()) return;
  voice.stopSpeaking();
  ui.heard = alts[0]; ui.heardVia = via; ui.lastVia = via; ui.notice = '';
  ui.card = null; ui.choices = [];
  setMode('thinking'); updateStage();
  await new Promise(r => setTimeout(r, 380));
  const r = respond(alts, st, data);
  store.save(data);
  ui.reply = r.reply;
  ui.choices = r.choices || [];
  for (const e of r.effects || []) {
    if (e.type === 'saved') ui.card = { type: 'saved', entry: e.entry };
    if (e.type === 'balance' || e.type === 'paid') ui.card = { type: 'balance', contractor: e.contractor };
    if (e.type === 'share') ui.card = { type: 'share', contractor: e.contractor };
  }
  if (r.reply && r.choices && r.choices.includes('full') && !r.expect) ui.noSpeech = 0;
  updateAll();
  await speakReply(r.expect && via === 'voice');
}

async function speakReply(thenListen) {
  if (ui.muted || !voice.canSpeak('hi-IN')) {
    setMode('idle');
    if (!ui.muted && voice.ttsSupported && !voice.canSpeak('hi-IN')) { ui.notice = 'This browser has no Hindi voice installed, so replies are shown, not spoken.'; updateStage(); }
    if (thenListen) startListening();
    return;
  }
  setMode('speaking');
  await voice.speak(ui.reply.hi, 'hi-IN');
  if (ui.mode !== 'speaking') return; // user interrupted
  setMode('idle');
  if (thenListen) startListening();
}

function startListening() {
  if (!voice.sttSupported) { ui.typing = true; updateDock(); $('#typed')?.focus(); return; }
  voice.stopSpeaking();
  ui.notice = '';
  setMode('listening');
  voice.listen({
    lang: 'hi-IN',
    onInterim: t => { ui.heard = t; ui.heardVia = 'voice'; const q = $('#stage .heard q'); if (q) q.textContent = t; else updateStage(); },
    onFinal: alts => { ui.noSpeech = 0; handleInput(alts, 'voice'); },
    onError: code => onVoiceError(code),
    onEnd: finalSent => { if (!finalSent && ui.mode === 'listening') { setMode('idle'); updateStage(); } },
  });
}

function onVoiceError(code) {
  if (code === 'aborted') return;
  const M = {
    'no-speech': ['कुछ सुनाई नहीं दिया। माइक दबाकर फिर से बोलिए।', 'I heard nothing. Tap the mic and try again.'],
    'audio-capture': ['माइक नहीं मिला। नीचे लिखकर भी बता सकते हैं।', 'No microphone found. You can type below instead.'],
    'not-allowed': ['माइक की इजाज़त नहीं मिली। ब्राउज़र में माइक चालू कीजिए, या लिखकर बताइए।', 'Microphone permission was blocked. Allow it in the browser, or type below.'],
    'service-not-allowed': ['इस ब्राउज़र में आवाज़ पहचान बंद है। लिखकर बताइए।', 'Speech recognition is disabled in this browser. Please type below.'],
    network: ['आवाज़ पहचान के लिए इंटरनेट चाहिए। लिखकर भी बता सकते हैं।', 'Speech recognition needs internet in this browser. You can type below.'],
    'language-not-supported': ['इस ब्राउज़र में हिंदी पहचान नहीं है। लिखकर बताइए।', 'This browser cannot recognise Hindi. Please type below.'],
  };
  const [hi, en] = M[code] || ['कुछ गड़बड़ हुई। फिर से कोशिश कीजिए।', 'Something went wrong. Please try again.'];
  ui.reply = { hi, en };
  if (code === 'no-speech') {
    ui.noSpeech += 1;
    if (ui.noSpeech >= 2) { ui.choices = st.awaiting === 'confirm' ? ['yes', 'no'] : ['full', 'half', 'absent']; ui.reply = { hi: 'शोर ज़्यादा है? नीचे बटन दबाइए।', en: 'Too noisy? Tap a button below instead.' }; }
  } else if (code !== 'busy') ui.typing = true;
  setMode('idle'); updateStage(); updateDock();
  if (!ui.muted && voice.canSpeak('hi-IN') && code === 'no-speech') voice.speak(ui.reply.hi);
}

// ---------- celebration ----------
function celebrate() {
  const ov = document.createElement('div');
  ov.className = 'celebrate';
  ov.innerHTML = `<div class="cel-card" role="dialog" aria-label="90 days complete">
    <div class="cel-ring"><b>90</b><small lang="hi">दिन</small></div>
    <h2 lang="hi">बधाई हो! 90 दिन पूरे।</h2>
    <p>${esc(data.worker.name)} now has 90 contractor-confirmed work days, enough to apply to the Construction Workers Welfare Board.</p>
    <a class="wide-btn" href="#/certificate">${I.doc}<span lang="hi">सर्टिफिकेट देखें</span></a>
    <button class="ghost-btn" data-close>Later</button>
  </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]') || e.target.closest('a')) ov.remove(); });
  data.celebrated = true; store.save(data);
  if (!ui.muted) voice.speak('बधाई हो! आपके 90 दिन पूरे हो गए। अब आप वेलफेयर बोर्ड में नाम लिखवा सकते हैं।');
}

// ---------- certificate ----------
function renderCertificate() {
  const main = $('#app');
  main.className = 'app cert-view';
  const today = new Date();
  const from = store.isoDate(store.addDays(today, -365));
  const list = data.entries.filter(e => e.status === 'confirmed' && e.type !== 'absent' && e.date >= from).sort((a, b) => a.date.localeCompare(b.date));
  const n = list.length;
  const by = {};
  for (const e of list) by[e.contractor] = (by[e.contractor] || 0) + 1;
  const ready = n >= store.GOAL_DAYS;
  main.innerHTML = `
    <div class="cert-bar no-print"><a class="icon-btn" href="#/" aria-label="Back">${I.back}</a><span>Work record</span><button class="pill-btn" id="printBtn">${I.print}<span>Save as PDF</span></button></div>
    <article class="cert">
      <header><span class="mark">${I.check}</span><div><h1>Work Record</h1><p lang="hi">काम का प्रमाण · ಕೆಲಸದ ದಾಖಲೆ</p></div></header>
      <dl>
        <div><dt>Worker</dt><dd>${esc(data.worker.name)} <span lang="hi">(${esc(data.worker.nameHi || '')})</span></dd></div>
        <div><dt>Home district</dt><dd>${esc(data.worker.home || '')}</dd></div>
        <div><dt>Period</dt><dd>${list.length ? dayEn(list[0].date) + ' – ' + dayEn(list[n - 1].date) : '–'}</dd></div>
        <div><dt>Confirmed work days</dt><dd class="big ${ready ? 'ok' : ''}">${n} <small>${ready ? 'meets the 90-day requirement' : `of 90 needed`}</small></dd></div>
      </dl>
      <h2>By contractor</h2>
      <ul class="by">${Object.entries(by).map(([cid, k]) => { const c = data.contractors.find(x => x.id === cid); return `<li><b>${esc(c ? c.name : cid)}</b><span>${esc(c?.site || '')}</span><span>${k} days</span></li>`; }).join('')}</ul>
      <h2>Day-by-day</h2>
      <table><thead><tr><th>Date</th><th>Contractor</th><th>Work</th><th>Confirmed</th></tr></thead>
      <tbody>${list.map(e => `<tr><td>${dayEn(e.date)}</td><td>${esc(cNameEn(e.contractor))}</td><td>${TYPE_EN[e.type]}</td><td>${e.confirmedAt ? dayEn(e.confirmedAt) : 'yes'}</td></tr>`).join('')}</tbody></table>
      <footer>
        <p>Each day was logged by the worker by voice on the day it happened, and confirmed by the contractor through a link they opened. Generated by Hisaab on ${dayEn(store.isoDate(today))}.</p>
        <p class="disclaimer">This is a supporting record, not an official government certificate. ${data.demo ? 'This copy contains demo data.' : ''}</p>
      </footer>
    </article>`;
}

// ---------- routing ----------
function route() {
  const h = location.hash || '#/';
  document.body.dataset.route = h.split('/')[1] || 'home';
  if (h.startsWith('#/t/')) return renderContractor($('#app'), h.slice(4));
  if (h.startsWith('#/r/')) {
    const res = renderReplyImport($('#app'), h.slice(4), data);
    if (res && res.ok) {
      store.save(data);
      setTimeout(() => {
        location.hash = '#/';
        if (res.after >= store.GOAL_DAYS && res.before < store.GOAL_DAYS && !data.celebrated) setTimeout(celebrate, 400);
        else if (!ui.muted && res.after > res.before) voice.speak(`${res.after - res.before} दिन पक्के हो गए। अब ${res.after} दिन पक्के हैं।`);
      }, 2200);
    }
    return;
  }
  if (h.startsWith('#/certificate')) return renderCertificate();
  renderWorkerShell();
}

// ---------- events ----------
document.addEventListener('click', async e => {
  const t = e.target.closest('button, a');
  if (!t) return;
  if (t.id === 'micBtn') {
    if (!voice.sttSupported) { ui.typing = true; ui.reply = { hi: 'इस ब्राउज़र में आवाज़ पहचान नहीं है। नीचे लिखकर बताइए।', en: 'This browser has no speech recognition. Open in Chrome or Edge to speak, or type below.' }; updateStage(); updateDock(); $('#typed')?.focus(); return; }
    if (ui.mode === 'listening') { voice.stopListening(); return; }
    if (ui.mode === 'speaking') { voice.stopSpeaking(); setMode('idle'); }
    startListening();
    return;
  }
  if (t.id === 'replayBtn') {
    if (ui.muted) { ui.muted = false; updateDock(); }
    if (ui.mode === 'speaking') { voice.stopSpeaking(); setMode('idle'); return; }
    speakReply(false); return;
  }
  if (t.id === 'typeBtn') { ui.typing = !ui.typing; updateDock(); if (ui.typing) $('#typed')?.focus(); return; }
  if (t.id === 'menuBtn') { $('#menu').showModal(); return; }
  if (t.id === 'printBtn') { window.print(); return; }
  if (t.dataset.say) { e.preventDefault(); voice.abortListening(); handleInput([t.dataset.say], t.classList.contains('sample') ? 'text' : 'tap'); return; }
  if (t.dataset.copy) {
    try { await navigator.clipboard.writeText(t.dataset.copy); t.querySelector('span').textContent = 'Copied'; } catch { prompt('Copy this link', t.dataset.copy); }
    return;
  }
  const act = t.dataset.act;
  if (act) {
    $('#menu')?.close();
    if (act === 'type') { ui.typing = true; updateDock(); $('#typed')?.focus(); }
    if (act === 'mute') { ui.muted = !ui.muted; voice.stopSpeaking(); updateDock(); }
    if (act === 'cert') location.hash = '#/certificate';
    if (act === 'reset') { if (confirm('Reset all demo data on this device?')) { data = store.reset(); Object.assign(st, newState()); ui.card = null; ui.heard = ''; ui.choices = []; ui.reply = { hi: 'बोलिए, आज कहाँ काम किया?', en: 'Tap the mic and tell me about your day, in your own words.' }; renderWorkerShell(); } }
  }
});

document.addEventListener('submit', e => {
  if (e.target.id === 'typebar') {
    e.preventDefault();
    const v = $('#typed').value.trim();
    if (v) { handleInput([v], 'text'); }
  }
});

// keep data fresh if another tab (the contractor demo) changes it
window.addEventListener('storage', ev => { if (ev.key === 'hisaab.v1') { data = store.load(); if ((location.hash || '#/') === '#/') updateAll(); } });
window.addEventListener('hashchange', () => { if (location.hash === '#/' || location.hash === '') data = store.load(); route(); });
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && document.body.dataset.route === 'home' && !['INPUT', 'TEXTAREA', 'BUTTON'].includes(document.activeElement.tagName)) {
    e.preventDefault(); $('#micBtn')?.click();
  }
});

route();
