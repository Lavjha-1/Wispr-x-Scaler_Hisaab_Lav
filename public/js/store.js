// Hisaab data model. Everything lives on the worker's phone (localStorage).
// Pure helpers are exported so they can be unit tested in Node.

export const GOAL_DAYS = 90;
const KEY = 'hisaab.v1';

export function isoDate(d) {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function uid() { return Math.random().toString(36).slice(2, 9); }

// ---------- money ----------

export function entryEarning(e, contractor) {
  const rate = contractor ? contractor.rate : 0;
  const base = e.type === 'full' ? rate : e.type === 'half' ? rate / 2 : 0;
  const ot = (e.overtime || 0) * Math.round(rate / 8);
  return Math.round(base + ot);
}

// Balance with one contractor since the last payment.
export function balance(data, contractorId) {
  const c = data.contractors.find(x => x.id === contractorId);
  const pays = data.payments.filter(p => p.contractor === contractorId).sort((a, b) => a.date.localeCompare(b.date));
  const last = pays[pays.length - 1];
  const entries = data.entries
    .filter(e => e.contractor === contractorId && (!last || e.date > last.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  let days = 0, earned = 0, advance = 0, overtime = 0;
  for (const e of entries) {
    if (e.type === 'full') days += 1; else if (e.type === 'half') days += 0.5;
    earned += entryEarning(e, c);
    advance += e.advance || 0;
    overtime += e.overtime || 0;
  }
  const carry = last && last.short ? last.short : 0; // underpaid last time
  return { contractor: c, entries, days, earned, advance, overtime, carry, due: earned - advance + carry, since: last ? last.date : null };
}

// Days that count toward the welfare board: confirmed working days, last 12 months.
export function confirmedDays(data, today = new Date()) {
  const from = isoDate(addDays(today, -365));
  return data.entries.filter(e => e.status === 'confirmed' && e.type !== 'absent' && e.date >= from).length;
}
export function pendingDays(data) {
  return data.entries.filter(e => e.status === 'pending' && e.type !== 'absent').length;
}

// ---------- seed (clearly labelled demo data) ----------

export function seed(today = new Date()) {
  const contractors = [
    { id: 'raju', name: 'Raju', nameHi: 'राजू', nameKn: 'ರಾಜು', rate: 700, site: 'Whitefield', lang: 'kn', phone: '' },
    { id: 'suresh', name: 'Suresh', nameHi: 'सुरेश', nameKn: 'ಸುರೇಶ್', rate: 650, site: 'HSR Layout', lang: 'kn', phone: '' },
  ];
  const entries = [], payments = [];
  // Pending: this week's working days before today (Mon..yesterday), with Raju.
  const dow = today.getDay(); // 0 Sun
  const daysSinceMon = dow === 0 ? 6 : dow - 1;
  const pending = [];
  for (let i = daysSinceMon; i >= 1; i--) {
    const d = addDays(today, -i);
    if (d.getDay() === 0) continue;
    pending.push(d);
  }
  pending.forEach((d, idx) => entries.push({
    id: uid(), date: isoDate(d), contractor: 'raju', type: idx === 1 ? 'half' : 'full',
    overtime: idx === 0 ? 2 : 0, advance: idx === pending.length - 1 ? 200 : 0, status: 'pending', source: 'demo',
  }));
  // Confirmed history so that logging today + contractor confirmation crosses 90 exactly.
  const target = GOAL_DAYS - 1 - pending.length;
  let count = 0;
  let d = addDays(today, -daysSinceMon - 1); // last Sunday
  let n = 0;
  while (count < target) {
    if (d.getDay() !== 0) {
      n++;
      const contractor = count < 40 ? 'raju' : 'suresh'; // recent weeks with Raju, older with Suresh
      let type = 'full';
      if (n % 23 === 0) type = 'absent';
      else if (n % 11 === 0) type = 'half';
      entries.push({
        id: uid(), date: isoDate(d), contractor, type, overtime: n % 7 === 0 ? 1 : 0,
        advance: n % 9 === 0 ? 300 : 0, status: 'confirmed', source: 'demo',
      });
      if (type !== 'absent') count++;
    }
    d = addDays(d, -1);
  }
  // Weekly payments every Saturday for confirmed weeks, settling the balance.
  const data = { worker: { name: 'Ramesh', nameHi: 'रमेश', home: 'Siwan, Bihar', lang: 'hi-IN' }, contractors, entries, payments, demo: true, celebrated: false };
  const confirmed = entries.filter(e => e.status === 'confirmed').sort((a, b) => a.date.localeCompare(b.date));
  const weeks = new Map();
  for (const e of confirmed) {
    const dt = new Date(e.date + 'T00:00:00');
    const sat = addDays(dt, 6 - dt.getDay());
    const key = isoDate(sat) + '|' + e.contractor;
    weeks.set(key, (weeks.get(key) || []).concat(e));
  }
  for (const [key, list] of weeks) {
    const [date, cid] = key.split('|');
    const c = contractors.find(x => x.id === cid);
    const net = list.reduce((s, e) => s + entryEarning(e, c) - (e.advance || 0), 0);
    payments.push({ id: uid(), date, contractor: cid, amount: net, source: 'demo' });
  }
  // A payment dated Saturday may fall after a later weekday entry of the next
  // contractor switch; keep only payments before this week.
  data.payments = payments.filter(p => p.date < isoDate(addDays(today, -daysSinceMon)));
  return data;
}

// ---------- persistence ----------

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted, reseed */ }
  const d = seed();
  save(d);
  return d;
}
export function save(data) { localStorage.setItem(KEY, JSON.stringify(data)); }
export function reset() { localStorage.removeItem(KEY); return load(); }

// ---------- share links (no server needed) ----------

export function encode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// Payload the contractor opens: only what they need to check.
export function contractorPayload(data, contractorId) {
  const c = data.contractors.find(x => x.id === contractorId);
  const b = balance(data, contractorId);
  const list = data.entries.filter(e => e.contractor === contractorId && e.status !== 'confirmed')
    .sort((a, b2) => a.date.localeCompare(b2.date));
  return {
    v: 1, w: data.worker.name, c: c.name, cid: c.id, rate: c.rate, site: c.site, lang: c.lang,
    e: list.map(e => [e.id, e.date, e.type, e.overtime || 0, e.advance || 0]),
    due: b.due,
  };
}

// Apply the contractor's answers. Returns {changed, before, after}.
export function applyReply(data, reply, today = new Date()) {
  const before = confirmedDays(data, today);
  let changed = 0;
  for (const [id, verdict] of reply.r || []) {
    const e = data.entries.find(x => x.id === id);
    if (!e) continue;
    const status = verdict === 'c' ? 'confirmed' : 'disputed';
    if (e.status !== status) { e.status = status; e.confirmedAt = isoDate(today); changed++; }
  }
  return { changed, before, after: confirmedDays(data, today) };
}
