// End-to-end test in a real browser (Microsoft Edge via playwright-core).
// The microphone cannot be driven headlessly, so SpeechRecognition is replaced
// by a stand-in that returns scripted transcripts. Everything after the
// recogniser (understanding, replies, UI, links, certificate) is the real app.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const shots = join(root, 'docs', 'screenshots');
mkdirSync(shots, { recursive: true });
const PORT = 8099;
const URL0 = `http://localhost:${PORT}/`;

const server = spawn(process.execPath, [join(root, 'server.js')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'pipe' });
await new Promise(r => server.stdout.once('data', r));

const results = [];
let current = null;
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

const FAKE_SR = `
  window.__queue = [];
  window.__say = (t) => window.__queue.push(t);
  class FakeSR {
    constructor() { this.lang = 'hi-IN'; this._stopped = false; }
    start() {
      window.__listening = true;
      const tick = () => {
        if (this._stopped) return;
        if (!window.__queue.length) return setTimeout(tick, 50);
        const t = window.__queue.shift();
        window.__listening = false;
        if (t === '__nospeech__') { this.onerror && this.onerror({ error: 'no-speech' }); this.onend && this.onend(); return; }
        const interim = { 0: { transcript: t.slice(0, Math.ceil(t.length / 2)) }, length: 1, isFinal: false };
        this.onresult && this.onresult({ resultIndex: 0, results: [interim] });
        setTimeout(() => {
          const alt = { transcript: t, confidence: 0.9 };
          const fin = { 0: alt, length: 1, isFinal: true };
          this.onresult && this.onresult({ resultIndex: 0, results: [fin] });
          this.onend && this.onend();
        }, 120);
      };
      setTimeout(tick, 100);
    }
    stop() { this._stopped = true; window.__listening = false; this.onend && this.onend(); }
    abort() { this._stopped = true; window.__listening = false; }
  }
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  // stand-in Hindi voice (headless Edge has none; desktop Chrome/Edge do)
  window.__spoken = [];
  const synth = { speaking: false, onvoiceschanged: null,
    getVoices: () => [{ name: 'Test हिन्दी', lang: 'hi-IN' }],
    speak(u) { window.__spoken.push(u.text); synth.speaking = true; setTimeout(() => { synth.speaking = false; u.onend && u.onend(); }, 250); },
    cancel() { synth.speaking = false; } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
`;

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];

async function newPage(opts = {}, init = FAKE_SR) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: !!opts.mobile, hasTouch: !!opts.mobile, locale: 'hi-IN' });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  return { ctx, page };
}
const stageText = page => page.locator('#stage').innerText();
async function waitStage(page, re, timeout = 12000) {
  await page.waitForFunction(r => new RegExp(r).test(document.querySelector('#stage')?.innerText || ''), re.source, { timeout });
}
async function speakTo(page, text) {
  // tap the mic only if the app is not already listening (hands-free follow-ups)
  const listening = await page.evaluate(() => window.__listening === true);
  if (!listening) {
    const mode = await page.locator('#dock').getAttribute('data-mode');
    if (mode !== 'listening') await page.click('#micBtn');
  }
  await page.evaluate(t => window.__say(t), text);
}

try {
  // ---------- 1. Mobile: the core voice journey ----------
  const { ctx, page } = await newPage({ mobile: true });
  current = page;
  await page.goto(URL0);
  await page.waitForSelector('#micBtn');
  const ring0 = await page.locator('.ring b').innerText();
  check('home renders with proof ring', /^\d+$/.test(ring0), `confirmed days = ${ring0}`);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '01-home-mobile.png') });

  await speakTo(page, 'आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, 200 एडवांस लिया');
  await waitStage(page, /सही है\?/);
  const t1 = await stageText(page);
  check('voice log is read back with all fields', /राजू जी, पूरा दिन, ₹200 एडवांस/.test(t1), t1.split('\n').slice(0, 3).join(' | '));
  check('slot chips show the interpretation', await page.locator('.slots .chip.on').count() >= 4);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '02-readback.png') });

  // correction by voice (hands-free: the app is listening again after its question)
  await speakTo(page, 'नहीं, आधा दिन');
  await waitStage(page, /आधा दिन, ₹200 एडवांस/);
  check('spoken correction changes only the day type', true);
  await speakTo(page, 'हाँ');
  await waitStage(page, /दर्ज हो गया/);
  check('"haan" saves the day', true, (await stageText(page)).split('\n')[1]);
  check('today tile is filled', await page.locator('.tile.today.half').count() === 1);
  const spoken = await page.evaluate(() => window.__spoken);
  check('replies are spoken in Hindi (read-back and confirmation)', spoken.some(t => /सही है/.test(t)) && spoken.some(t => /दर्ज हो गया/.test(t)), `${spoken.length} utterances`);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '03-saved.png') });

  await speakTo(page, 'राजू जी का कितना बनता है?');
  await waitStage(page, /बनता है।/);
  const due = await page.locator('.card.balance .due b').innerText();
  const said = (await stageText(page)).match(/(₹[\d,]+) बनता है।/);
  check('balance is spoken and matches the card', said && said[1] === due, `spoken ${said && said[1]} / card ${due}`);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '04-balance.png'), fullPage: false });

  await speakTo(page, 'राजू जी को हिसाब भेजो');
  await page.waitForSelector('.card.share .wa-btn');
  const wa = await page.locator('.card.share .wa-btn').getAttribute('href');
  check('WhatsApp link carries the contractor link', wa.startsWith('https://wa.me/') && decodeURIComponent(wa).includes('#/t/'));
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '05-share.png') });

  // ---------- 2. Contractor confirms ----------
  await page.click('.card.share a.ghost-btn');
  await page.waitForSelector('.tv-row');
  const rows = await page.locator('.tv-row').count();
  const kn = await page.locator('.tv-intro h1').innerText();
  check('contractor view opens in Kannada', /ಪರಿಶೀಲಿಸಿ/.test(kn), `${rows} days to check`);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '06-contractor-kn.png') });
  await page.click('.langs button[data-lang="hi"]');
  check('contractor can switch to Hindi', /हर दिन/.test(await page.locator('.tv-intro h1').innerText()));
  await page.click('.langs button[data-lang="kn"]');
  check('send is disabled until every day is checked', await page.locator('[data-send]').isDisabled());
  await page.click('#tvMic');
  await page.evaluate(() => window.__say('ತಪ್ಪು ಇದೆ'));
  await page.waitForSelector('.tv-voice em');
  check('a spoken "wrong" asks the contractor to tap the wrong day', /✗/.test(await page.locator('.tv-voice em').innerText()));
  await page.click('#tvMic');
  await page.evaluate(() => window.__say('ಎಲ್ಲವೂ ಸರಿ'));
  await page.waitForSelector('.thanks');
  check('contractor confirms all days by speaking Kannada', await page.locator('.tv-row.c').count() === rows);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '07-contractor-sent.png') });
  await page.click('.tv-foot a.ghost-btn');
  await page.waitForSelector('.arrived');
  check('reply import shows the jump in confirmed days', /→ 90/.test(await page.locator('.arrived').innerText()), await page.locator('.arrived p').innerText());
  await page.waitForSelector('.celebrate', { timeout: 8000 });
  check('90-day celebration appears', true);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '08-celebrate.png') });
  await page.click('.celebrate a.wide-btn');
  await page.waitForSelector('.cert');
  const certN = await page.locator('.cert dd.big').innerText();
  check('certificate shows 90 confirmed days', /^90/.test(certN), certN.replace(/\n/g, ' '));
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '09-certificate.png'), fullPage: true });
  await page.goto(URL0);
  await page.waitForSelector('.proof.reached');
  check('home shows the reached state after reload (persisted)', true);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '10-home-reached.png') });

  // ---------- 3. Follow-ups, new contractor, misheard, noise ----------
  await speakTo(page, 'कल मोहन ठेकेदार के यहाँ पूरा दिन');
  await waitStage(page, /नए ठेकेदार/);
  await speakTo(page, 'हाँ');
  await waitStage(page, /रोज़ का कितना/);
  await speakTo(page, 'साढ़े छह सौ');
  await waitStage(page, /सही है\?|जगह लिखूँ\?/); // yesterday may already be logged: it asks to replace
  check('new contractor: asks, takes rate in words, reads back', /Mohan|मोहन/.test(await stageText(page)));
  await speakTo(page, 'हाँ');
  await waitStage(page, /दर्ज हो गया/);
  check('Mohan account appears', await page.locator('.acct', { hasText: 'Mohan' }).count() === 1);

  await speakTo(page, 'आज राजू के यहाँ गया था');
  await waitStage(page, /पूरा दिन, आधा दिन, या छुट्टी/);
  check('missing day type: asks only that question', await page.locator('.choice').count() === 3);
  await page.click('.choice >> text=पूरा दिन');
  await waitStage(page, /जगह लिखूँ\?/);
  check('tap fallback answers the question; duplicate day asks to replace', true);
  await page.click('.choice.no');
  await waitStage(page, /पुराना हिसाब रहने दिया/);
  check('"no" at the replace question keeps the old entry', true);

  await page.click('#micBtn');
  await page.evaluate(() => window.__say('__nospeech__'));
  await waitStage(page, /कुछ सुनाई नहीं दिया/);
  await page.click('#micBtn');
  await page.evaluate(() => window.__say('__nospeech__'));
  await waitStage(page, /बटन दबाइए/);
  check('two silent tries fall back to big buttons', await page.locator('.choice').count() >= 3);

  await speakTo(page, 'ब्लाह ब्लाह कुछ भी');
  await waitStage(page, /समझ नहीं आया/);
  check('nonsense gets a helpful retry prompt', true);
  await page.waitForTimeout(700); await page.screenshot({ path: join(shots, '11-retry.png') });

  // menu + reset
  await page.click('#menuBtn');
  page.once('dialog', d => d.accept());
  await page.click('[data-act="reset"]');
  await page.waitForFunction(() => !document.querySelector('.proof.reached'));
  check('reset demo restores sample data', true);
  await ctx.close();

  // ---------- 4. No speech recognition (e.g. Firefox): typing fallback ----------
  const noSR = `delete window.SpeechRecognition; delete window.webkitSpeechRecognition; window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined;`;
  const b = await newPage({ mobile: true }, noSR);
  await b.page.goto(URL0);
  await b.page.waitForSelector('#typed');
  check('without a recogniser the type bar is shown', true);
  await b.page.fill('#typed', 'aaj raju ke yahan pura din, dhai sau advance');
  await b.page.press('#typed', 'Enter');
  await waitStage(b.page, /₹250 एडवांस/);
  check('typed Hinglish with spoken-style numbers works', true);
  await b.page.click('#micBtn');
  await waitStage(b.page, /Chrome or Edge/);
  check('mic explains the limitation instead of failing', true);
  await b.ctx.close();

  // ---------- 5. Desktop layout ----------
  const d = await newPage({ viewport: { width: 1440, height: 900 } });
  await d.page.goto(URL0);
  await d.page.waitForSelector('.about h1');
  check('desktop shows the story panel beside the app', await d.page.locator('.about').isVisible());
  await d.page.screenshot({ path: join(shots, '00-desktop.png') });
  // tablet
  await d.page.setViewportSize({ width: 820, height: 1180 });
  await d.page.screenshot({ path: join(shots, '12-tablet.png') });
  await d.ctx.close();

  // ---------- 6. Bad links ----------
  const e = await newPage({ mobile: true });
  await e.page.goto(URL0 + '#/t/not-a-real-payload');
  await e.page.waitForSelector('.empty-state');
  check('broken contractor link shows a friendly message', /incomplete/.test(await e.page.locator('.empty-state').innerText()));
  await e.page.goto(URL0 + '#/t/' + Buffer.from(JSON.stringify({ w: '<img src=x onerror=alert(1)>', c: 'X', cid: 'x', rate: 1, e: [['a', '2026-01-01', 'full', 0, 0]] })).toString('base64url'));
  await e.page.waitForSelector('.tv-row');
  check('contractor view escapes HTML from the link', await e.page.locator('.tv-intro img').count() === 0);
  await e.ctx.close();
} catch (err) {
  check('unexpected error', false, String(err).split('\n')[0]);
  if (current && !current.isClosed()) {
    try {
      console.log('STAGE:', (await current.locator('#stage').innerText({ timeout: 3000 })).replace(/\n+/g, ' | '));
      console.log('MODE:', await current.locator('#dock').getAttribute('data-mode', { timeout: 3000 }), 'URL:', current.url());
      await current.screenshot({ path: join(shots, 'zz-failure.png') });
    } catch (e2) { console.log('diag failed', String(e2).slice(0, 200)); }
  }
} finally {
  const real = errors.filter(x => !/favicon/i.test(x));
  check('no console errors', real.length === 0, real.slice(0, 3).join(' | '));
  await browser.close();
  server.kill();
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}
