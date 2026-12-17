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
      if (el.tagName === 'BUTTON' && (r.width < 43.5 || r.height < 43.5)) out.push(`small target: ${name} ${r.width | 0}x${r.height | 0}`);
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
      await page.waitForSelector('.slot');
      await layoutProblems(page, `${tag} play (before draw)`);
      await page.locator('.draw').click();
      await page.waitForSelector('[role=img]');
      await page.waitForTimeout(900);
      await layoutProblems(page, `${tag} play (after draw)`);
      // open restart dialog and check it fits, then cancel via Escape
      await page.locator('.play-bar .btn').last().click();
      await page.waitForSelector('[role=dialog]');
      await layoutProblems(page, `${tag} dialog`);
      await page.keyboard.press('Escape');
      for (let i = 0; i < 4; i++) await page.locator('.draw').click();
      await page.waitForSelector('.play-bar.finished');
      await layoutProblems(page, `${tag} end`);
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
  const labels = [];
  for (let i = 0; i < 54; i++) {
    await page.locator('.draw').click();
    labels.push(await page.locator('[role=img]').getAttribute('aria-label'));
  }
  await page.waitForSelector('.play-bar.finished');
  if (new Set(labels).size !== 54) fail(`${label}: expected 54 unique cards, got ${new Set(labels).size}`);
  console.log(`  54-card run: ${new Set(labels).size} unique labels, finished state shown`);
  await ctx.close();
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
