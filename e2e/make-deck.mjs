// Renders docs/pitch/deck.html to docs/Hisaab-pitch-deck.pdf with Microsoft Edge.
import { chromium } from 'playwright-core';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const b = await chromium.launch({ channel: 'msedge', headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(pathToFileURL(join(root, 'docs/pitch/deck.html')).href);
await p.waitForLoadState('networkidle');
await p.pdf({ path: join(root, 'docs/Hisaab-pitch-deck.pdf'), width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
// preview images of a few slides for review
const slides = await p.locator('section.s').all();
for (const i of [2, 5, 7]) await slides[i].screenshot({ path: join(root, `docs/pitch/slide-${i + 1}.png`) });
await b.close();
console.log('deck ok');
