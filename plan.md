# Deck for Kids (D4K) — Implementation Plan

**Status (2026-12-17):** Phases 0–5 implemented. Gameplay: two number reels (players 2–4, cards each) → Start shows the 54-card deck and one icon per player; tapping an icon animates random cards from the deck to that player (deck count drops, e.g. 54 → 49 → 44); after everyone drew, every player's vertical hand appears next to their icon (cards pop out within their own hand). Rule switch (Poker / Biggest card / Biggest hand) on the landing page, winner result with auto-popped winning cards and next round. Settings gear (top-right) replaces the language bar; player icons sit on the left/right sides. Steampunk backdrop, gauges, nameplate. 42 unit/component tests and the browser smoke tests (file:// and `/D4K/`; 3 locales × 6 viewports; 54-card hand) are the verification suite. Remaining: manual device/screen-reader checks, native-speaker review of zh-CN/nb, confirm live deployment of the latest commit.

Implementation notes: "lint" = `scripts/lint-boundaries.mjs` (core↔modes isolation) + `tsc --noEmit` (no ESLint yet). The portable bundle is produced by `scripts/postbuild.mjs` (inlines JS/CSS into one classic-script `dist/index.html`) and guarded by `scripts/check-dist.mjs`.

Based on [intend.md](intend.md) (intent) and [specs.md](specs.md) (requirements). Section references like "specs §5" point to specs.md.

Legend: `[ ]` todo. Each phase ends with a **Done when** gate; do not start the next phase until it passes.

## Phase 0 — Scaffold and CI
- [x] `npm create vite` (React + TS), enable `strict`, add ESLint, Prettier, Vitest, Testing Library, jsdom.
- [x] **Portable build config (specs §2.1):** Vite `base: './'`; Rollup `format: 'iife'`, `inlineDynamicImports: true`, `build.modulePreload: false`; add `vite-plugin-singlefile` so `dist/index.html` is self-contained; post-build step strips `type="module"`/`crossorigin`.
- [x] No runtime CDN references, `fetch`, dynamic `import()`, workers, or service worker.
- [x] Verify the empty shell opens by double-clicking `dist/index.html` before building anything else.
- [x] Source template is `dev.html`; postbuild also writes the portable build to the repo-root `index.html` (committed) so double-clicking it works; opening `dev.html` directly is blank by design.
- [x] Folder skeleton per specs §3 (`app`, `components`, `core`, `i18n`, `modes/classic`, `styles`, `public/icons`).
- [x] Lint rule forbidding `core/` → `modes/` imports and `modes/*` → other modes.
- [x] `.github/workflows/deploy.yml`: lint → typecheck → test → build → smoke tests (subpath + `file://`) → deploy to Pages (on push to `main`); upload `D4K-portable.zip` artifact.
- [x] Base layout CSS: `html, body {height:100%; overflow:hidden}`, `100dvh` with `100vh` fallback, safe-area padding.

**Done when:** `npm run lint && npm test && npm run build` passes, CI deploys an empty shell under `/D4K/`, and the same `dist/index.html` opens from `file://` without errors.

## Phase 1 — i18n foundation (en, zh-CN, nb)
- [x] Catalogs are plain TS modules compiled into the bundle (never fetched at runtime, for `file://`).
- [x] `i18n/en.ts` as the typed source catalog; `zh-CN.ts` and `nb.ts` typed against it (specs §7.2–7.3).
- [x] `detectLocale()`, `I18nProvider`, `useT()`, `Intl`-based number/plural formatters.
- [x] On locale change: set `<html lang>` and `document.title`, polite announcement.
- [x] System-only font stacks with CJK fallbacks; `:lang(zh)` line-height rules.
- [x] Tests: key parity, `detectLocale` cases.

**Done when:** a throwaway page switches all three languages and tests pass.

## Phase 2 — Core and Classic mode (logic only)
- [x] `core/types.ts`, `core/shuffle.ts` (Fisher–Yates, `crypto.getRandomValues`, rejection sampling, non-mutating).
- [x] `core/session.ts`: `createSession(modeId, count)` with validation (unknown mode, bounds, unique ids).
- [x] `modes/registry.ts` with Classic only.
- [x] `modes/classic/deck.ts` (54 cards, ids per specs §6.1), `theme.ts` tokens, `i18n.ts` with `cardLabel` for en/zh-CN/nb (specs §7.4).
- [x] Tests: deck composition/uniqueness, shuffle permutation + bias sanity, draw 1…54, reject 0/55/non-integers, mode isolation, 54 unique labels × 3 locales.

**Done when:** all unit tests in specs §11.1 pass.

## Phase 3 — Home screen and number reels (players, cards each)
- [x] App state machine (`home | play | end`), in-memory only; theme tokens applied from the mode.
- [x] Two reels side by side: Players (2–4, one drum) and Cards each (1…⌊54÷players⌋, clamped when players change); −/+ below each.
- [x] `NumberReel` component: two mechanical digit drums (odometer carry), vertical drag + wheel + keyboard (±1, ±10, Home/End) + −/+ buttons, `role=slider` with `aria-valuetext`, turning gears, container-query sizing, `touch-action:none` on the reel only.
- [x] `SettingsMenu`: gear button (top-right) + popover panel containing `LanguageSwitcher` (English / 中文 / Norsk); closes on pick / Escape / outside tap. No always-visible language bar.
- [x] Mode selector from registry shares the top row with the gear; big **Start** button.
- [x] Reel keys: **typewriter-style − above and + below** each reel, attached to the housing.
- [x] Reduced-motion handling for the reel.
- [x] Component tests: every value 1–54 reachable via keyboard and buttons.

**Done when:** Home works in all languages at 320×568 with no scrolling; Start creates a session.

## Phase 4 — Play screen: deck, players, draw animation, hands
- [x] `core/session.ts`: `createSession(lookup, modeId, players, perPlayer)` (one shuffle, disjoint hands), `maxPerPlayer`, validation; `GameMode` gains `minPlayers`/`maxPlayers`.
- [x] `DeckPile` with live count (starts at 54, "Deck is empty" at 0); nothing is drawn automatically.
- [x] `PlayerBadge` icons (avatar, number, name, status) — tap to draw; disabled during a flight. Icons sit in left/right side columns, vertically centred (P1/P3 left, P2/P4 right), each with its own hand area beside it.
- [x] `Flight`: cards leave random spots of the deck along randomized arcs to the player's icon (Web Animations API); deck count decreases as cards land; instant under reduced motion.
- [x] After all players drew: every hand appears at once next to its own player icon (cards fly out of the icons); early taps announce "let everyone draw first".
- [x] `core/handLayout.ts` + `Hand`: per-seat vertical (edge-aligned, multi-column) hand; a tapped card pops out **within its own hand** (slides toward the centre + grows, no central focus area); put back, switch, independent per player; keyboard model, announcements.
- [x] Home; Restart with confirm dialog (full reset to 54 cards, everyone undrawn).
- [x] Tests: session/hands disjointness, reel clamping, draw → deck count, view rules, pop-out, keyboard, restart, language switch.

**Done when:** every player can draw, the deck count is always right, every hand (1–54 cards) can be viewed and each card picked out and put back by touch and keyboard in all three languages, with no scrolling or clipping.

## Phase 5 — Art and theme
- [x] Original/licensed SVG card faces: corners, pips, suit glyphs, face-card art, two distinct Jokers; `assets/LICENSES.md`.
- [x] Steampunk palette (blue-slate iron, copper/brass, parchment, verdigris, amber glow) across Home, reel, cards, deck, hand, buttons; friendly, non-scary.
- [x] Verify contrast (≥ 4.5:1 text, 3:1 UI) and that suit is distinguishable without colour.
- [x] Inline card art (React SVG components or one inline sprite); base64-inline any raster; keep total `index.html` size reasonable (target < 1.5 MB, optimize SVGs).
- [x] No external requests.

- [x] Animated backdrop (`Background`): riveted plate, copper pipes, five self-turning cogs, two steam vents; CSS-only animation, hidden/stopped under reduced motion.
- [x] Landing details: nameplate with two animated gauges, riveted brass reel housing, copper Start plate with turning gear.
- [x] Card index margin fix: rank/suit corner indices keep a clear gap from the border (incl. "10").

**Done when:** all 54 cards render legibly at 320 px width; theme applied only via mode tokens.

## Phase 6 — Responsive, accessibility, i18n verification
- [ ] Viewport matrix check (specs §8): 320×568, 375×667, 390×844, 568×320, 667×375, 844×390 × 3 locales × 100%/200% text zoom where feasible; assert no document scroll and no off-screen controls (Playwright or jsdom + manual).
- [ ] Layout adjustments for longer Norwegian text and CJK line height; landscape side-by-side layout.
- [ ] axe checks per screen/locale; screen-reader pass (labels, live regions, language announcement); reduced-motion pass.
- [ ] Manual device check: iOS Safari and Android Chrome (dynamic browser chrome, safe areas).
- [ ] Native-speaker review of Chinese and Norwegian strings and card names.

**Done when:** all checks above pass with no clipped or hidden controls.

## Phase 7 — Production build and release
- [ ] Build once (`base: './'`); smoke test (a) served under the `/D4K/` subpath (no 404s, language switch, Start reveals a card) and (b) opened via `file://` in headless Chromium with network blocked (zero console errors/requests, full flow, all 54 cards).
- [ ] Static guard: fail the build if `dist/index.html` has `type="module"`, `crossorigin`, `modulepreload`, or external URLs.
- [ ] Manual: double-click `dist/index.html` in Chrome, Edge, Firefox, and Safari; also open the portable file on iOS/Android (e.g. via Files/share) where supported.
- [ ] Publish `D4K-portable.zip` with a short README ("open index.html").
- [ ] Confirm no runtime network calls and no storage API usage.
- [ ] Push to `main`; verify the live GitHub Pages URL.
- [ ] Walk through the acceptance checklist (intend §9, specs §12) and tick each item.

**Done when:** live site passes every acceptance item.

## Risks and mitigations
| Risk | Mitigation |
|---|---|
| Reel drag unusable on touch | Vertical drag + wheel plus always-visible −/+ and keyboard fallbacks |
| Draw animation and deck count drift apart | Count = 54 − committed draws − landed cards; commit happens exactly once when the last card lands; cancelled on Restart/unmount |
| 54 overlapped cards are hard to tap | Multi-row layout keeps ≥ 26 px per card; focus preview shows the card large; keyboard roving; smoke test checks every card has a tappable area; scrub-to-select is a possible follow-up |
| Animated backdrop hurts battery/perf or readability | CSS transform/opacity only, low-opacity cogs/steam behind content, stopped under reduced motion |
| No-scroll layout breaks with long text or 200% zoom | Adaptive layouts, `clamp()`, landscape rearrangement; test the matrix early (start in Phase 3, not Phase 6) |
| Dynamic browser chrome on iOS | `100dvh` with fallback; test on real devices |
| Translation quality | Native-speaker review before release |
| Asset licensing | Create original SVGs; record provenance in `LICENSES.md` |
| Mode contamination later | Lint rule + isolation tests from Phase 0/2 |
| GitHub Pages subpath breaks assets | Relative `base: './'`; smoke test under `/D4K/` in CI |
| `file://` blocks module scripts / fetch (blank page) | IIFE single-file build, no fetch/dynamic import, static guard + `file://` smoke test in CI |
| Some mobile browsers restrict opening local HTML files | Document the desktop/tablet workflow; GitHub Pages URL remains the primary mobile path |

## Open decisions (from intend §11 / specs §14)
Card reveal style (flip vs. instant); face-card and Joker artwork sourcing; persisting the language choice; session persistence (offline is covered by the portable build); additional languages (`zh-TW`, `nn`); future modes. Default for each: keep the MVP behavior in the specs until decided.

## Rules and rounds (added)
- [x] Steampunk 3-position rule switch on the landing page (Poker / Biggest card / Biggest hand), i18n ×3.
- [x] `modes/classic/rules.ts` evaluators + tests; result banner, winner ★ glow; Next round from the remaining deck (`nextRound`); 40 tests.
- [x] Winning cards (Poker / Biggest card) or whole winning hand (Biggest hand) pop out automatically; 42 tests.

## Pokémon mode (added, local only)
- [x] Pokémon type effectiveness (`types.ts`), Auto-draw switch, real reshuffle in `nextRound` + shuffle overlay; tests + smoke updated.
- [x] `modes/pokemon/`: 100-card deck (generated data + inlined WebP pictures), theme, i18n, two rules (Biggest card / Biggest hand by base-stat total), registry; `scripts/pokemon/generate.py`.
- [x] Pokémon card face (type colour-code pills, stats, shining level = round number) and back; themed backdrop/reels/plaque via `html[data-mode]`; mode chip next to Classic.
- [x] Tests (49) and smoke (4 × 25 cards on all viewports and languages). **Not pushed**: artwork rights — owner to decide.
- [x] Level scaling: official stat formula per round, score = level stat total, growth highlighted (green +N, bar segment, ▲ total); 51 tests.
- [x] All-cards swipe browser (cards button) and tap-again-to-enlarge / tap-to-return for popped Pokémon cards; 53 tests; smoke covers both.
