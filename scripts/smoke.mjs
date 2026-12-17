// Smoke tests for the production build: (1) from file:// with no network, (2) under the /D4K/ subpath.
// Browser: set CHROMIUM_PATH, or it tries the installed Edge/Chrome channels, then bundled Chromium.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const indexPath = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const VIEWPORTS = [[320, 568], [375, 667], [390, 844], [568, 320], [667, 375], [844, 390]];
const LOCALES = [['en-US', 'en', 'Start'], ['zh-CN', 'zh-CN', '开始'], ['nb-NO', 'nb', 'Start']];
const failures = [];
const fail = (m) => { failures.push(m); console.error('  FAIL', m); };

async function launch() {
  if (process.env.CHROMIUM_PATH) return chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  for (const channel of ['msedge', 'chrome', undefined]) {
    try { return await (channel ? chromium.launch({ channel }) : chromium.launch()); } catch { /* try next */ }
  }
  throw new Error('No Chromium-based browser found (set CHROMIUM_PATH)');
}

/** Taps a card at a point where it is actually the topmost element (a real finger can only hit visible parts). */
async function tapCard(page, i, tag) {
  const pt = await page.evaluate((idx) => {
    const el = document.querySelectorAll('.hcard')[idx];
    const r = el.getBoundingClientRect();
    let best = null, bestScore = -1;
    for (let fx = 0.05; fx < 1; fx += 0.05) for (let fy = 0.05; fy < 1; fy += 0.05) {
      const x = r.left + r.width * fx, y = r.top + r.height * fy;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const top = document.elementFromPoint(x, y)?.closest('.hcard');
      if (top === el) { const score = 1 - Math.abs(fx - 0.5) * 0.1; if (score > bestScore) { bestScore = score; best = { x, y }; } }
    }
    return best;
  }, i);
  if (!pt) { fail(`${tag}: card ${i} has no tappable area`); return; }
  await page.mouse.click(pt.x, pt.y);
}

async function layoutProblems(page, tag) {
  const p = await page.evaluate(() => {
    const w = innerWidth, h = innerHeight, out = [];
    if (document.documentElement.scrollHeight > h + 1 || document.documentElement.scrollWidth > w + 1) out.push('document scrolls');
    const els = [...document.querySelectorAll('button, [role=slider]')];
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const name = (el.getAttribute('aria-label') || el.textContent || '').trim();
      if (r.left < -0.5 || r.top < -0.5 || r.right > w + 0.5 || r.bottom > h + 0.5) out.push(`clipped: ${name}`);
      if (el.tagName === 'BUTTON' && !el.classList.contains('hcard') && (r.width < 43.5 || r.height < 43.5)) out.push(`small target: ${name} ${r.width | 0}x${r.height | 0}`);
    }
    return out;
  });
  p.forEach((m) => fail(`${tag}: ${m}`));
}

async function run(browser, url, label, { network }) {
  console.log(`\n== ${label}`);
  // Viewport/locale matrix
  for (const [loc, htmlLang, startText] of LOCALES) {
    for (const [w, h] of VIEWPORTS) {
      const ctx = await browser.newContext({ locale: loc, viewport: { width: w, height: h }, hasTouch: true });
      const page = await ctx.newPage();
      const errors = [], reqs = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('request', (r) => reqs.push(r.url()));
      await page.goto(url);
      const tag = `${label} ${loc} ${w}x${h}`;
      if ((await page.getAttribute('html', 'lang')) !== htmlLang) fail(`${tag}: html lang`);
      if (!(await page.getByRole('button', { name: startText, exact: true }).isVisible())) fail(`${tag}: Start missing`);
      await layoutProblems(page, `${tag} home`);
      await page.getByRole('button', { name: startText, exact: true }).click();
      await page.waitForSelector('.hcard');
      if ((await page.locator('.hcard').count()) !== 5) fail(`${tag}: expected 5 cards in hand`);
      await page.waitForTimeout(1500); // deal animation
      await layoutProblems(page, `${tag} hand`);
      await tapCard(page, 1, tag);
      await page.waitForTimeout(700);
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 1) fail(`${tag}: card not focused`);
      await layoutProblems(page, `${tag} focused`);
      await tapCard(page, 3, tag);
      await page.waitForTimeout(700);
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 1) fail(`${tag}: focus did not switch`);
      await tapCard(page, 3, tag);
      await page.waitForTimeout(100);
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 0) fail(`${tag}: card not put back`);
      // restart dialog fits, then cancel via Escape
      await page.locator('.play-bar .btn').last().click();
      await page.waitForSelector('[role=dialog]');
      await layoutProblems(page, `${tag} dialog`);
      await page.keyboard.press('Escape');
      if (errors.length) fail(`${tag}: console errors ${errors.join('; ')}`);
      const external = reqs.filter((u) => !(u === url || u.startsWith('data:') || (network ? u.startsWith(new URL(url).origin) : false)));
      if (external.length) fail(`${tag}: unexpected requests ${external.join(', ')}`);
      await ctx.close();
    }
  }
  // Full 54-card flow, English
  const ctx = await browser.newContext({ locale: 'en-US', viewport: { width: 375, height: 667 } });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.locator('[role=slider]').focus();
  await page.keyboard.press('End');
  const val = await page.locator('[role=slider]').getAttribute('aria-valuenow');
  if (val !== '54') fail(`${label}: End key gave ${val}`);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.waitForSelector('.hcard');
  await page.waitForTimeout(2200);
  const labels = await page.locator('.hcard').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  if (new Set(labels).size !== 54) fail(`${label}: expected 54 unique cards, got ${new Set(labels).size}`);
  await layoutProblems(page, `${label} 54 cards`);
  await tapCard(page, 30, `${label} 54`);
  await page.waitForTimeout(700);
  if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 1) fail(`${label}: 54-card focus failed`);
  await ctx.close();
  // 54 cards must fit every viewport
  for (const [w, h] of VIEWPORTS) {
    const c2 = await browser.newContext({ locale: 'en-US', viewport: { width: w, height: h }, hasTouch: true });
    const p2 = await c2.newPage();
    await p2.goto(url);
    await p2.locator('[role=slider]').focus();
    await p2.keyboard.press('End');
    await p2.getByRole('button', { name: 'Start', exact: true }).click();
    await p2.waitForSelector('.hcard');
    await p2.waitForTimeout(2200);
    await layoutProblems(p2, `${label} 54 cards ${w}x${h}`);
    await c2.close();
  }
  console.log(`  54-card hand: ${new Set(labels).size} unique labels; fits all viewports`);
}

const browser = await launch();
await run(browser, pathToFileURL(indexPath).href, 'file://', { network: false });

const html = readFileSync(indexPath);
const server = createServer((req, res) => {
  if (req.url === '/D4K/' || req.url === '/D4K/index.html') { res.setHeader('content-type', 'text/html'); res.end(html); }
  else { res.statusCode = 404; res.end('not found'); }
}).listen(0);
await new Promise((r) => server.once('listening', r));
await run(browser, `http://127.0.0.1:${server.address().port}/D4K/`, 'subpath /D4K/', { network: true });
server.close();
await browser.close();

if (failures.length) { console.error(`\nSMOKE FAILED (${failures.length})`); process.exit(1); }
console.log('\nSMOKE OK');
