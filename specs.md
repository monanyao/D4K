# Deck for Kids (D4K) — Specification

Derived from [intend.md](intend.md). Normative keywords: **MUST**, **SHOULD**, **MAY**.
Status: MVP (Classic mode only). Distribution: GitHub Pages **and** portable `file://` (double-click `index.html`). Languages: English (`en`), Simplified Chinese (`zh-CN`), Norwegian Bokmål (`nb`).

## 1. Overview
D4K is a static, mobile-first card-drawing web app hosted on GitHub Pages. The player picks a number of cards (1–54) with a steampunk mechanical number reel, the app shuffles a 54-card deck and deals that many unique cards into a fanned hand; touching a card pops it out and focuses it. No backend, account, tracking, or persistence.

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
The Vite source template is `dev.html` (it references `/src/main.tsx` as a module, so it is blank on `file://`). `scripts/postbuild.mjs` turns the build into one self-contained classic-script file, writes it to `dist/index.html` **and** to the repo-root `index.html` (committed), so double-clicking the root `index.html` always runs the latest build. `npm run dev` serves `dev.html`.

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
  components/   # NumberReel, Hand, DeckPile, CardFace, CardBack, Background, Gauge, Gear, LanguageSwitcher, ConfirmDialog
  core/         # shuffle.ts, session.ts, handLayout.ts, types.ts (mode-agnostic)
  i18n/         # en.ts, zh-CN.ts, nb.ts, index.ts (provider, useT, detectLocale, formatters)
  modes/
    registry.ts
    classic/    # index.ts, deck.ts, theme.ts, i18n.ts, assets/
  styles/       # app.css (tokens, layout, backdrop)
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
type Session = { modeId: string; count: number; cards: Card[] }; // the dealt hand, in order
// UI state (not in core): focus: number | null  — index of the card popped out of the hand
type Screen = 'home' | 'play';
```

### 3.2 Rules
- `registry.ts` explicitly registers implemented modes only; the selector and draw bounds derive from it.
- `createSession(modeId, count)`: look up mode (throw on unknown) → `createDeck()` → validate unique ids and `minDraw ≤ count ≤ min(maxDraw, deck.length)` → Fisher–Yates shuffle → `slice(0, count)`.
- Shuffle uses `crypto.getRandomValues` with rejection sampling (no modulo bias); input array is not mutated.
- `core/` MUST NOT import from `modes/` or reference suits/ranks/art. Modes MUST NOT import from each other.
- Changing mode discards the session, applies the new theme tokens (set on the root element) and new bounds.

## 4. Screens and behavior

### 4.1 Home (setup)
- Branding: title on a riveted nameplate flanked by two animated pressure gauges, localized tagline, language switcher, mode selector (Classic enabled; no placeholder modes), the **number reel** (§5), and a **Start** button (copper pressure plate with a slowly turning gear).
- Reel value: integer 1–54, default 5, clamped.
- Start → `createSession` → screen `play` in place (no navigation, no history entries).

### 4.2 Play (hand model)
- **Deal:** the N cards start stacked on the **deck pile** (top bar, caption "{n} left" → "Deck is empty" once dealt) face-down and fly into the hand with a stagger (`min(70 ms, 900/N)` per card), flipping face-up (`transform` transitions on `.hcard` and its inner flip element, ≈0.5 s each). All cards are always visible; there is no Draw, Previous or Next control and no end screen.
- **Hand layout** (`core/handLayout.ts`, pure and unit-tested): the table (everything below the top bar) is split into a **focus area** (top half, or left 40 % when `W > 1.5·H`) and a **hand area**. The hand is a fan: one row tilted by up to ±12° on a shallow arc when it fits; otherwise N is split into several overlapped rows (each row reveals ≥ 30 % of card height, each card ≥ 26 px of its left strip). The row count maximizing card size is chosen. Every card (including tilt overhang) stays fully inside the table for N = 1…54. The hand itself (fingers) is **not** drawn.
- **Pop out / focus:** tapping a hand card sets `focus = i`; that card transitions to the focus area, enlarged (card height ≤ focus area height − caption), above all other cards (`z-index`), with its localized name as a caption. Its slot in the hand stays empty. Before any focus, a dashed slot with the hint "Tap a card to pick it out" marks the focus area.
- **Put back / switch:** tapping the focused card sets `focus = null` and the card returns to its hand position; tapping another card makes that card the focus (the previous one returns). `toggleFocus(current, tapped)` implements this. At most one card is focused.
- Each hand card is a `<button aria-pressed>` with its localized card name. Keyboard: roving tabindex; ←/↑ and →/↓ move between cards, Home/End jump, Enter/Space toggle, Escape puts the focused card back. A polite live region announces "{label} picked out" / "{label} back in your hand".
- **Reduced motion:** transitions are disabled, so dealing and pop-out are instant.
- Controls: **Home**, **Restart**, language switcher. **Restart** opens an in-viewport confirm dialog (Cancel / Restart); on confirm it reshuffles and redeals the same mode and count (focus cleared). Dialog traps focus, closes on Esc, needs no scrolling.
- **Home** returns to setup (session discarded; the reel keeps the last chosen count in memory).

### 4.3 Removed flows
The one-at-a-time Draw flow and the completion screen were replaced by the hand model above.

### 4.4 State
In-memory React state only (`mode`, `count`, `cards`, `focus`, `locale`). No cookies, localStorage, IndexedDB, or network storage. Reload resets everything.

## 5. Number reel component (`NumberReel`)
- **Visual:** a brass housing (copper-edged, riveted) with two **mechanical digit drums** (tens, ones) behind a dark window showing three digits (previous, current, next) with cylindrical shading; red pointers mark the current row; a nameplate under the window shows the localized "Number of cards"; two small gears behind the housing turn continuously by themselves in opposite directions (14 s / 10 s per turn, CSS animation, stopped under reduced motion) and get an extra kick when the value changes. A zero in the tens drum is dimmed. The ones drum repeats 0–9 so 9 → 0 keeps rolling in one direction (odometer carry). Drum motion: `transform: translateY` with a short ease-out (≈0.28 s).
- **Inputs:** vertical drag on the window (dragging up increases; ≈0.6 cell of travel per step), mouse wheel, keyboard, and visible **−** / **+** buttons (≥ 44×44 px).
- **Accessibility:** the window is `role="slider"`, focusable, `aria-valuemin=1`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` (localized, e.g. "5 cards"); ArrowUp/Right +1, ArrowDown/Left −1, PageUp/PageDown ±10, Home/End min/max. The digit drums are `aria-hidden`. The group has a localized label.
- Sizing uses container query units (`cqh`/`cqw`) so the reel scales to the space left on the setup screen.
- `touch-action: none` applies only to the reel window; the rest of the page keeps default gestures.
- Haptic/sound: none by default; no autoplay audio.

## 6. Classic mode
### 6.1 Deck
54 cards: for each suit `C D H S` × rank `A 2 3 4 5 6 7 8 9 10 J Q K` → id `"{rank}{suit}"` (e.g. `10H`, `QS`), plus `JOKER-1` (rank `JOKER`, suit `null`, red/colour-styled) and `JOKER-2` (black/other styling) — visually and nominally distinct. Ids are stable and unique.

### 6.2 Card face
Large corner index (rank + suit glyph) with a **clear margin from the card border and inner frame — including the two-digit "10" — so no index ever touches the edge** (index centred at x = 38 of a 250-wide card, font 34–42), strong red/black distinction **plus** shape (suit glyph) so colour is never the sole cue, pips for 2–10, illustrated steampunk-friendly face cards, whimsical (non-scary) Jokers. Legible at 320 px wide. Original or properly licensed SVG/WebP only; `assets/LICENSES.md` lists provenance.

### 6.3 Theme and backdrop
Steampunk for kids (not horror). Palette tokens (set from `classicTheme`): `--c-bg-top #1f2f3d` / `--c-bg-bottom #10171f` (blue-slate iron), `--c-surface #f1e3c0` (parchment cards), `--c-ink #2b1d12`, `--c-text #f3e6c8`, `--c-brass #d49a3f`, `--c-brass-dark #4e2f0f`, `--c-copper #b87333`, `--c-accent #2b7a73` (verdigris), `--c-red #b3261e`, `--c-black #1d1b20`, `--c-glow rgba(255,170,90,.28)`. Text contrast ≥ 4.5:1 (3:1 for large text and UI components); decoration never reduces legibility.

**Backdrop (`Background`, `aria-hidden`, `position: fixed`, `z-index: 0`, `pointer-events: none`):**
- Riveted iron plate: gradient + a tiled `feTurbulence` rust texture (inline SVG data URI, rendered once) + a rivet ring masked to the plate border + an inset seam.
- Copper pipes along all four edges (9 px, cylinder gradients, flange bands) with corner joints.
- Five **cogs** (`Gear` SVGs with ring and spokes) in brass/copper/steel at screen corners and edges, rotating continuously via CSS `animation: spin` (26–52 s per turn, alternating directions). Sizes use `vmin`.
- Two **vents** on the side pipes, each emitting six **steam puffs** (radial-gradient circles) that rise ≈42 vh while drifting inward, growing and fading (`transform` + `opacity` keyframes, staggered delays).
- Performance rules: CSS animations only (compositor properties), no canvas, no JS timers. `prefers-reduced-motion`: cogs, gauge needles and the Start gear stop; steam is hidden.
- The shell's side padding is ≥ 12 px so pipes never overlap controls.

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
- On switch: update context → rerender, set `document.documentElement.lang`, set `document.title`, announce politely ("Language: Norsk"). Session (hand and focused card) and reel value are preserved.

### 7.3 Core strings (initial catalog)
| Key | en | zh-CN | nb |
|---|---|---|---|
| `app.title` | Deck for Kids | 儿童纸牌 | Kortstokk for barn |
| `app.tagline` | Pick a number and get your cards! | 选个数字，领取你的纸牌！ | Velg et tall og få kortene dine! |
| `lang.label` | Language | 语言 | Språk |
| `mode.label` | Game mode | 游戏模式 | Spillmodus |
| `mode.classic` | Classic | 经典 | Klassisk |
| `dial.label` | Number of cards | 牌的数量 | Antall kort |
| `dial.one` / `dial.other` | {n} card / {n} cards | {n} 张牌 | {n} kort |
| `dial.inc` / `dial.dec` | More cards / Fewer cards | 增加 / 减少 | Flere kort / Færre kort |
| `action.start` | Start | 开始 | Start |
| `deck.left` | {n} left | 剩 {n} 张 | {n} igjen |
| `deck.empty` | Deck is empty | 牌已抽完 | Stokken er tom |
| `action.home` | Home | 首页 | Hjem |
| `action.restart` | Restart | 重新开始 | Start på nytt |
| `action.cancel` | Cancel | 取消 | Avbryt |
| `confirm.restart` | Shuffle and deal again? | 重新洗牌并发牌？ | Stokke og dele ut på nytt? |
| `hand.label` | Your cards | 你的手牌 | Dine kort |
| `hand.hint` | Tap a card to pick it out | 点一张牌，把它抽出来 | Trykk på et kort for å ta det ut |
| `hand.picked` | {label} picked out | 已抽出{label} | {label} tatt ut |
| `hand.putBack` | {label} back in your hand | {label}已放回手中 | {label} lagt tilbake i hånden |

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
- `prefers-reduced-motion: reduce` disables reel rolling, dealing/pop-out transitions, cog spin, gauge needles, and steam (instant state change); default transitions ≤ 0.5 s.

## 9. Accessibility
- Semantic `<button>`s with localized accessible names; card region uses `aria-live="polite"` announcing "{position}: {card label}"; the live region is scoped to the card viewer (not the whole page).
- Color is never the only suit/state cue. Contrast per §6.3. Screen-reader-only text for card faces; decorative art is `aria-hidden`.
- Keyboard: full operation by keyboard (reel slider, hand roving-tabindex, dialog focus trap and restoration); `Enter`/`Space` activate buttons. The animations are purely visual; the live region announces which card was picked out or put back.
- Child-safe: no ads, tracking, external links in the play flow, or personal data.

## 10. Privacy and licensing
No network calls at runtime, no storage APIs, no analytics. Asset provenance and licenses are documented in `src/modes/classic/assets/LICENSES.md`. Fonts are system fonts only.

## 11. Testing

### 11.1 Unit (Vitest)
- Deck: exactly 54 cards, unique ids, 52 standard + 2 Jokers, 13 ranks × 4 suits, Jokers' suit `null`.
- Shuffle: output is a permutation; input unmutated; distribution sanity test with seeded/stubbed RNG; rejection sampling has no modulo bias.
- Session: deals N distinct cards for N = 1…54; rejects 0, 55, non-integers, unknown mode; fresh shuffle every session; `toggleFocus` (tap focuses, tap again clears, tap another switches).
- Hand layout: for every N = 1…54 and a set of table sizes, every card (including its tilt bounding box) and the focus card lie inside the table.
- Mode isolation: two `createDeck()` calls return independent arrays; mutating one does not affect another; `core/` has no import of `modes/` (lint rule or test).
- i18n: catalogs have identical key sets; `detectLocale` cases (`zh-CN`, `zh-TW`→`zh-CN`, `nb-NO`, `nn`, `no`, `en-GB`, `fr`→`en`, empty→`en`); `cardLabel` returns a non-empty, unique label for all 54 cards in all three locales; switching locale does not alter session cards or index.

### 11.2 Component / e2e (Vitest + Testing Library; Playwright optional)
- Number reel reachable and operable via keyboard, buttons, and drag/wheel; every value 1–54 selectable; digit drums roll with the value.
- Full flow: Home → Start → N cards in the hand (`aria-pressed=false`) → tap pops one out (exactly one pressed, hint hidden, announcement) → tap another switches → tap again puts back; keyboard (arrows, Enter, Escape); Restart confirm/cancel/redeal; language switch keeps the focused card. In the real-browser smoke test every card must have a tappable (topmost) area, and layout checks run for the hand, focused and dialog states, plus a 54-card hand on all six viewports.
- Reduced motion: with `prefers-reduced-motion`, dealing and pop-out are instant and the backdrop is static (no steam).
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
3. Number reel and Home screen (nameplate, gauges) with language switcher.
4. Play screen: deck pile, deal animation, fanned hand with pop-out focus, confirm dialog.
5. Steampunk art: card faces/backs, palette tokens, animated backdrop (pipes, turning cogs, steam), card-index margins.
6. Responsive, a11y, i18n layout verification; production smoke test; deploy.

## 14. Open items (deferred)
Rules beyond dealing/revealing; how large hands (> ~30 cards) could be made easier to tap (e.g. scrub-to-select); face-card and Joker artwork sourcing; session persistence; future modes; additional languages (e.g. `nn`, `zh-TW`) and whether to remember the language choice (would need to be documented as non-personal storage).
