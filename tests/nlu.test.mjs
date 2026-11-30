import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, normalize, findNumbers, tokens, pickBest } from '../public/js/nlu.js';

const C = [{ id: 'raju', name: 'Raju' }, { id: 'suresh', name: 'Suresh' }];
const P = t => parse(t, C);

test('Devanagari Hindi from the speech recogniser', () => {
  const p = P('आज राजू ठेकेदार के साइट पे पूरा दिन काम किया 200 एडवांस लिया');
  assert.equal(p.intent, 'log');
  assert.deepEqual(p.slots, { date: 0, contractor: 'raju', dayType: 'full', advance: 200 });
});

test('Romanised Bhojpuri', () => {
  const p = P('Aaj Raju thekedar ke site pe pura din kaam kailin, dui sau advance lihlin');
  assert.deepEqual(p.slots, { date: 0, contractor: 'raju', dayType: 'full', advance: 200 });
});

test('Romanised Bengali', () => {
  const p = P('Aaj Raju babur site-e puro din kaaj korechi, duso taka advance niyechi');
  assert.deepEqual(p.slots, { date: 0, contractor: 'raju', dayType: 'full', advance: 200 });
});

test('Spoken numbers', () => {
  const n = t => findNumbers(tokens(t)).map(x => x.value);
  assert.deepEqual(n('ढाई सौ'), [250]);
  assert.deepEqual(n('dedh sau'), [150]);
  assert.deepEqual(n('साढ़े चार सौ'), [450]);
  assert.deepEqual(n('डेढ़ हज़ार'), [1500]);
  assert.deepEqual(n('do hazaar'), [2000]);
  assert.deepEqual(n('4,000 rupaye'), [4000]);
  assert.deepEqual(n('₹२००'), [200]);
  assert.deepEqual(n('paune do sau'), [175]);
});

test('"do" as the verb "give" is not the number 2', () => {
  assert.equal(P('राजू जी को हिसाब भेज दो').intent, 'send');
  assert.deepEqual(findNumbers(tokens('hata do')), []);
});

test('Half day, overtime, yesterday, sound-alike name', () => {
  const p = P('kal Suresh bhai ke yahan aadha din, 2 ghanta overtime');
  assert.deepEqual(p.slots, { date: 1, contractor: 'suresh', dayType: 'half', overtime: 2 });
  assert.equal(P('raaju bhai ke yahan full day').slots.contractor, 'raju');
  assert.equal(P('सुरेस सेठ के यहाँ पूरा दिन').slots.contractor, 'suresh');
});

test('No work today', () => {
  assert.equal(P('आज बारिश की वजह से काम बंद था').slots.dayType, 'absent');
  assert.equal(P('aaj kaam nahi mila, chhutti').slots.dayType, 'absent');
});

test('Intents', () => {
  assert.equal(P('राजू जी का कितना बनता है').intent, 'balance');
  assert.equal(P('kitna baki hai').intent, 'balance');
  assert.equal(P('राजू जी को हिसाब भेजो').intent, 'send');
  assert.equal(P('हाँ').intent, 'yes');
  assert.equal(P('हाँ सही है').intent, 'yes');
  assert.equal(P('नहीं').intent, 'no');
  assert.equal(P('गलत है हटाओ').intent, 'undo');
  const paid = P('राजू जी से 2600 मिल गया');
  assert.equal(paid.intent, 'paid');
  assert.equal(paid.slots.amount, 2600);
});

test('New contractor name is picked up', () => {
  const p = P('आज मोहन ठेकेदार के यहाँ पूरा दिन');
  assert.equal(p.slots.newContractor, 'Mohan');
  assert.equal(p.slots.contractor, undefined);
});

test('Correction carries a negation and the new value', () => {
  const p = P('नहीं, आधा दिन');
  assert.equal(p.negated, true);
  assert.equal(p.slots.dayType, 'half');
});

test('pickBest prefers the alternative it understands', () => {
  const best = pickBest(['आज रा जू', 'आज राजू के यहाँ पूरा दिन'], C);
  assert.equal(best.parsed.slots.contractor, 'raju');
});

test('normalize is stable for English', () => {
  assert.equal(normalize('Full Day, ₹200!'), 'ful day rs 200');
});

test('contractor voice answer in Kannada, Hindi, English', async () => {
  const { contractorIntent } = await import('../public/js/contractor.js');
  assert.equal(contractorIntent('ಎಲ್ಲವೂ ಸರಿ'), 'all');
  assert.equal(contractorIntent('ಹೌದು ಸರಿ ಇದೆ'), 'all');
  assert.equal(contractorIntent('सब सही है'), 'all');
  assert.equal(contractorIntent('all correct'), 'all');
  assert.equal(contractorIntent('ತಪ್ಪು ಇದೆ'), 'wrong');
  assert.equal(contractorIntent('नहीं, गलत है'), 'wrong');
  assert.equal(contractorIntent('ಏನು'), 'unknown');
});
