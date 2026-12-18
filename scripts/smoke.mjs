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
const fail = (m) => {
  failures.push(m);
  console.error('  FAIL', m);
  if (process.env.GITHUB_ACTIONS && failures.length <= 10) console.error(`::error title=Smoke test::${m}`); // shows up as a CI annotation
};

async function launch() {
  if (process.env.CHROMIUM_PATH) return chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  for (const channel of ['msedge', 'chrome', undefined]) {
    try { return await (channel ? chromium.launch({ channel }) : chromium.launch()); } catch { /* try next */ }
  }
  throw new Error('No Chromium-based browser found (set CHROMIUM_PATH)');
}

/** Taps a card at a point where it is actually the topmost element (a real finger can only hit visible parts). */
async function tapCard(page, i, tag, soft = false) {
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
  if (!pt) { if (!soft) fail(`${tag}: card ${i} has no tappable area`); return false; }
  await page.mouse.click(pt.x, pt.y);
  return true;
}

/** Sets players reel (first slider) and cards reel (second slider) via keyboard keys. */
async function setReels(page, playersKey, cardsKey) {
  await page.locator('[role=slider]').nth(0).focus();
  await page.keyboard.press(playersKey);
  await page.locator('[role=slider]').nth(1).focus();
  await page.keyboard.press(cardsKey);
}

/** The deck-shuffle overlay (shown at every game and round start) must appear and then go away by itself. */
async function waitShuffled(page) {
  await page.waitForSelector('.shuffle', { state: 'detached', timeout: 15000 });
}

/** Waits until only `n` players have not drawn yet (the draw flight has landed). Slow machines need more than a fixed sleep. */
async function waitTodo(page, n) {
  await page.waitForFunction((k) => document.querySelectorAll('.player.todo').length === k, n, { timeout: 30000 });
}

/** Waits for the hands to be dealt and, with 2+ players, for the winning cards to pop out by themselves. */
async function settleHands(page, players) {
  await page.waitForSelector('.hcard', { timeout: 15000 });
  if (players >= 2) await page.waitForSelector('.hcard[aria-pressed=true]', { timeout: 15000 });
  await page.waitForTimeout(900); // transitions finish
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
      // Resting hand cards are held half past the screen edge on purpose; a popped card must be fully on screen.
      const held = el.classList.contains('hcard') && el.getAttribute('aria-pressed') !== 'true';
      if (!held && (r.left < -0.5 || r.top < -0.5 || r.right > w + 0.5 || r.bottom > h + 0.5)) out.push(`clipped: ${name}`);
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
      await waitShuffled(page);
      await page.waitForSelector('.player');
      if ((await page.locator('.player').count()) !== 2) fail(`${tag}: expected 2 player icons`);
      if ((await page.locator('.hcard').count()) !== 0) fail(`${tag}: cards must not be drawn automatically`);
      await layoutProblems(page, `${tag} play (before draw)`);
      const left = async () => (await page.locator('.deck-left').textContent()).replace(/\D+/g, '');
      if ((await left()) !== '54') fail(`${tag}: deck should start with 54, got ${await left()}`);
      await page.locator('.player').nth(0).click();
      await page.waitForTimeout(250);
      await layoutProblems(page, `${tag} mid-flight`);
      await waitTodo(page, 1);
      if ((await left()) !== '49') fail(`${tag}: deck should show 49 after one draw, got ${await left()}`);
      await page.locator('.player').nth(0).click(); // not everyone drew yet -> no hand
      await page.waitForTimeout(200);
      if ((await page.locator('.hcard').count()) !== 0) fail(`${tag}: hand shown before everyone drew`);
      await page.locator('.player').nth(1).click();
      await waitTodo(page, 0);
      if ((await left()) !== '44') fail(`${tag}: deck should show 44, got ${await left()}`);
      await page.waitForSelector('.hcard'); // all drawn -> every player's hand appears next to their icon
      await settleHands(page, 2); // dealt, then the winning cards pop out
      if ((await page.locator('.hcard').count()) !== 10) fail(`${tag}: expected 2 hands of 5`);
      const all = await page.locator('.hcard').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
      if (new Set(all).size !== 10) fail(`${tag}: players must hold different cards`);
      const sameSeat = await page.evaluate(() => [...document.querySelectorAll('.seat')].every((seat) => seat.querySelector('.player') && seat.querySelectorAll('.hcard').length === 5));
      if (!sameSeat) fail(`${tag}: each hand must sit in the same seat as its player icon`);
      await layoutProblems(page, `${tag} hands`);
      // the winner's cards popped out by themselves (Biggest card: one card per winner; 1–2 winners)
      const auto = await page.locator('.hcard[aria-pressed=true]').count();
      if (auto < 1 || auto > 2) fail(`${tag}: expected 1-2 winning cards popped automatically, got ${auto}`);
      await layoutProblems(page, `${tag} winners popped`);
      for (let k = 0; k < auto; k++) {
        const idx = await page.evaluate(() => [...document.querySelectorAll('.hcard')].findIndex((e) => e.getAttribute('aria-pressed') === 'true'));
        await tapCard(page, idx, tag); // put it back
        await page.waitForTimeout(150);
      }
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 0) fail(`${tag}: winning cards not put back`);
      await tapCard(page, 1, tag); // player 1's hand
      await page.waitForTimeout(700);
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 1) fail(`${tag}: card not popped out`);
      await layoutProblems(page, `${tag} popped`);
      await tapCard(page, 7, tag); // player 2's hand, independent
      await page.waitForTimeout(700);
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 2) fail(`${tag}: hands must pop cards independently`);
      // switch inside hand 1: tap any other card of hand 1 that the popped card does not cover
      let switched = false;
      for (const k of [3, 2, 4, 0]) if (!switched) switched = await tapCard(page, k, tag, true);
      if (!switched) fail(`${tag}: no other card of hand 1 can be tapped`);
      await page.waitForTimeout(700);
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 2) fail(`${tag}: pop did not switch within a hand`);
      await layoutProblems(page, `${tag} two popped`);
      for (let k = 0; k < 2; k++) {
        const idx = await page.evaluate(() => [...document.querySelectorAll('.hcard')].findIndex((e) => e.getAttribute('aria-pressed') === 'true'));
        if (idx >= 0) await tapCard(page, idx, tag);
        await page.waitForTimeout(150);
      }
      await page.waitForTimeout(150);
      if ((await page.locator('.hcard[aria-pressed=true]').count()) !== 0) fail(`${tag}: cards not put back`);
      // restart dialog fits, then cancel via Escape
      await page.locator('.toprow .row .btn').last().click();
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
  await setReels(page, 'Home', 'End');
  const val = await page.locator('[role=slider]').nth(1).getAttribute('aria-valuenow');
  if (val !== '27') fail(`${label}: End key gave ${val} (2 players -> 27 cards each)`);
  if ((await page.locator('[role=slider]').nth(0).getAttribute('aria-valuenow')) !== '2') fail(`${label}: Home on players should stop at 2`);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await waitShuffled(page);
  await page.locator('.player').nth(0).click();
  await waitTodo(page, 1);
  await page.locator('.player').nth(1).click();
  await waitTodo(page, 0);
  if ((await page.locator('.deck-left').textContent()) !== 'Deck is empty') fail(`${label}: deck should be empty after drawing 54`);
  await page.waitForSelector('.hcard'); // everyone drew -> hand is presented automatically
  await settleHands(page, 2);
  const labels = await page.locator('.hcard').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  if (new Set(labels).size !== 54) fail(`${label}: expected 54 unique cards, got ${new Set(labels).size}`);
  await layoutProblems(page, `${label} 54 cards`);
  // tap any tappable card of the 27-card hand 2 (a winner's popped card may cover some) and check it toggles
  let toggled = false;
  for (const k of [40, 41, 39, 42, 38, 36, 44]) {
    if (toggled) break;
    const before = await page.locator('.hcard').nth(k).getAttribute('aria-pressed');
    if (!(await tapCard(page, k, `${label} 54`, true))) continue;
    await page.waitForTimeout(700);
    toggled = (await page.locator('.hcard').nth(k).getAttribute('aria-pressed')) !== before;
  }
  if (!toggled) fail(`${label}: 54-card pop toggle failed`);
  await ctx.close();
  // Auto-draw: shuffle overlay first, then everyone draws without a tap; Next round shuffles again and auto-deals
  {
    const ca = await browser.newContext({ locale: 'en-US', viewport: { width: 390, height: 844 }, hasTouch: true });
    const pa = await ca.newPage();
    await pa.goto(url);
    await pa.getByRole('switch', { name: /Auto-draw/ }).click();
    if ((await pa.getByRole('switch', { name: /Auto-draw/ }).getAttribute('aria-checked')) !== 'true') fail(`${label}: Auto-draw switch did not turn on`);
    await pa.getByRole('button', { name: 'Start', exact: true }).click();
    await pa.waitForSelector('.shuffle', { timeout: 5000 }).catch(() => fail(`${label}: no shuffle animation at game start`));
    await waitShuffled(pa);
    await settleHands(pa, 2);
    await pa.getByRole('button', { name: 'Next round' }).click();
    await pa.waitForSelector('.shuffle', { timeout: 5000 }).catch(() => fail(`${label}: no shuffle animation at the next round`));
    await waitShuffled(pa);
    await pa.waitForFunction(() => document.querySelectorAll('.player.todo').length === 0, null, { timeout: 30000 });
    await settleHands(pa, 2);
    await ca.close();
  }
  // two players holding 27 cards each (all 54 cards on screen) must fit every viewport
  for (const [w, h] of VIEWPORTS) {
    const c2 = await browser.newContext({ locale: 'en-US', viewport: { width: w, height: h }, hasTouch: true });
    const p2 = await c2.newPage();
    await p2.goto(url);
    await setReels(p2, 'Home', 'End');
    await p2.getByRole('button', { name: 'Start', exact: true }).click();
    await waitShuffled(p2);
    await p2.locator('.player').nth(0).click();
    await waitTodo(p2, 1);
    await p2.locator('.player').nth(1).click();
    await waitTodo(p2, 0);
    await p2.waitForSelector('.hcard');
    await settleHands(p2, 2);
    await layoutProblems(p2, `${label} 54 cards ${w}x${h}`);
    await c2.close();
  }
  // four players with the maximum 13 cards each (52 cards on screen at once) must fit every viewport
  for (const [w, h] of VIEWPORTS) {
    const c3 = await browser.newContext({ locale: 'en-US', viewport: { width: w, height: h }, hasTouch: true });
    const p3 = await c3.newPage();
    await p3.goto(url);
    await setReels(p3, 'End', 'End');
    await p3.getByRole('button', { name: 'Start', exact: true }).click();
    await waitShuffled(p3);
    for (let i = 0; i < 4; i++) {
      await p3.locator('.player').nth(i).click();
      await waitTodo(p3, 3 - i);
    }
    await p3.waitForSelector('.hcard');
    await settleHands(p3, 4);
    if ((await p3.locator('.hcard').count()) !== 52) fail(`${label} 4x13 ${w}x${h}: expected 52 cards on screen`);
    await layoutProblems(p3, `${label} 4 players x13 ${w}x${h}`);
    await c3.close();
  }
  // Pokémon mode: four players with the maximum 25 cards each (100 cards on screen) must fit every viewport and language
  for (const [loc, , , pkName] of [...LOCALES.map((l) => [...l, l[0] === 'zh-CN' ? '宝可梦' : l[0] === 'nb-NO' ? 'Pokémon' : 'Pokémon'])]) {
    for (const [w, h] of loc === 'en-US' ? VIEWPORTS : [VIEWPORTS[0], VIEWPORTS[3]]) {
      const c4 = await browser.newContext({ locale: loc, viewport: { width: w, height: h }, hasTouch: true });
      const p4 = await c4.newPage();
      const errs = [];
      p4.on('pageerror', (e) => errs.push(String(e)));
      await p4.goto(url);
      await p4.getByRole('button', { name: pkName, exact: true }).click();
      if ((await p4.locator('[role=radio]').count()) !== 2) fail(`${label} pokemon ${loc} ${w}x${h}: expected exactly 2 rules`);
      await setReels(p4, 'End', 'End');
      await layoutProblems(p4, `${label} pokemon home ${loc} ${w}x${h}`);
      await p4.locator('.btn.start').click();
      await waitShuffled(p4);
      for (let i = 0; i < 4; i++) {
        await p4.locator('.player').nth(i).click();
        await waitTodo(p4, 3 - i);
      }
      await p4.waitForSelector('.hcard');
      await settleHands(p4, 4);
      if ((await p4.locator('.hcard').count()) !== 100) fail(`${label} pokemon ${loc} ${w}x${h}: expected 100 cards on screen`);
      if ((await p4.locator('.pk-level').count()) !== 100) fail(`${label} pokemon ${loc} ${w}x${h}: every card shows its level`);
      await layoutProblems(p4, `${label} pokemon 4 players x25 ${loc} ${w}x${h}`);
      // a popped card enlarges when touched again and goes back into the hand when the big card is touched
      const popIdx = await p4.evaluate(() => [...document.querySelectorAll('.hcard')].findIndex((e) => e.getAttribute('aria-pressed') === 'true'));
      if (popIdx < 0) fail(`${label} pokemon ${loc} ${w}x${h}: no winning card popped`);
      else if (await tapCard(p4, popIdx, `${label} pokemon ${loc} ${w}x${h}`, true)) {
        await p4.waitForSelector('.zoom-card', { timeout: 3000 }).catch(() => fail(`${label} pokemon ${loc} ${w}x${h}: popped card did not enlarge`));
        await p4.waitForTimeout(450); // let the zoom-in animation finish
        const box = await p4.locator('.zoom-card').boundingBox();
        if (box && (box.x < -0.5 || box.y < -0.5 || box.x + box.width > w + 0.5 || box.y + box.height > h + 0.5)) fail(`${label} pokemon ${loc} ${w}x${h}: enlarged card does not fit the screen`);
        if (box && box.height < h * 0.6) fail(`${label} pokemon ${loc} ${w}x${h}: enlarged card is too small (${box.height | 0}px)`);
        await p4.locator('.zoom-card').click();
        await p4.waitForTimeout(300);
        if ((await p4.locator('.zoom-card').count()) !== 0) fail(`${label} pokemon ${loc} ${w}x${h}: enlarged card did not close`);
        if ((await p4.locator('.hcard').nth(popIdx).getAttribute('aria-pressed')) !== 'false') fail(`${label} pokemon ${loc} ${w}x${h}: card should be back in the hand`);
      }
      // the all-cards browser
      await p4.locator('.cards-btn').click();
      await p4.waitForSelector('.card-slide');
      if ((await p4.locator('.card-slide').count()) !== 100) fail(`${label} pokemon ${loc} ${w}x${h}: browser should hold 100 cards`);
      await layoutProblems(p4, `${label} pokemon browser ${loc} ${w}x${h}`);
      const first = await p4.locator('.browser-count').textContent();
      await p4.locator('.browser-nav .btn').last().click();
      await p4.waitForTimeout(700);
      if ((await p4.locator('.browser-count').textContent()) === first) fail(`${label} pokemon ${loc} ${w}x${h}: browser did not move to the next card`);
      await p4.locator('.cards-close').click();
      if ((await p4.locator('.card-slide').count()) !== 0) fail(`${label} pokemon ${loc} ${w}x${h}: browser did not close`);
      if (errs.length) fail(`${label} pokemon ${loc} ${w}x${h}: ${errs.join('; ')}`);
      await c4.close();
    }
  }
  console.log(`  54-card hand: ${new Set(labels).size} unique labels; fits all viewports`);
}

const browser = await launch();
if (process.env.SMOKE_WIDE_FONT) {
  // Simulates the wider fallback fonts of CI machines (Verdana ~ DejaVu Sans) to catch layouts that only fit with narrow fonts.
  const original = browser.newContext.bind(browser);
  browser.newContext = async (opts) => {
    const ctx = await original(opts);
    await ctx.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const st = document.createElement('style');
        st.textContent = ':root{--font: Verdana, "DejaVu Sans", sans-serif !important} body,button{font-family: Verdana, "DejaVu Sans", sans-serif !important}';
        document.head.appendChild(st);
      });
    });
    return ctx;
  };
}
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
