// Hisaab conversation engine: a small state machine over parsed utterances.
// It is deterministic (rule based) and runs on the device. It mutates `data`
// and returns what to say, what to show and what the UI should do next.

import { parse, pickBest } from './nlu.js';
import { balance, isoDate, addDays, uid } from './store.js';

export const rupees = n => '₹' + Math.round(n).toLocaleString('en-IN');
const DATE_HI = ['आज', 'कल', 'परसों'];
const DATE_EN = ['Today', 'Yesterday', 'Day before yesterday'];
export const TYPE_HI = { full: 'पूरा दिन', half: 'आधा दिन', absent: 'छुट्टी' };
export const TYPE_EN = { full: 'full day', half: 'half day', absent: 'no work' };

export function newState() {
  return { awaiting: null, draft: null, fails: 0, lastEntryId: null, pendingName: null, after: null };
}

function say(hi, en, extra = {}) { return { reply: { hi, en }, ...extra }; }
function nameOf(data, id) { const c = data.contractors.find(x => x.id === id); return c ? c.name : ''; }
function hiOf(data, id) { const c = data.contractors.find(x => x.id === id); return c ? (c.nameHi || c.name) : ''; }

function recentContractor(data) {
  const sorted = [...data.entries].sort((a, b) => b.date.localeCompare(a.date));
  return sorted.length ? sorted[0].contractor : null;
}

function existingFor(data, date) { return data.entries.find(e => e.date === date); }

function readBack(data, draft) {
  const n = nameOf(data, draft.contractor);
  const h = hiOf(data, draft.contractor);
  const c = data.contractors.find(x => x.id === draft.contractor);
  const parts = [`${DATE_HI[draft.date]}, ${h} जी, ${TYPE_HI[draft.type]}`];
  const en = [`${DATE_EN[draft.date]}, ${n}, ${TYPE_EN[draft.type]}`];
  if (draft.overtime) { parts.push(`${draft.overtime} घंटे ओवरटाइम`); en.push(`${draft.overtime}h overtime`); }
  if (draft.advance) { parts.push(`${rupees(draft.advance)} एडवांस`); en.push(`${rupees(draft.advance)} advance`); }
  let hi = parts.join(', ') + '।';
  let enS = en.join(', ') + '.';
  const date = isoDate(addDays(new Date(), -draft.date));
  const old = existingFor(data, date);
  draft.askReplace = false;
  if (old && (old.id !== draft.replaces || draft.replaces)) {
    draft.replaces = old.id;
    draft.askReplace = true;
    hi += ` ${DATE_HI[draft.date]} का हिसाब पहले से है, ये उसकी जगह लिखूँ?`;
    enS += ` ${DATE_EN[draft.date]} is already logged. Replace it?`;
  } else if (c && draft.advance && draft.advance > c.rate * 2) {
    hi += ` ध्यान दें, एडवांस दो दिन की कमाई से ज़्यादा है। सही है?`;
    enS += ` Note: the advance is more than two days' pay. Is that right?`;
  } else {
    hi += ' सही है?';
    enS += ' Is that right?';
  }
  return { hi, en: enS };
}

// Fill the draft; ask for whatever is missing, else read back.
function advanceDraft(data, st) {
  const d = st.draft;
  if (d.pendingNewName) {
    st.awaiting = 'newContractor';
    st.pendingName = d.pendingNewName;
    return say(`${d.pendingNewName} नए ठेकेदार हैं। जोड़ दूँ?`, `${d.pendingNewName} is a new contractor. Add them?`, { expect: true, choices: ['yes', 'no'] });
  }
  if (!d.contractor) {
    st.awaiting = 'contractor';
    return say('किस ठेकेदार के यहाँ काम किया?', 'Which contractor did you work for?', { expect: true, choices: data.contractors.map(c => 'c:' + c.id) });
  }
  if (!d.type) {
    st.awaiting = 'dayType';
    return say('पूरा दिन, आधा दिन, या छुट्टी?', 'Full day, half day, or no work?', { expect: true, choices: ['full', 'half', 'absent'] });
  }
  if (d.loose && d.advance === undefined) {
    st.awaiting = 'advanceCheck';
    return say(`${rupees(d.loose)}, ये एडवांस लिया?`, `${rupees(d.loose)}: was this an advance?`, { expect: true, choices: ['yes', 'no'] });
  }
  st.awaiting = 'confirm';
  const rb = readBack(data, d);
  return say(rb.hi, rb.en, { expect: true, choices: ['yes', 'no'], draft: { ...d } });
}

function mergeSlots(data, d, s) {
  if (s.date !== undefined) d.date = s.date;
  if (s.contractor) { d.contractor = s.contractor; delete d.pendingNewName; }
  else if (s.newContractor) d.pendingNewName = s.newContractor;
  if (s.dayType) d.type = s.dayType;
  if (s.overtime !== undefined) d.overtime = s.overtime;
  if (s.advance !== undefined) { d.advance = s.advance; delete d.loose; }
  if (s.loose && s.advance === undefined && !s.overtime) {
    const big = s.loose.filter(v => v >= 50);
    if (big.length) d.loose = big[big.length - 1];
  }
  return d;
}

function commit(data, st) {
  const d = st.draft;
  const date = isoDate(addDays(new Date(), -d.date));
  if (d.replaces) data.entries = data.entries.filter(e => e.id !== d.replaces);
  const entry = {
    id: uid(), date, contractor: d.contractor, type: d.type, overtime: d.overtime || 0,
    advance: d.advance || 0, status: 'pending', source: 'voice', heard: d.heard || '', loggedAt: new Date().toISOString(),
  };
  data.entries.push(entry);
  st.lastEntryId = entry.id;
  st.awaiting = null; st.draft = null; st.fails = 0;
  const b = balance(data, d.contractor);
  const n = nameOf(data, d.contractor);
  const h = hiOf(data, d.contractor);
  return say(
    `दर्ज हो गया। ${h} जी का अब ${rupees(b.due)} बनता है।`,
    `Saved. ${n} now owes you ${rupees(b.due)}.`,
    { effects: [{ type: 'saved', entry }], expect: false },
  );
}

function pickContractorFor(data, s, purpose, st) {
  if (s.contractor) return s.contractor;
  const withDue = data.contractors.filter(c => balance(data, c.id).entries.length);
  if (withDue.length === 1) return withDue[0].id;
  st.awaiting = purpose;
  return null;
}

function balanceReply(data, cid, st) {
  st.awaiting = null; st.fails = 0;
  const b = balance(data, cid);
  const n = b.contractor.name;
  const h = b.contractor.nameHi || n;
  if (!b.entries.length && !b.carry) {
    return say(`${h} जी का अभी कुछ बाकी नहीं है।`, `Nothing is due from ${n} right now.`, { effects: [{ type: 'balance', contractor: cid }] });
  }
  let hi = `${h} जी: ${fmtDays(b.days)} दिन, ${rupees(b.contractor.rate)} रोज़`;
  let en = `${n}: ${fmtDays(b.days)} days at ${rupees(b.contractor.rate)} a day`;
  if (b.overtime) { hi += `, ${b.overtime} घंटे ओवरटाइम`; en += `, ${b.overtime}h overtime`; }
  if (b.advance) { hi += `, ${rupees(b.advance)} एडवांस काटके`; en += `, minus ${rupees(b.advance)} advance`; }
  if (b.carry) { hi += `, पिछले ${rupees(b.carry)} बाकी मिलाके`; en += `, plus ${rupees(b.carry)} still unpaid from last time`; }
  hi += `, ${rupees(b.due)} बनता है।`;
  en += `: ${rupees(b.due)} due.`;
  return say(hi, en, { effects: [{ type: 'balance', contractor: cid }], expect: false });
}
function fmtDays(d) { return Number.isInteger(d) ? String(d) : d.toString().replace('.5', '½'); }

function sendReply(data, cid, st) {
  st.awaiting = null; st.fails = 0;
  const n = nameOf(data, cid);
  const h = hiOf(data, cid);
  const open = data.entries.filter(e => e.contractor === cid && e.status !== 'confirmed');
  if (!open.length) {
    return say(`${h} जी को भेजने के लिए कुछ नया नहीं है, सब पक्का है।`, `Nothing new to send to ${n}; every day is already confirmed.`);
  }
  return say(
    `${h} जी के लिए ${open.length} दिन का हिसाब तैयार है। हरा बटन दबाकर व्हाट्सऐप पर भेजिए।`,
    `${open.length} days are ready for ${n}. Tap the green button to send on WhatsApp.`,
    { effects: [{ type: 'share', contractor: cid }], expect: false },
  );
}

function paidReply(data, cid, amount, st) {
  st.awaiting = null; st.fails = 0;
  const b = balance(data, cid);
  const n = b.contractor.name;
  const h = b.contractor.nameHi || n;
  const short = Math.max(0, b.due - amount);
  data.payments.push({ id: uid(), date: isoDate(new Date()), contractor: cid, amount, due: b.due, short, source: 'voice' });
  if (short > 0) {
    return say(
      `${rupees(amount)} मिले, ${rupees(b.due)} बनता था। ${rupees(short)} कम मिले, ये अगले हिसाब में जुड़ जाएगा।`,
      `Got ${rupees(amount)} but ${rupees(b.due)} was due. ${rupees(short)} short; it is carried to the next payday.`,
      { effects: [{ type: 'paid', contractor: cid }] },
    );
  }
  return say(`${rupees(amount)} मिल गए। ${h} जी का हिसाब बराबर।`, `Received ${rupees(amount)}. ${n} is fully settled.`, { effects: [{ type: 'paid', contractor: cid }] });
}

const HELP = say(
  'ऐसे बोलिए: "आज राजू ठेकेदार के यहाँ पूरा दिन, 200 एडवांस लिया।" या पूछिए: "राजू जी का कितना बनता है?"',
  'Say: "Today full day at Raju contractor\'s site, took 200 advance." Or ask: "How much does Raju owe me?"',
);

function notUnderstood(st) {
  st.fails += 1;
  if (st.fails >= 2) {
    return say('माफ़ कीजिए, समझ नहीं आया। नीचे के बटन दबाइए, या फिर से बोलिए।', 'Sorry, I did not get that. Tap a button below, or try again.', { expect: false, choices: st.awaiting === 'dayType' ? ['full', 'half', 'absent'] : ['full', 'half', 'absent', 'balance'] });
  }
  return say('समझ नहीं आया, एक बार फिर बोलिए। जैसे: "आज राजू के यहाँ पूरा दिन।"', 'I did not catch that. Please say it again, like: "Today, full day at Raju\'s."', { expect: true });
}

/**
 * respond(input, state, data)
 * input: a string, or an array of recogniser alternatives.
 */
export function respond(input, st, data) {
  const alts = Array.isArray(input) ? input.filter(Boolean) : [input];
  const best = pickBest(alts, data.contractors) || { text: '', parsed: parse('', data.contractors) };
  const p = best.parsed;
  const s = p.slots;
  const heard = best.text;

  // ---- answering a question we asked ----
  switch (st.awaiting) {
    case 'confirm': {
      const hasSlots = s.dayType || s.contractor || s.newContractor || s.advance !== undefined || s.overtime !== undefined || s.date !== undefined || s.loose;
      if (p.intent === 'yes' && !hasSlots) return commit(data, st);
      if (hasSlots && p.intent !== 'balance' && p.intent !== 'send') {
        // a correction: "nahi, aadha din" / "advance 300 tha"
        mergeSlots(data, st.draft, s);
        if (s.loose && s.advance === undefined && st.draft.loose) { st.draft.advance = st.draft.loose; delete st.draft.loose; }
        return advanceDraft(data, st);
      }
      if (p.intent === 'no' && st.draft.askReplace) {
        st.awaiting = null; st.draft = null;
        return say('ठीक है, पुराना हिसाब रहने दिया।', 'Okay, kept the earlier entry.');
      }
      if (p.intent === 'no') {
        st.awaiting = 'confirm';
        return say('क्या बदलना है? दिन, ठेकेदार, या एडवांस बोलिए।', 'What should I change? Say the day type, contractor, or advance.', { expect: true, choices: ['full', 'half', 'absent'] });
      }
      if (p.intent === 'undo') { st.awaiting = null; st.draft = null; return say('ठीक है, नहीं लिखा।', 'Okay, not saved.'); }
      if (p.intent === 'unknown') {
        st.fails += 1;
        return say('हाँ या नहीं बोलिए।', 'Please say yes or no.', { expect: st.fails < 2, choices: ['yes', 'no'] });
      }
      break; // a new request (balance/send): drop the draft and handle it below
    }
    case 'contractor': {
      if (s.contractor || s.newContractor) { mergeSlots(data, st.draft, s); return advanceDraft(data, st); }
      // a bare name that is not known yet
      const word = p.tokens.find(t => t.length >= 3 && !/^\d/.test(t));
      if (word && p.intent === 'unknown') { st.draft.pendingNewName = word[0].toUpperCase() + word.slice(1); return advanceDraft(data, st); }
      if (p.intent === 'log') { mergeSlots(data, st.draft, s); return advanceDraft(data, st); }
      return notUnderstood(st);
    }
    case 'dayType': {
      if (s.dayType) { mergeSlots(data, st.draft, s); return advanceDraft(data, st); }
      return notUnderstood(st);
    }
    case 'newContractor': {
      if (p.intent === 'yes') { st.awaiting = 'rate'; return say(`${st.pendingName} जी रोज़ का कितना देते हैं?`, `How much does ${st.pendingName} pay per day?`, { expect: true }); }
      if (p.intent === 'no' || p.intent === 'undo') {
        delete st.draft.pendingNewName; st.draft.contractor = null;
        return advanceDraft(data, st);
      }
      if (s.contractor) { mergeSlots(data, st.draft, s); return advanceDraft(data, st); }
      return say('हाँ या नहीं बोलिए।', 'Please say yes or no.', { expect: true, choices: ['yes', 'no'] });
    }
    case 'rate': {
      const v = s.rate ?? s.advance ?? (s.loose && s.loose[0]) ?? s.amount;
      if (v && v >= 100 && v <= 5000) {
        const id = st.pendingName.toLowerCase() + '-' + uid().slice(0, 3);
        data.contractors.push({ id, name: st.pendingName, rate: v, site: '', lang: 'kn', phone: '', source: 'voice' });
        delete st.draft.pendingNewName; st.draft.contractor = id; st.pendingName = null;
        return advanceDraft(data, st);
      }
      return say('रोज़ का कितना? जैसे "सात सौ"।', 'How much per day? For example "seven hundred".', { expect: true });
    }
    case 'advanceCheck': {
      if (p.intent === 'yes') { st.draft.advance = st.draft.loose; delete st.draft.loose; return advanceDraft(data, st); }
      if (p.intent === 'no') { st.draft.advance = 0; delete st.draft.loose; return advanceDraft(data, st); }
      return say('हाँ या नहीं बोलिए।', 'Please say yes or no.', { expect: true, choices: ['yes', 'no'] });
    }
    case 'balanceContractor':
    case 'sendContractor': {
      if (s.contractor) return st.awaiting === 'balanceContractor' ? balanceReply(data, s.contractor, st) : sendReply(data, s.contractor, st);
      return say('किसका? ठेकेदार का नाम बोलिए।', 'Whose? Say the contractor\'s name.', { expect: true, choices: data.contractors.map(c => 'c:' + c.id) });
    }
    case 'paidAmount': {
      const v = s.amount ?? (s.loose && s.loose[0]) ?? s.advance;
      if (v) return paidReply(data, st.after, v, st);
      return say('कितने पैसे मिले?', 'How much did you get?', { expect: true });
    }
    default: break;
  }

  // ---- a fresh request ----
  st.awaiting = null; st.draft = null;
  switch (p.intent) {
    case 'log': {
      st.fails = 0;
      st.draft = mergeSlots(data, { date: 0, heard }, s);
      if (!st.draft.contractor && !st.draft.pendingNewName) st.draft.contractor = recentContractor(data);
      return advanceDraft(data, st);
    }
    case 'balance': {
      const cid = pickContractorFor(data, s, 'balanceContractor', st);
      if (!cid) return say('किसका हिसाब? ' + data.contractors.map(c => c.nameHi || c.name).join(' या ') + '?', 'Whose account? ' + data.contractors.map(c => c.name).join(' or ') + '?', { expect: true, choices: data.contractors.map(c => 'c:' + c.id) });
      return balanceReply(data, cid, st);
    }
    case 'send': {
      const cid = pickContractorFor(data, s, 'sendContractor', st);
      if (!cid) return say('किसको भेजूँ? ' + data.contractors.map(c => c.nameHi || c.name).join(' या ') + '?', 'Send to whom? ' + data.contractors.map(c => c.name).join(' or ') + '?', { expect: true, choices: data.contractors.map(c => 'c:' + c.id) });
      return sendReply(data, cid, st);
    }
    case 'paid': {
      const cid = s.contractor || recentContractor(data);
      if (s.amount === undefined && !(s.loose && s.loose.length)) { st.awaiting = 'paidAmount'; st.after = cid; return say('कितने पैसे मिले?', 'How much did you get?', { expect: true }); }
      return paidReply(data, cid, s.amount ?? s.loose[0], st);
    }
    case 'undo': {
      const idx = data.entries.findIndex(e => e.id === st.lastEntryId);
      if (idx < 0) return say('हटाने के लिए अभी कुछ नया नहीं है।', 'There is nothing new to remove.');
      data.entries.splice(idx, 1); st.lastEntryId = null;
      return say('पिछला हिसाब हटा दिया।', 'Removed the last entry.', { effects: [{ type: 'removed' }] });
    }
    case 'help': return HELP;
    case 'yes': case 'no':
      return say('बोलिए, आज कहाँ काम किया?', 'Go ahead: where did you work today?', { expect: true });
    default: {
      // nothing useful heard
      const r = notUnderstood(st);
      return r;
    }
  }
}
