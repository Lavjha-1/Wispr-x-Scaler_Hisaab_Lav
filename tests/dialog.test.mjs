import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respond, newState } from '../public/js/dialog.js';
import { seed, balance, confirmedDays, pendingDays, contractorPayload, applyReply, encode, decode, GOAL_DAYS, isoDate } from '../public/js/store.js';

const fresh = () => ({ data: seed(new Date()), st: newState() });

test('seed: logging today and confirming everything reaches exactly 90 days', () => {
  const { data } = fresh();
  const before = confirmedDays(data);
  assert.equal(before + pendingDays(data) + 1, GOAL_DAYS);
  assert.equal(data.demo, true);
});

test('seed: balance with Raju is only this week (older weeks are paid)', () => {
  const { data } = fresh();
  const b = balance(data, 'raju');
  assert.equal(b.entries.every(e => e.status === 'pending'), true);
  assert.equal(balance(data, 'suresh').entries.length, 0);
});

test('core flow: speak, read back, confirm, saved', () => {
  const { data, st } = fresh();
  const n = data.entries.length;
  let r = respond('आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, 200 एडवांस लिया', st, data);
  assert.equal(st.awaiting, 'confirm');
  assert.match(r.reply.hi, /राजू जी, पूरा दिन, ₹200 एडवांस/);
  assert.match(r.reply.hi, /सही है\?$/);
  r = respond('हाँ', st, data);
  assert.equal(data.entries.length, n + 1);
  assert.match(r.reply.hi, /^दर्ज हो गया/);
  const e = data.entries.at(-1);
  assert.equal(e.date, isoDate(new Date()));
  assert.equal(e.type, 'full'); assert.equal(e.advance, 200); assert.equal(e.status, 'pending');
});

test('correction changes only that field', () => {
  const { data, st } = fresh();
  respond('aaj raju ke yahan pura din, 200 advance', st, data);
  const r = respond('nahi, aadha din', st, data);
  assert.match(r.reply.hi, /आधा दिन, ₹200 एडवांस/);
  respond('haan', st, data);
  assert.equal(data.entries.at(-1).type, 'half');
  assert.equal(data.entries.at(-1).advance, 200);
});

test('missing day type: asks only for that', () => {
  const { data, st } = fresh();
  const r = respond('आज राजू के यहाँ गया था', st, data);
  assert.equal(st.awaiting, 'dayType');
  assert.match(r.reply.hi, /पूरा दिन, आधा दिन, या छुट्टी/);
  const r2 = respond('पूरा', st, data);
  assert.equal(st.awaiting, 'confirm');
  assert.match(r2.reply.hi, /राजू जी, पूरा दिन/);
});

test('new contractor: confirm, ask rate, then read back', () => {
  const { data, st } = fresh();
  let r = respond('आज मोहन ठेकेदार के यहाँ पूरा दिन', st, data);
  assert.equal(st.awaiting, 'newContractor');
  r = respond('हाँ', st, data);
  assert.equal(st.awaiting, 'rate');
  r = respond('सात सौ', st, data);
  assert.equal(st.awaiting, 'confirm');
  assert.match(r.reply.hi, /मोहन|Mohan/);
  assert.ok(data.contractors.find(c => c.name === 'Mohan' && c.rate === 700));
});

test('"no" at the replace question keeps the old entry', () => {
  const { data, st } = fresh();
  respond('aaj raju ke yahan pura din', st, data); respond('haan', st, data);
  const n = data.entries.length;
  respond('aaj raju ke yahan aadha din', st, data);
  const r = respond('nahi', st, data);
  assert.match(r.reply.en, /kept the earlier/);
  assert.equal(data.entries.length, n);
  assert.equal(data.entries.find(e => e.date === isoDate(new Date())).type, 'full');
});

test('large advance gets a sanity check', () => {
  const { data, st } = fresh();
  const r = respond('aaj raju ke yahan pura din, do hazaar advance', st, data);
  assert.match(r.reply.en, /more than two days/);
});

test('a bare amount is checked before it becomes an advance', () => {
  const { data, st } = fresh();
  respond('aaj raju ke yahan pura din 300', st, data);
  assert.equal(st.awaiting, 'advanceCheck');
  respond('haan', st, data);
  assert.equal(st.draft.advance, 300);
});

test('duplicate day asks to replace', () => {
  const { data, st } = fresh();
  respond('aaj raju ke yahan pura din', st, data); respond('haan', st, data);
  const r = respond('aaj raju ke yahan aadha din', st, data);
  assert.match(r.reply.en, /already logged/);
  respond('haan', st, data);
  const today = data.entries.filter(e => e.date === isoDate(new Date()));
  assert.equal(today.length, 1); assert.equal(today[0].type, 'half');
});

test('balance: days x rate + overtime - advance', () => {
  const { data, st } = fresh();
  const b = balance(data, 'raju');
  const r = respond('राजू जी का कितना बनता है?', st, data);
  if (!b.entries.length) assert.match(r.reply.hi, /बाकी नहीं/); // Monday: nothing logged yet this week
  else assert.match(r.reply.hi, new RegExp('₹' + b.due.toLocaleString('en-IN')));
  const expected = b.entries.reduce((s, e) => s + (e.type === 'full' ? 700 : e.type === 'half' ? 350 : 0) + e.overtime * 88 - e.advance, 0);
  assert.equal(b.due, expected);
});

test('short payment is carried to the next payday', () => {
  const { data, st } = fresh();
  const due = balance(data, 'raju').due;
  if (due <= 0) return; // Monday: nothing pending yet
  const r = respond(`राजू जी से ${due - 500} मिल गया`, st, data);
  assert.match(r.reply.en, /₹500 short/);
  assert.equal(balance(data, 'raju').due, 500);
});

test('send, contractor confirms via link, days cross 90', () => {
  const { data, st } = fresh();
  respond('aaj raju ke yahan pura din', st, data); respond('haan', st, data);
  const r = respond('राजू जी को हिसाब भेजो', st, data);
  assert.equal(r.effects[0].type, 'share');
  const payload = decode(encode(contractorPayload(data, 'raju')));
  assert.ok(payload.e.length >= 1);
  const reply = { r: payload.e.map(([id]) => [id, 'c']) };
  const res = applyReply(data, reply);
  assert.equal(res.after, GOAL_DAYS);
  assert.ok(res.before < GOAL_DAYS);
});

test('undo removes the last saved entry', () => {
  const { data, st } = fresh();
  const n = data.entries.length;
  respond('aaj raju ke yahan pura din', st, data); respond('haan', st, data);
  respond('hatao', st, data);
  assert.equal(data.entries.length, n);
});

test('two misunderstandings fall back to buttons', () => {
  const { data, st } = fresh();
  respond('blah blah', st, data);
  const r = respond('xyz', st, data);
  assert.ok(r.choices && r.choices.includes('full'));
});

test('unicode survives the share link', () => {
  const o = { w: 'रमेश', c: 'ರಾಜು' };
  assert.deepEqual(decode(encode(o)), o);
});
