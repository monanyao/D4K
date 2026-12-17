# Deck for Kids (D4K) — Specification

Derived from [intend.md](intend.md). Normative keywords: **MUST**, **SHOULD**, **MAY**.
Status: MVP (Classic mode only). Distribution: GitHub Pages **and** portable `file://` (double-click `index.html`). Languages: English (`en`), Simplified Chinese (`zh-CN`), Norwegian Bokmål (`nb`).

## 1. Overview
D4K is a static, mobile-first card-drawing web app hosted on GitHub Pages. The player picks a number of cards (1–54) with a rotary-dial control, the app shuffles a 54-card deck and reveals that many unique cards one at a time. No backend, account, tracking, or persistence.

### Non-goals (MVP)
Scoring, turns, timers, win conditions, additional modes, service worker/offline, persisted sessions, user accounts, analytics.

## 2. Stack and build
| Item | Decision |
|---|---|
| Tooling | Vite + TypeScript (strict) + React |
| Output | Static `dist/`; portable: a single self-contained `dist/index.html` (inlined classic JS + CSS + SVG) runnable from `file://` |
| Hosting | GitHub Pages project site; Vite `base: './'` (relative) so the same build works on any subpath, domain, or `file://` |
| Build config | Rollup/Rolldown output `format: 'iife'`, `codeSplitting: false`; `build.modulePreload: false`; `scripts/postbuild.mjs` inlines JS/CSS into `dist/index.html` as a classic script at the end of `<body>` (no `type="module"`/`crossorigin`); `scripts/check-dist.mjs` enforces it |
| CI/CD | `.github/workflows/deploy.yml`: on push to `main` run lint (boundary check + `tsc`) → unit tests → build → smoke tests (subpath + `file://`) → deploy `dist/`; also upload `D4K-portable.zip` (the single `index.html`) as a build artifact |
| Runtime deps | None external; no CDN, fonts, or network calls at runtime |
| Portability | Opening `index.html` directly (no server) MUST work offline in current Chrome, Edge, Firefox, Safari (desktop) and mobile browsers that can open local files |
| Browsers | Current mobile Safari (iOS) and Chrome (Android); desktop evergreen as a bonus |

### 2.1 Portable (`file://`) constraints
Browsers treat `file://` pages as opaque origins, so the following are **forbidden** in the app:
- `<script type="module">`, `crossorigin` attributes, `modulepreload`, dynamic `import()`, code-split chunks.
- `fetch()`/XHR of local files (e.g. JSON catalogs, SVG files) — locale catalogs and card art are compiled into the bundle instead.
- Web workers or service workers loaded from files; `pushState`/path-based routing; absolute (`/…`) asset URLs.
- Cookies/storage assumptions (the app uses none).

Allowed: relative `<img src>`/CSS `url()` to bundled assets (or inlined data URIs/SVG), `crypto.getRandomValues` (available in `file://`), `Intl`, inline `<script>`/`<style>`.
Card art is inlined (React SVG components or an inline SVG sprite) so a single HTML file is sufficient. WebP/raster assets, if any, are base64-inlined.

## 3. Architecture
```text
src/
  app/          # App shell, screen state machine, providers
  components/   # Dial, Button, CardView, LanguageSwitcher, ConfirmDialog
  core/         # shuffle.ts, session.ts, validate.ts, types.ts (mode-agnostic)
  i18n/         # en.ts, zh-CN.ts, nb.ts, index.ts (provider, useT, detectLocale, formatters)
  modes/
    registry.ts
    classic/    # index.ts, deck.ts, theme.ts, i18n.ts, assets/
  styles/       # tokens.css, layout.css
public/icons/
.github/workflows/deploy.yml
```

### 3.1 Types
```ts
type Locale = 'en' | 'zh-CN' | 'nb';
type Card = { id: string; rank: string; suit: string | null; asset?: string }; // no translated text
type GameMode = {
  id: string;
  nameKey: string;
  theme: Record<string, string>;      // CSS custom property tokens
  createDeck(): Card[];               // fresh deck per call, never shared
  cardLabel(card: Card, locale: Locale): string;
  minDraw: number;
  maxDraw: number;
};
type Session = { modeId: string; count: number; cards: Card[]; drawn: number }; // current card = cards[drawn - 1]; drawn 0 = nothing drawn yet
type Screen = 'home' | 'play'; // 'play' has two states: drawing and finished (drawn === count)
```

### 3.2 Rules
- `registry.ts` explicitly registers implemented modes only; the selector and draw bounds derive from it.
- `createSession(modeId, count)`: look up mode (throw on unknown) → `createDeck()` → validate unique ids and `minDraw ≤ count ≤ min(maxDraw, deck.length)` → Fisher–Yates shuffle → `slice(0, count)`.
- Shuffle uses `crypto.getRandomValues` with rejection sampling (no modulo bias); input array is not mutated.
- `core/` MUST NOT import from `modes/` or reference suits/ranks/art. Modes MUST NOT import from each other.
- Changing mode discards the session, applies the new theme tokens (set on the root element) and new bounds.

## 4. Screens and behavior

### 4.1 Home (setup)
- Branding (title "Deck for Kids" — localized tagline), language switcher, mode selector (Classic enabled; no placeholder modes are rendered, or any shown as disabled with no start path), rotary dial, numeric value display, **Start** button.
- Dial value: integer 1–54, default 5, clamped.
- Start → `createSession` → screen `play` in place (no navigation, no history entries).

### 4.2 Play
- **Deck pile:** a small stack of card backs in the top bar with a localized "{n} left" caption ("Deck is empty" at 0). The stack shows up to 3 layers.
- **Before the first draw:** the stage shows an empty dashed card slot; the only primary action is **Draw a card**.
- **Draw:** one press of **Draw a card** / **Draw again** calls `drawCard` (drawn + 1), remaining decreases by one, and the new card is presented large in the stage. **No Previous/Next**; past cards are not revisitable.
- **Draw animation:** the new card element animates from the deck pile's on-screen rect to its final place (translate + scale + `rotateY` flip from back to face, ≈750 ms, ease-out, small arc) using the Web Animations API on the card's inner element (measured with `getBoundingClientRect`; no layout shift). Both faces exist (back + front, `backface-visibility: hidden`). Skipped when `prefers-reduced-motion: reduce` or when `Element.animate` is unavailable; the card is then shown instantly. The card is announced immediately, not after the animation. Pressing Draw during an animation cancels it and starts the next one.
- Controls: **Home**, **Restart**, language switcher, **Draw**. Draw is the dominant button (≥ 56 px tall).
- **Restart** opens an in-viewport confirm dialog (Cancel / Restart); on confirm creates a new session with the same mode and count with 0 drawn. Dialog traps focus, closes on Esc, needs no scrolling.
- **Home** returns to setup (session discarded; dial keeps last chosen count in memory).

### 4.3 Finished
- When `drawn === count`: the deck pile and Draw button are replaced by a friendly "Well done! You drew all {n} cards." message in the top bar and **Play again** (new session, same mode/count) / **Home** buttons. The last card stays visible. `drawCard` on a finished session is a no-op.

### 4.4 State
In-memory React state only (`mode`, `count`, `cards`, `drawn`, `locale`). No cookies, localStorage, IndexedDB, or network storage. Reload resets everything.

## 5. Rotary dial component
- Visual: brass telephone-style dial with finger holes and a rotating ring; large numeric readout.
- Inputs: touch/pointer drag (angular, relative — no precision required), mouse, keyboard, and a visible fallback: **−** / **+** buttons (≥ 44×44 px) plus step-10 shortcuts.
- Accessibility: `role="slider"` (or native `<input type="range">` underneath) with `aria-valuemin=1`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` (localized, e.g. "5 cards"); Arrow keys ±1, PageUp/PageDown ±10, Home/End min/max. Value changes announced via a polite live region.
- `touch-action: none` applies only to the dial surface; the rest of the page keeps default gestures.
- Haptic/sound: none by default; no autoplay audio.

## 6. Classic mode
### 6.1 Deck
54 cards: for each suit `C D H S` × rank `A 2 3 4 5 6 7 8 9 10 J Q K` → id `"{rank}{suit}"` (e.g. `10H`, `QS`), plus `JOKER-1` (rank `JOKER`, suit `null`, red/colour-styled) and `JOKER-2` (black/other styling) — visually and nominally distinct. Ids are stable and unique.

### 6.2 Card face
Large corner index (rank + suit glyph), strong red/black distinction **plus** shape (suit glyph) so colour is never the sole cue, pips for 2–10, illustrated steampunk-friendly face cards, whimsical (non-scary) Jokers. Legible at 320 px wide. Original or properly licensed SVG/WebP only; `assets/LICENSES.md` lists provenance.

### 6.3 Theme
Victorian Gothic steampunk for kids: brass gears, clockwork, ornate frames, warm parchment, deep teal/plum, soft lantern glow. Tokens (illustrative): `--c-bg`, `--c-surface`, `--c-accent`, `--c-ink`, `--c-red`, `--c-black`, `--font-display`, `--radius`. Text contrast ≥ 4.5:1 (3:1 for large text and UI components). Decoration never reduces legibility.

## 7. Internationalization

### 7.1 Locales and detection
| Code | Language | Switcher label |
|---|---|---|
| `en` | English (default, fallback) | English |
| `zh-CN` | Simplified Chinese | 中文 |
| `nb` | Norwegian Bokmål | Norsk |

`detectLocale(languages: readonly string[])`: first match wins — `zh*` → `zh-CN`; `nb`, `nn`, `no*` → `nb`; `en*` → `en`; otherwise `en`. The user's switcher choice overrides detection and lives in memory only.

### 7.2 Catalogs
- One catalog per locale, flat or namespaced string keys, identical key sets. `en.ts` defines the type; `zh-CN.ts` and `nb.ts` are typed against it (missing key = compile error).
- Interpolation via simple `{name}` placeholders; counts and positions use `Intl.NumberFormat`; plurals use `Intl.PluralRules` (Norwegian and English: one/other; Chinese: other).
- No user-facing literal strings in components. Card ids/ranks/suits are never translated; labels are computed on render via `mode.cardLabel(card, locale)`.
- On switch: update context → rerender, set `document.documentElement.lang`, set `document.title`, announce politely ("Language: Norsk"). Session (cards and drawn count) and dial value are preserved.

### 7.3 Core strings (initial catalog)
| Key | en | zh-CN | nb |
|---|---|---|---|
| `app.title` | Deck for Kids | 儿童纸牌 | Kortstokk for barn |
| `app.tagline` | Pick a number and draw cards! | 选个数字，开始抽牌！ | Velg et tall og trekk kort! |
| `lang.label` | Language | 语言 | Språk |
| `mode.label` | Game mode | 游戏模式 | Spillmodus |
| `mode.classic` | Classic | 经典 | Klassisk |
| `dial.label` | Number of cards | 牌的数量 | Antall kort |
| `dial.value` | {n, plural, one {# card} other {# cards}} | {n} 张牌 | {n, plural, one {# kort} other {# kort}} |
| `dial.inc` / `dial.dec` | More cards / Fewer cards | 增加 / 减少 | Flere kort / Færre kort |
| `action.start` | Start | 开始 | Start |
| `action.draw` | Draw a card | 抽一张牌 | Trekk et kort |
| `action.drawAgain` | Draw again | 再抽一张 | Trekk igjen |
| `deck.left` | {n} left | 剩 {n} 张 | {n} igjen |
| `deck.empty` | Deck is empty | 牌已抽完 | Stokken er tom |
| `action.home` | Home | 首页 | Hjem |
| `action.restart` | Restart | 重新开始 | Start på nytt |
| `action.playAgain` | Play again | 再玩一次 | Spill igjen |
| `action.cancel` | Cancel | 取消 | Avbryt |
| `confirm.restart` | Shuffle and draw again? | 重新洗牌并抽牌？ | Stokke og trekke på nytt? |
| `play.position` | Card {i} of {n} | 第 {i} 张，共 {n} 张 | Kort {i} av {n} |
| `end.title` | Well done! | 太棒了！ | Bra jobba! |
| `end.body` | You saw all {n} cards. | 你看完了全部 {n} 张牌。 | Du så alle {n} kortene. |

(The catalog is implemented with the simple placeholder/`Intl` scheme from 7.2; the ICU-like plural notation above is illustrative.)

### 7.4 Classic card names
| | en | zh-CN | nb |
|---|---|---|---|
| Clubs `C` | clubs | 梅花 | kløver |
| Diamonds `D` | diamonds | 方块 | ruter |
| Hearts `H` | hearts | 红桃 | hjerter |
| Spades `S` | spades | 黑桃 | spar |
| `A` | Ace | A（王牌） | ess |
| `J` / `Q` / `K` | Jack / Queen / King | J / Q / K | knekt / dame / konge |
| `JOKER-1` | Joker (red) | 大王 | joker (rød) |
| `JOKER-2` | Joker (black) | 小王 | joker (svart) |

Label patterns: en `"{rank} of {suit}"` → "Queen of hearts"; zh-CN `"{suit}{rank}"` → "红桃Q"; nb `"{rank} i {suit}"` → "dame i hjerter" (hearts: "hjerter"). Numbered cards use digits in all locales. Printed corner indices stay A/2–10/J/Q/K and suit glyphs in all locales.

### 7.5 Typography and layout
- Font stacks are system-only, with CJK fallbacks: `system-ui, -apple-system, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`. No CJK webfonts, no CDNs.
- Norwegian strings may be ~30% longer than English; buttons use wrapping/flexible widths with `min-height: 44px`, never fixed text widths. Chinese uses `line-height ≥ 1.5` and no letter-spacing. Layout uses `lang`-aware CSS where needed (`:lang(zh)`).
- Every locale MUST pass the viewport matrix in §8 without scrolling or clipping.

## 8. Layout and mobile contract
- `html, body { height: 100%; overflow: hidden; }`; app root `height: 100vh; height: 100dvh;` with `env(safe-area-inset-*)` padding.
- Grid/flex with `min-height: 0`; card and controls scale with `clamp()` and viewport/container units; at short heights or landscape, controls move beside the card.
- Required viewport matrix (every screen, every locale, 100% and 200% text zoom where feasible): 320×568, 375×667, 390×844, 568×320 (landscape), 667×375 (landscape), 844×390 (landscape).
- Touch targets ≥ 44×44 px; visible `:focus-visible` outlines; no hover-only behavior.
- `prefers-reduced-motion: reduce` disables dial spin, card flip, and decorative animations (instant state change); default transitions ≤ 200 ms.

## 9. Accessibility
- Semantic `<button>`s with localized accessible names; card region uses `aria-live="polite"` announcing "{position}: {card label}"; the live region is scoped to the card viewer (not the whole page).
- Color is never the only suit/state cue. Contrast per §6.3. Screen-reader-only text for card faces; decorative art is `aria-hidden`.
- Keyboard: full operation by keyboard; dialog focus trap and restoration; `Enter`/`Space` activate buttons (Draw is a normal button). The animated card is purely visual; the live region announces "Card {i} of {n}: {label}" and, on the last card, the completion message.
- Child-safe: no ads, tracking, external links in the play flow, or personal data.

## 10. Privacy and licensing
No network calls at runtime, no storage APIs, no analytics. Asset provenance and licenses are documented in `src/modes/classic/assets/LICENSES.md`. Fonts are system fonts only.

## 11. Testing

### 11.1 Unit (Vitest)
- Deck: exactly 54 cards, unique ids, 52 standard + 2 Jokers, 13 ranks × 4 suits, Jokers' suit `null`.
- Shuffle: output is a permutation; input unmutated; distribution sanity test with seeded/stubbed RNG; rejection sampling has no modulo bias.
- Session: draws N distinct cards for N = 1…54; rejects 0, 55, non-integers, unknown mode; new session starts with 0 drawn; `drawCard` reveals exactly one card per call, decrements `remaining`, never exceeds N and is a no-op when finished; all N drawn cards are distinct.
- Mode isolation: two `createDeck()` calls return independent arrays; mutating one does not affect another; `core/` has no import of `modes/` (lint rule or test).
- i18n: catalogs have identical key sets; `detectLocale` cases (`zh-CN`, `zh-TW`→`zh-CN`, `nb-NO`, `nn`, `no`, `en-GB`, `fr`→`en`, empty→`en`); `cardLabel` returns a non-empty, unique label for all 54 cards in all three locales; switching locale does not alter session cards or index.

### 11.2 Component / e2e (Vitest + Testing Library; Playwright optional)
- Dial reachable and operable via keyboard, buttons, and pointer drag; every value 1–54 selectable.
- Full flow: Home → Start (empty slot, "N left") → Draw × N (card shown each time, count decreases, no Previous/Next) → finished message → Play again / Home; Restart confirm/cancel. In the real-browser smoke test the animation runs (Web Animations API) and layout checks run both before and after a draw.
- Reduced motion: with `prefers-reduced-motion`, the card appears with no animation.
- Language switch on Home and in Play updates text, `lang`, and live-region output without resetting state.
- Viewport matrix in §8 × three locales: no document scroll (`scrollHeight ≤ clientHeight`) and no control outside the viewport.
- Automated a11y checks (axe) on each screen/locale.

### 11.3 Build smoke tests
1. **Subpath:** build, serve `dist/` under `/D4K/`, verify page loads, no 404s, language switch works, Start reveals a card.
2. **Portable `file://`:** open `dist/index.html` via a `file://` URL in headless Chromium (Playwright; also Firefox/WebKit where available) with network blocked. Verify: zero console errors, zero network requests, all three languages render, Start → Next through all cards → End works, and all 54 card faces render.
3. **Static guard:** a build check fails if `dist/index.html` contains `type="module"`, `crossorigin`, `modulepreload`, or references to external `http(s)://` resources (other than the SVG/XML namespace strings), or if `dist/` holds more than the expected files.

## 12. Acceptance criteria
All items from [intend.md §9](intend.md), including the portable `file://` criterion and the i18n criteria (three languages complete, catalog parity, 54 card labels per locale, no-scroll in every locale at 320×568).

## 13. Delivery plan
1. Scaffold Vite/React/TS with the portable build config (§2.1), CI workflow, shell, i18n provider + catalogs.
2. Core (shuffle/session) + registry + Classic deck/labels with tests.
3. Dial and Home screen with language switcher.
4. Play screen: deck pile, draw animation, finished state, confirm dialog.
5. Steampunk art and theme tokens.
6. Responsive, a11y, i18n layout verification; production smoke test; deploy.

## 14. Open items (deferred)
Rules beyond draw/reveal; card flip vs. immediate reveal; face-card and Joker artwork sourcing; session persistence; future modes; additional languages (e.g. `nn`, `zh-TW`) and whether to remember the language choice (would need to be documented as non-personal storage).
