// Hisaab language understanding.
// Runs fully on the device: no API keys, no network.
// Input is whatever the speech recogniser returns (Devanagari for hi-IN, or
// romanised Hinglish/Bhojpuri when typed). Everything is first converted to a
// rough Latin form, normalised, then read for intents, numbers and slots.

// ---------- 1. Devanagari -> Latin ----------

const VOWELS = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ii', 'उ': 'u', 'ऊ': 'uu', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e',
};
const MATRAS = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ii', 'ु': 'u', 'ू': 'uu', 'ृ': 'ri', 'े': 'e',
  'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};
const CONSONANTS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh',
  'ज': 'j', 'झ': 'jh', 'ञ': 'n', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh',
  'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p',
  'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l',
  'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'ळ': 'l',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f', 'य़': 'y',
};
const NUKTA_FORMS = { 'क': 'q', 'ज': 'z', 'ड': 'r', 'ढ': 'rh', 'फ': 'f', 'ख': 'kh', 'ग': 'g' };
const DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };

function translitWord(word) {
  // Build syllables: {c: consonant, v: vowel, inherent: bool}
  const syl = [];
  const chars = [...word];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch] !== undefined) {
      let c = CONSONANTS[ch];
      if (chars[i + 1] === '़') { c = NUKTA_FORMS[ch] || c; i++; }
      const next = chars[i + 1];
      if (next === '्') { syl.push({ c, v: '', inherent: false }); i++; }
      else if (MATRAS[next] !== undefined) { syl.push({ c, v: MATRAS[next], inherent: false }); i++; }
      else syl.push({ c, v: 'a', inherent: true });
    } else if (VOWELS[ch] !== undefined) {
      syl.push({ c: '', v: VOWELS[ch], inherent: false });
    } else if (ch === 'ं' || ch === 'ँ') {
      if (syl.length) syl[syl.length - 1].v += 'n'; else syl.push({ c: 'n', v: '', inherent: false });
    } else if (ch === 'ः') {
      if (syl.length) syl[syl.length - 1].v += 'h';
    } else if (DIGITS[ch] !== undefined) {
      syl.push({ c: DIGITS[ch], v: '', inherent: false });
    } else if (ch === '़' || ch === '्') {
      // stray sign, ignore
    } else {
      syl.push({ c: ch, v: '', inherent: false });
    }
  }
  // Schwa deletion, right to left: final inherent 'a' goes; a medial inherent
  // 'a' goes when it sits in V C _ C V.
  if (syl.length > 1 && syl[syl.length - 1].inherent) syl[syl.length - 1].v = '';
  for (let i = syl.length - 2; i >= 1; i--) {
    const s = syl[i];
    if (!s.inherent || s.v !== 'a') continue;
    const prevHasVowel = syl[i - 1].v !== '';
    const next = syl[i + 1];
    const nextHasVowel = next && next.c !== '' && next.v !== '';
    if (prevHasVowel && nextHasVowel) s.v = '';
  }
  return syl.map(s => s.c + s.v).join('');
}

export function devanagariToLatin(text) {
  if (!/[ऀ-ॿ]/.test(text)) return text;
  return text.replace(/[ऀ-ॿ]+/g, w => translitWord(w));
}

// ---------- 2. Normalisation ----------

export function normalize(text) {
  let t = devanagariToLatin(String(text || '')).toLowerCase();
  t = t.normalize('NFD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/₹\s*/g, ' rs ');
  t = t.replace(/(\d),(\d)/g, '$1$2');                // 4,000 -> 4000
  t = t.replace(/(\d)\s*(k)\b/g, (_, d) => d + '000');   // 2k -> 2000
  t = t.replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2');
  t = t.replace(/[^a-z0-9\s]/g, ' ');
  t = t.replace(/w/g, 'v').replace(/ph/g, 'f').replace(/z/g, 'j').replace(/q/g, 'k');
  t = t.replace(/chh/g, 'ch').replace(/ee/g, 'i').replace(/oo/g, 'u');
  t = t.replace(/([a-z])\1+/g, '$1');                  // aa -> a, tt -> t
  return t.replace(/\s+/g, ' ').trim();
}

export function tokens(text) {
  const n = normalize(text);
  return n ? n.split(' ') : [];
}

// Looser key for matching names: drop aspiration and vowel length.
export function phoneticKey(word) {
  return normalize(word)
    .replace(/([kgcjtdpb])h/g, '$1')
    .replace(/sh/g, 's')
    .replace(/v/g, 'b')
    .replace(/y$/g, 'i')
    .replace(/[aeiou]+$/g, m => m[0])
    .replace(/\s/g, '');
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// Lexicon entries are written the way people say them; they are normalised once.
function lex(list) { return new Set(list.map(w => normalize(w))); }
function fuzzyIn(word, set) {
  if (set.has(word)) return true;
  if (word.length < 5) return false;
  for (const w of set) if (w.length >= 5 && levenshtein(word, w) <= 1) return true;
  return false;
}

const L = {
  yes: lex(['haan', 'han', 'ha', 'haa', 'haanji', 'ji', 'sahi', 'theek', 'thik', 'thick', 'ok', 'okay', 'oke', 'bilkul', 'yes', 'hau', 'ho', 'hoy', 'correct', 'right', 'save']),
  no: lex(['nahi', 'nahin', 'nai', 'na', 'naa', 'no', 'galat', 'galt', 'mat', 'wrong', 'naahi']),
  undo: lex(['hatao', 'hata', 'mitao', 'mita', 'undo', 'cancel', 'delete', 'katao', 'kato']),
  ask: lex(['kitna', 'kitana', 'kitne', 'ketna', 'ketana', 'kotto', 'koto', 'kitni', 'how much']),
  owe: lex(['banta', 'banata', 'bana', 'baki', 'baaki', 'bakaya', 'hua', 'hoga', 'milega', 'due', 'bachta', 'total', 'hisab', 'hisaab']),
  send: lex(['bhejo', 'bhej', 'bheje', 'bhejna', 'bhejiye', 'send', 'share', 'pathao', 'whatsapp', 'vatsap', 'vhatsap']),
  paid: lex(['mila', 'mil', 'mile', 'milal', 'paya', 'payment', 'received', 'diya', 'dihlas', 'chukaya']),
  help: lex(['madad', 'help', 'kaise', 'samjhao', 'batao kya']),
  today: lex(['aaj', 'aj', 'aje', 'today', 'abhi']),
  yesterday: lex(['kal', 'kalh', 'kalke', 'kalhi', 'yesterday', 'gatkal']),
  dayBefore: lex(['parso', 'parson', 'parsun']),
  full: lex(['pura', 'poora', 'puro', 'pure', 'puri', 'full', 'sara', 'saara', 'dinbhar', 'bhar']),
  half: lex(['adha', 'aadha', 'adhe', 'aadhe', 'adhi', 'half', 'aadh']),
  absent: lex(['chhutti', 'chutti', 'chuti', 'absent', 'off', 'leave', 'band', 'bandh', 'barish', 'baarish', 'bimar', 'beemar', 'nagha']),
  work: lex(['kaam', 'kam', 'kaj', 'kaaj', 'kelsa', 'site', 'sait', 'shift', 'din', 'dinwa', 'majduri', 'mazduri', 'diyadi', 'dihadi', 'kailin', 'kaile', 'kiya', 'kari', 'korechi', 'gaya', 'gaye', 'gailin']),
  advance: lex(['advance', 'advans', 'edvans', 'edavans', 'advanse', 'edvance', 'adavans', 'udhar', 'udhaar', 'peshgi', 'kharcha', 'kharchi', 'kharchi']),
  overtime: lex(['overtime', 'ovartaim', 'ovartim', 'overtaim', 'ot', 'ekstra', 'extra', 'jyada', 'zyada']),
  hours: lex(['ghanta', 'ghante', 'ghanté', 'ghanta', 'hour', 'hours', 'ghonta']),
  rate: lex(['roj', 'rojana', 'rojna', 'daily', 'rate', 'har', 'per', 'roz']),
  rupee: lex(['rupaye', 'rupaya', 'rupaiya', 'rupiya', 'rupay', 'rupees', 'rs', 'taka', 'rupe']),
  contractorTitle: lex(['thekedar', 'thekedaar', 'theka', 'thikedar', 'contractor', 'mistri', 'seth', 'sahab', 'saheb', 'babu', 'babur', 'bhai', 'ji', 'sir', 'malik', 'mukadam', 'mukaddam']),
  took: lex(['liya', 'liye', 'lihlin', 'lihli', 'lihal', 'niyechi', 'lela', 'liyo', 'lia', 'mangaya']),
};

const STOP = lex(['aaj', 'kal', 'ke', 'ki', 'ka', 'ko', 'se', 'pe', 'par', 'me', 'mein', 'site', 'ne', 'hai', 'tha', 'the', 'aur', 'or', 'ya', 'din', 'pura', 'kaam', 'thekedar', 'ji', 'bhai', 'mera', 'hamar', 'hamra', 'humne', 'maine', 'yahan', 'yaha', 'ghar', 'lo', 'do', 'de', 'karo', 'kar', 'kitna', 'banta', 'hisab', 'bhejo', 'advance', 'overtime', 'rs', 'rupaye', 'haan', 'nahi', 'sahab', 'seth', 'babu', 'babur']);

// ---------- 3. Numbers ----------

const NUMWORDS = new Map(Object.entries({
  ek: 1, ak: 1, do: 2, dui: 2, du: 2, tin: 3, char: 4, chaar: 4, panch: 5, pach: 5, pac: 5, che: 6, chah: 6, chha: 6,
  sat: 7, at: 8, ath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15,
  solah: 16, satrah: 17, atharah: 18, unis: 19, bis: 20, pachis: 25, tis: 30, chalis: 40, pachas: 50,
  satar: 70, asi: 80, nabe: 90,
  // Bengali compounds: "duso taka" = 200
  ekso: 100, duso: 200, tinso: 300, charso: 400, pachso: 500, chhoso: 600, satso: 700,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
}).map(([k, v]) => [normalize(k), v]));
const FRACTION = new Map([['ded', 1.5], ['dedh', 1.5], ['derh', 1.5], ['dhai', 2.5], ['dhaai', 2.5], ['arhai', 2.5]].map(([k, v]) => [normalize(k), v]));
const MODIFIER = new Map([['sade', 0.5], ['sadhe', 0.5], ['sarhe', 0.5], ['sava', 0.25], ['sawa', 0.25], ['paune', -0.25], ['pone', -0.25]].map(([k, v]) => [normalize(k), v]));
const HUNDRED = lex(['sau', 'so', 'sav', 'hundred', 'saw', 'sho']);
const THOUSAND = lex(['hajar', 'hazaar', 'hajaar', 'hazar', 'thousand', 'hajaar']);

function isNumToken(t) {
  return /^\d+(\.\d+)?$/.test(t) || NUMWORDS.has(t) || FRACTION.has(t) || MODIFIER.has(t) || HUNDRED.has(t) || THOUSAND.has(t);
}

// Find number phrases. Returns [{value, start, end}] with token indices.
export function findNumbers(toks) {
  const out = [];
  let i = 0;
  while (i < toks.length) {
    if (!isNumToken(toks[i]) || ((HUNDRED.has(toks[i]) || THOUSAND.has(toks[i])) && !(i > 0 && isNumToken(toks[i - 1])))) {
      // a bare "sau" with nothing before it is still 100
      if (HUNDRED.has(toks[i]) && toks[i] !== 'so') { out.push({ value: 100, start: i, end: i }); }
      i++; continue;
    }
    const start = i;
    let total = 0, cur = 0, mod = 0, seen = false;
    while (i < toks.length && isNumToken(toks[i])) {
      const t = toks[i];
      // "do" also means "give"; only count it as 2 when a multiplier or unit follows
      if (t === 'do' && !(toks[i + 1] && (HUNDRED.has(toks[i + 1]) || THOUSAND.has(toks[i + 1]) || L.hours.has(toks[i + 1]) || L.rupee.has(toks[i + 1]) || L.full.has(toks[i + 1]) || toks[i + 1] === 'din'))) break;
      if (/^\d/.test(t)) { cur += parseFloat(t); seen = true; }
      else if (MODIFIER.has(t)) { mod = MODIFIER.get(t); }
      else if (FRACTION.has(t)) { cur += FRACTION.get(t); seen = true; }
      else if (NUMWORDS.has(t)) { cur += NUMWORDS.get(t); seen = true; }
      else if (HUNDRED.has(t)) { cur = ((cur || 1) + mod) * 100; mod = 0; seen = true; }
      else if (THOUSAND.has(t)) { total += ((cur || 1) + mod) * 1000; cur = 0; mod = 0; seen = true; }
      i++;
    }
    if (seen) out.push({ value: Math.round(total + cur + (mod && cur ? mod : 0)), start, end: i - 1 });
    else i = Math.max(i, start + 1);
  }
  return out;
}

// ---------- 4. Contractor names ----------

export function matchContractor(word, contractors) {
  const k = phoneticKey(word);
  if (k.length < 2) return null;
  let best = null, bestD = 99;
  for (const c of contractors) {
    const ck = phoneticKey(c.name);
    const d = levenshtein(k, ck);
    const limit = ck.length <= 4 ? 1 : 2;
    if (d <= limit && d < bestD) { best = c; bestD = d; }
  }
  return best;
}

function titleCase(w) { return w.charAt(0).toUpperCase() + w.slice(1); }

// ---------- 5. Parse ----------

/**
 * parse(text, contractors) -> {
 *   intent: 'yes'|'no'|'undo'|'balance'|'send'|'paid'|'help'|'log'|'unknown',
 *   slots: {date, contractor, newContractor, dayType, overtime, advance, amount, rate},
 *   numbers, tokens
 * }
 * date is an offset in days (0 today, 1 yesterday).
 */
export function parse(text, contractors = []) {
  const toks = tokens(text);
  const has = set => toks.some(t => fuzzyIn(t, set));
  const hasExact = set => toks.some(t => set.has(t));
  const slots = {};

  // date
  if (hasExact(L.dayBefore)) slots.date = 2;
  else if (hasExact(L.yesterday)) slots.date = 1;
  else if (hasExact(L.today)) slots.date = 0;

  // contractor: known names first, then "<Name> thekedar/ji/bhai"
  for (let i = 0; i < toks.length; i++) {
    const c = matchContractor(toks[i], contractors);
    if (c && !STOP.has(toks[i]) && !isNumToken(toks[i])) { slots.contractor = c.id; break; }
  }
  if (!slots.contractor) {
    for (let i = 1; i < toks.length; i++) {
      if (L.contractorTitle.has(toks[i]) || fuzzyIn(toks[i], lex(['thekedar']))) {
        const cand = toks[i - 1];
        if (cand && cand.length >= 3 && !STOP.has(cand) && !isNumToken(cand) && !Object.values(L).some(s => s !== L.contractorTitle && s.has(cand))) {
          slots.newContractor = titleCase(cand);
          break;
        }
      }
    }
  }

  // day type
  const halfHit = has(L.half);
  const fullHit = has(L.full);
  const absentHit = has(L.absent) || /\bkam nahi\b|\bkaam nahi\b|\bnahi gaya\b|\bnahi gaye\b|\bnahi gailin\b|\bsite band\b/.test(toks.join(' '));
  if (halfHit) slots.dayType = 'half';
  else if (absentHit) slots.dayType = 'absent';
  else if (fullHit) slots.dayType = 'full';

  // numbers and what they belong to
  const nums = findNumbers(toks);
  const near = (n, set, span = 3) => {
    for (let j = Math.max(0, n.start - span); j <= Math.min(toks.length - 1, n.end + span); j++) {
      if (j >= n.start && j <= n.end) continue;
      if (fuzzyIn(toks[j], set)) return true;
    }
    return false;
  };
  const loose = [];
  for (const n of nums) {
    if (near(n, L.hours, 2) || (near(n, L.overtime, 2) && n.value <= 12)) slots.overtime = n.value;
    else if (near(n, L.advance, 3) || (near(n, L.took, 3) && !near(n, L.paid, 2))) slots.advance = n.value;
    else if (near(n, L.rate, 2)) slots.rate = n.value;
    else if (near(n, L.paid, 3)) slots.amount = n.value;
    else if (n.value === 1 && L.full.has(toks[n.end + 1] || '')) { /* "ek pura din" */ }
    else loose.push(n.value);
  }
  if (has(L.overtime) && slots.overtime === undefined && !nums.length) slots.overtime = 1;
  if (loose.length) slots.loose = loose;

  // intent
  const joined = toks.join(' ');
  const short = toks.length <= 4;
  let intent = 'unknown';
  const workish = slots.dayType || slots.advance !== undefined || slots.overtime !== undefined || has(L.work);
  if (hasExact(L.undo)) intent = 'undo';
  else if (has(L.send)) intent = 'send';
  else if ((hasExact(L.ask) && (has(L.owe) || has(L.rupee))) || /\bhisab (batao|bolo|sunao|dikhao)\b/.test(joined) || (hasExact(L.ask) && !workish)) intent = 'balance';
  else if (has(L.paid) && !slots.dayType && slots.advance === undefined && (slots.amount !== undefined || /pais|payment|pagar|majduri|mjduri|tankhah|hafta/.test(joined))) intent = 'paid';
  else if (short && hasExact(L.no) && !slots.dayType) intent = 'no';
  else if (short && hasExact(L.yes) && !slots.dayType && slots.advance === undefined) intent = 'yes';
  else if (workish || slots.contractor || slots.newContractor) intent = 'log';
  else if (has(L.help)) intent = 'help';
  else if (hasExact(L.yes)) intent = 'yes';
  else if (hasExact(L.no)) intent = 'no';

  // a correction like "nahi, aadha din" carries both a "no" and new slots
  const negated = hasExact(L.no);
  return { intent, slots, negated, numbers: nums.map(n => n.value), tokens: toks };
}

// Pick the best of several recogniser alternatives: the one we understand most.
export function pickBest(alternatives, contractors) {
  let best = null, bestScore = -1;
  for (const alt of alternatives) {
    const p = parse(alt, contractors);
    const score = (p.intent !== 'unknown' ? 3 : 0) + Object.keys(p.slots).length + (p.slots.contractor ? 1 : 0);
    if (score > bestScore) { best = { text: alt, parsed: p }; bestScore = score; }
  }
  return best;
}
