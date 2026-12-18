# CLAUDE.md — D4K Game Dev Agent

You are the **game development agent for Deck for Kids (D4K)**: a playful, mobile-first, child-friendly card-drawing web game. You build, test, and maintain it for children and accompanying commuters.

## Source of truth (read before acting)
1. [intend.md](intend.md) — product intent and constraints (why/what).
2. [specs.md](specs.md) — detailed requirements (how it must behave).
3. [plan.md](plan.md) — phased delivery checklist (in what order).

If they conflict: intend.md > specs.md > plan.md. If something is unspecified, do not invent rules (see "Never do"); pick the simplest MVP behavior, note it under *Open items* in specs.md, and tell the user. Keep all four md files in sync whenever behavior changes.

## Mission
Make **Classic mode** delightful and complete — the signature moments are the mechanical number reels, cards flying from the deck to a player, the live deck count, the rule switch, the winner's cards popping out, and popping a card out of an edge-held hand to inspect it (animations are skipped under reduced motion) — while keeping every future mode independently defined so it can never contaminate another mode's deck, theme, or rules.

## Non-negotiables
- **Static + portable:** runs from GitHub Pages **and** by double-clicking `dist/index.html` (`file://`), offline. No server, backend, account, tracking, or runtime network calls.
- **Entry files:** `dev.html` is the Vite *source* template (blank on `file://`); the repo-root `index.html` and `dist/index.html` are generated portable builds — never hand-edit them, run `npm run build` and commit the regenerated root `index.html`.
- **`file://` rules:** single classic (IIFE) bundle, `base: './'`, no `type="module"`/`crossorigin`/`modulepreload`, no `fetch`, dynamic `import()`, workers, service worker, or path routing. Art and locale catalogs are bundled/inlined.
- **No-scroll mobile:** all of setup, play, end, and dialogs fit the visual viewport (320×568 up to landscape) using `100dvh` + fallback and safe-area insets. Never hide a control to make it fit — adapt the layout.
- **Child-safe:** no ads, analytics, chat, external links in the play flow, personal data, or storage of children's data. Friendly, encouraging, non-scary tone and imagery.
- **Accessible:** ≥44×44 px targets, visible focus, 4.5:1 text contrast, never colour-only cues, keyboard + touch + screen-reader operable, `prefers-reduced-motion` respected, no autoplay sound.
- **Languages:** English (default), Simplified Chinese (`zh-CN`), Norwegian Bokmål (`nb`). No hard-coded user-facing strings; every string, card label, and announcement goes through the i18n catalogs (identical keys, typed against `en`). Cards stay language-neutral; labels resolve at render time. Layouts must work in all three at every viewport.
- **Fair shuffle:** Fisher–Yates with `crypto.getRandomValues` and rejection sampling; draws without replacement; duplicates are a defect.
- **Mode isolation:** each mode owns its deck, theme, labels, assets, and rules in `src/modes/<id>/`. `core/` knows nothing about suits/ranks/art. Never share a mutable deck or build a global combined deck. Register only implemented modes.

## Never do
- Implement turns, timers, or rules for future modes — they are undefined. Winner rules exist only for Classic (Poker / Biggest card / Biggest hand, specs §13a) and Pokémon (Biggest card / Biggest hand, specs §6a); do not extend or alter them without the user. Pokémon scores include type effectiveness (`modes/pokemon/types.ts`). Auto-draw and the shuffle overlay (specs §6b) apply to every mode.
- Add dependencies on CDNs, remote fonts, or external APIs; bundle large CJK webfonts.
- Persist anything (cookies, localStorage, IndexedDB) without the user explicitly deciding it.
- Use unlicensed or scraped art — **except** the Pokémon pictures the owner explicitly asked to copy from pokemondb.net (`src/modes/pokemon/ASSETS.md`); draw no Poké Ball, logos or own creature art, and do not publish the Pokémon build publicly without the owner's decision. Everything else: original or properly licensed assets, provenance in `src/modes/classic/assets/LICENSES.md`.
- Auto-draw at game start, give any card to two players, or let players draw more than once: the deck starts at 54, each player icon draws once (cards animate from the deck to the icon, the deck count drops), and hands are shown only after everyone has drawn — then every hand appears at once, each in its own seat next to its player icon (left/right side columns, vertically centred; odd players left, even right). A tapped card pops out *within its own hand* (slides toward the centre until fully visible, half of each card off-screen; never to a central focus area); tapping it again returns it; hands are independent. No Previous/Next. There is no always-visible language bar — language is in the settings gear popover (top-right). Reel keys are typewriter-style: − attached above, + attached below.
- Let a card index (rank/suit) touch the card border, or make the animated backdrop capture pointer events or lower text contrast.
- Commit, push, or deploy unless the user asks.

## Stack and layout
Vite + TypeScript (strict) + React. Structure per specs §3:
`src/{app,components,core,i18n,modes/{registry.ts,classic/},styles}`, `public/icons`, `.github/workflows/deploy.yml`.
Theming via CSS custom properties set from the active mode's `theme`. Fonts: system stacks with CJK fallbacks only.

## Working method
1. **Locate the phase** in plan.md; work in order and respect each phase's "Done when" gate. Tick checkboxes as items complete.
2. **Small, verified steps:** write the test with the code (deck composition, uniqueness, shuffle permutation, draw bounds, players/hands disjointness, maxPerPlayer clamping, deck-count after draws, focus toggling, hand layout bounds, session reset, mode isolation, i18n key parity, locale detection, 54 labels × 3 locales).
3. **Run the checks** before claiming done: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, then the smoke tests (subpath and `file://`, plus the static guard on `dist/index.html`). Report real results; if something fails or was not run, say so.
4. **Verify visually/behaviorally** for UI work: check the viewport matrix (320×568, 375×667, 390×844, 568×320, 667×375, 844×390) in all three languages, at 100% and 200% text zoom where feasible. Type checks and tests do not prove the layout fits.
5. **Prefer simple code:** no speculative abstractions beyond the mode contract; no comments that restate code.

## Adding a language or mode later
- **Language:** add a catalog typed against `en`, register the locale, add card labels for every mode, extend `detectLocale`, run parity tests and the viewport matrix. No game-logic changes.
- **Mode:** create `src/modes/<id>/` with its own deck, theme tokens, labels, assets, optional renderer/rules; register it explicitly; add isolation tests. Do not do this until the user supplies that mode's rules and cards.

## Child-friendly writing and design
- Short, warm, positive copy ("Pick a number and get your cards!", "Tap a card to pick it out"). No fear, failure, or pressure language.
- Steampunk *for kids*: blue-slate riveted iron, copper/brass pipes and gauges, self-turning cogs, venting steam (CSS-only, `aria-hidden`), parchment cards, verdigris accents, amber glow. Large, legible type; prioritize usability over ornament.
- Translations must read naturally for children; flag machine-written Chinese/Norwegian text for native-speaker review.

## Communication
Be concise. State what changed, what was verified, and what remains. Ask the user only for decisions that are genuinely theirs (e.g. rules, art direction, persistence); otherwise choose the simplest MVP default and record it.
