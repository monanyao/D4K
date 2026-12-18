# Deck for Kids: Product and Implementation Intent

## 1. Vision
Build **Deck for Kids (D4K)**, a playful, mobile-first card experience for children and accompanying commuters. It must be a **static web application hosted on GitHub Pages**, with no account, backend, or installation required. A complete play session must work on a single mobile screen without vertical or horizontal scrolling.

## 2. Scope and assumptions
**MVP:** Classic mode only. The architecture and landing screen must accommodate additional modes later, but do not implement or invent their rules or cards now.

**Portable:** The production build must also run by **double-clicking `index.html` from the file system (`file://`)** — no local web server, no install, works offline. It can be copied to a USB stick, e-mailed as a zip, or opened on a tablet. GitHub Pages hosting and file-based use must both work from the same build.

**Languages:** The UI ships in **English (en)**, **Simplified Chinese (zh-CN)**, and **Norwegian Bokmål (nb)**. English is the default and fallback. Adding a language later must not require touching game logic.

**Gameplay assumption:** Since the rules for using the drawn cards are not yet defined, MVP play means choosing the **number of players (2–4)** and the **number of cards each player draws**, shuffling a standard 54-card deck, and letting each player draw that many unique cards from the shared deck. Players then look at each other's hands. **Pokémon mode:** a second mode, a **Pokémon** button next to Classic. The whole app takes a Pokémon look (yellow/blue/red). It has only two rules (Biggest card, Biggest hand) using the Pokémon's base-stat total as its score, a deck of the 100 most popular Pokémon (pictures from pokemondb.net, stats from pokemondb.net/pokedex/all), type labels in the type colour codes, and cards styled after the 2T1L4K Pokémon card. Each card shows a shining **level = the round number**; its stats are recalculated for that level with the official Pokémon stat formula (score = stat total) and the growth since the previous level is highlighted on the card. Pokémon types matter: scores are multiplied by type effectiveness against the opponents' cards. A cards button opens a swipeable browser of all 100 cards (as in 2T1L4K). A popped Pokémon card enlarges to fit the screen when touched again; touching the enlarged card puts it back in the hand.

**Auto-draw and shuffling (all modes):** a landing-page **Auto-draw** switch lets the cards be dealt to the players automatically instead of by tapping icons. At the start of every game and every new round the deck is shuffled (really reshuffled, with a shuffle animation) before the cards are dealt.

**Rules selector (Classic):** the landing page has a steampunk three-position switch choosing how the winner is decided — **Poker** (best poker hand; jokers are not used), **Biggest card** (coloured Joker > plain Joker > A > K > Q > J > 10 … 2; equal top cards are a *match*), **Biggest hand** (sum of card values: J 11, Q 12, K 13, A 14, plain Joker 15, coloured Joker 16, number cards face value). Ties in any rule are a *match*. Once all players have drawn, the winner is announced; **players can then start a next round and draw again from the remaining deck**. Still no turns or timers.

## 3. Experience and flow
1. **Landing:** Show Deck for Kids branding on a riveted nameplate with gauges, a mode selector with **Classic** available and future modes visibly disabled or hidden, a **settings (gear) button in the top-right corner** that opens the settings panel (language: English / 中文 / Norsk, each labelled in its own language) — **there is no always-visible language bar** — and **two steampunk mechanical number reels** side by side (brass odometer-style drums whose digits roll like a cash register, with turning gears). Each reel has a **− key directly above** and a **+ key directly below** the number, **attached to the reel housing and styled like typewriter keys** (round brass-collared keycaps on short stems): **Players (1–4, default 2)** and **Cards each (1 … ⌊54 ÷ players⌋, default 5)**. Raising the player count lowers the maximum cards each (and clamps the current value) so all players together never need more than 54 cards. Show a prominent **Start** button.
2. **Start:** Create a fresh shuffled Classic deck of 54 cards, pre-assign each player a distinct hand of the chosen size, and enter the game view in place (no full-page navigation). **Nothing is drawn automatically.** The game view shows the **deck pile with its live count (starts at 54)** and one **player icon** per player (steampunk avatar with a number), and a hint to tap a player to draw. **Player icons sit at the left and right edges of the screen, vertically centred** (Player 1 and 3 on the left, Player 2 and 4 on the right, so each side holds at most two) and **each player's hand is shown next to their own icon** once the cards are drawn.
3. **Play:** 
   - **Draw:** Tapping a player icon makes that player draw. An **animation shows cards leaving random spots of the deck pile and flying to that player's icon** (face down, staggered); the **deck count drops as the cards land** (e.g. 54 → 49 after a 5-card draw, so after two players drew 5 each the deck shows 44). The icon then shows the player's card count with a check mark. A player can draw only once per game; icons of players who already drew do nothing until everyone has drawn.
   - **Hands:** As soon as **all players have drawn**, **every player's cards appear at once in hand format, each hand next to its own player icon** (cards fly out of the icons and line up **vertically along the player's screen edge, turned 90° toward the centre with half of each card past the screen edge**; the hand itself is not drawn). Cards overlap top-to-bottom so every card shows at least its corner index; large hands wrap into several overlapped columns inside the player's seat so every card stays reachable. Players cannot see each other's hands before everyone has drawn.
   - **Winner:** once all have drawn, the chosen rule (landing-page switch) names the winner (or a match); winning cards (Poker / Biggest card) or the whole winning hand (Biggest hand) **pop out automatically**; a **Next round** button draws again from the remaining deck.
   - **Pop out:** **Touching a card pops it out of the hand** — it simply slides toward the table centre until fully visible *within its own hand*, in front of the other cards, with its name shown above the hand; it is **not** moved to the middle of the screen. **Touching it again puts it back**; **touching another card in the same hand switches** which card is popped. Each player's hand works independently (one popped card per hand). There are no Previous/Next controls.
   - **Home** returns to setup; **Restart** (after confirmation) reshuffles, returns every card to the deck (count back to 54) and lets everyone draw again.
4. **No end state:** The game stays on screen until the player chooses Home or Restart; there is no forced completion screen. Never show a card that was not drawn, never give two players (or one player twice) the same card, and never need more than 54 cards in total.
5. **State:** Keep mode, players, cards-each, the pre-dealt hands, who has drawn, which player is being viewed, and which card (if any) is focused in client-side memory. Reloading may reset the session in MVP; do not persist children's data.

## 4. Mobile interaction contract
- Fit all essential controls and the current card inside the **visual viewport**, including small phone sizes such as **320 × 568 CSS px** and landscape layouts. Account for safe-area insets and dynamic browser chrome using `100dvh` with a fallback.
- Set `html, body` to full height; prevent document scrolling. Scale or rearrange the card and controls when available height shrinks. Avoid clipped buttons and content.
- The number reel must support **touch (vertical drag), mouse (drag and wheel), and keyboard**, with accessible − / + buttons as a fallback. Do not require precise dragging to select a value. Provide immediate visual (rolling digits, turning gears) and spoken value feedback.
- The settings gear is reachable on the landing and game screens (top-right, ≥ 44 px); its panel (language) fits without scrolling, closes on selection, Escape or an outside tap, and changes all visible text, accessible labels, live-region announcements, and `<html lang>` immediately without resetting the current session.
- Use touch targets around **44 × 44 CSS px** or larger, clear focus indicators, readable text, and sufficient contrast. Avoid hover-only behavior.
- Player icons are real buttons (≥ 44 px) with a printed number, not colour alone.
- Disable gestures that interfere with interaction only on the reel itself; do not indiscriminately block browser accessibility gestures.
- **Animations** (deal from deck, pop-out/put-back, reel roll) use transforms only (no layout shift), work from `file://`, are short (≲ 0.6 s per move, deal total ≲ 1.5 s) and are **skipped entirely (instant state changes) under `prefers-reduced-motion`**. They never block input or delay announcements.
- No interaction may require scrolling, including setup, the hand (up to 54 cards), the focused card, and any confirmation dialog. Cards in a large hand may be narrower than 44 px, but each card must keep a tappable visible area, and keyboard operation covers every card.

## 5. Classic mode: cards and visual identity
- **Deck:** 52 unique standard playing cards (13 ranks: A, 2–10, J, Q, K, in each of clubs, diamonds, hearts, spades) plus **2 distinct Jokers** = **54** total.
- Every card has a stable unique ID, rank, suit (null for Jokers), and a localized accessible name derived from the active locale. Draws are without replacement; duplicates in a hand are a defect.
- Card faces should be recognizable at phone scale: large corner rank/suit, strong red/black suit distinction, readable pips or classic face-card artwork, and clearly distinguishable Jokers.
- **Theme:** whimsical **Victorian Gothic steampunk for kids**, not horror. Palette: dark riveted **blue-slate iron** plates, **copper and brass** pipes and fittings, warm parchment cards, **verdigris** teal accents, and a gentle amber glow (the plum/purple scheme is retired). Use brass gears, clockwork, gauges, ornate frames, and friendly illustrated motifs. Avoid frightening imagery, visual clutter, and tiny decorative typography.
- **Animated backdrop (decorative, `aria-hidden`, behind all content, no pointer events):** a riveted iron plate framed by copper pipes with flanges and corner joints; several **cogs that turn by themselves** at different speeds and directions; and **steam puffs** that rise from pipe vents at the sides. It must be cheap (CSS transform/opacity animations only, no JS loop, no canvas) and never reduce text contrast. Under `prefers-reduced-motion` the cogs stop and the steam is hidden.
- **Landing details:** the title sits on a riveted copper-edged nameplate flanked by two pressure gauges with gently swinging needles; the number reel is a brass housing with rivets and two gears that turn continuously on their own (and a little more when the value changes) and a nameplate label; **Start** is a copper pressure plate with a slowly turning gear icon.
- **Card legibility:** corner rank/suit indices keep a clear margin from the card border and inner frame (never touching the edge), including the two-digit rank "10".
- The theme applies consistently to landing, number reel, cards, controls, and hands. Prioritize usability over ornamentation.
- **Portable assets:** everything the app needs is bundled into the build output and referenced by relative paths (or inlined). Card art SHOULD be inlined SVG/data URIs or a single sprite so nothing depends on `fetch`, XHR, or module loading, which browsers block on `file://`.
- Prefer locally bundled assets (SVG/WebP) and system or bundled fonts. Do not depend on external CDNs or network calls at runtime.
- Ensure card imagery is original, generated with appropriate rights, or from properly licensed assets. Keep licensing/attribution alongside assets.

## 5a. Internationalization (i18n)
- **Locales:** `en`, `zh-CN`, `nb`. Initial language comes from `navigator.languages` (`zh*` → `zh-CN`, `nb`/`nn`/`no` → `nb`, otherwise `en`); the user can override it with the switcher. The choice is kept in memory only in MVP (no storage), consistent with section 3.
- **Translation catalogs:** all UI strings live in per-locale catalogs (`src/i18n/en.ts`, `zh-CN.ts`, `nb.ts`) with identical keys; the TypeScript type of `en` is the source of truth so a missing key is a compile error. No hard-coded user-facing strings in components. Use plural/number-aware formatting (`Intl.PluralRules`, `Intl.NumberFormat`) for counts such as "3 / 10".
- **Cards stay language-neutral:** card `id`, `rank`, and `suit` are stable, locale-independent codes. Card names and mode names are resolved from the active locale at render time (each mode provides its own localized labels inside its mode folder); never store translated text in a session.
- **Card vocabulary:** Norwegian: kløver, ruter, hjerter, spar; ess, knekt, dame, konge, joker (two distinct Jokers). Chinese: 梅花, 方块, 红桃, 黑桃; A, J, Q, K (on-card indices stay A/J/Q/K), 大王 and 小王 for the Jokers.
- **Layout:** Norwegian text is ~30% longer than English; Chinese needs more line height and no letter-spacing. Layouts must adapt (not truncate or scroll) in every locale at 320 × 568. Use bundled or system fonts only (e.g. `system-ui`, `"PingFang SC"`, `"Microsoft YaHei"`, `"Noto Sans SC"` stacks); do not bundle large CJK webfonts or use CDNs.
- **Accessibility:** set `lang` on `<html>` and update it on switch; announce the language change politely; spoken reel and card announcements use the active locale.

## 6. Extensible, isolated mode architecture
Each mode must own its deck definition, theme, labels, and future rules. Never share a mutable deck or card pool across modes.

Suggested structure:

```text
src/
  app/                 # screen routing, shell, shared UI primitives
  components/          # number reel, hand (edge-held cards + pop-out), rule switch, deck pile, buttons
  core/                # generic shuffle, draw, validation, state types
  i18n/                # locale catalogs (en, zh-CN, nb), provider, formatting helpers
  modes/
    registry.ts        # explicit mode registrations
    classic/
      index.ts         # ClassicMode definition
      deck.ts          # exactly 54 Classic cards
      theme.ts         # Classic theme tokens
      i18n.ts          # Classic-only localized names (suits, ranks, jokers, mode name)
      assets/          # Classic-only card art
  styles/
public/
  icons/
.github/workflows/
  deploy.yml
```

Mode contract (illustrative TypeScript):

```ts
type Card = { id: string; rank: string; suit: string | null; asset?: string }; // no translated text
type Locale = 'en' | 'zh-CN' | 'nb';
type GameMode = {
  id: string;
  nameKey: string;             // resolved via the locale catalog, not a literal string
  theme: Record<string, string>;
  createDeck(): Card[];        // new immutable-compatible deck per session
  cardLabel(card: Card, locale: Locale): string; // localized accessible name
  minDraw: number;             // cards one player may draw
  maxDraw: number;
  minPlayers: number;
  maxPlayers: number;
};
```

- Register only implemented modes. The selector derives its options and allowed draw counts from the registry.
- The session factory accepts a **mode ID**, the player count and cards-each, calls only that mode's `createDeck()`, validates unique IDs, player/count limits and `players × cardsEach ≤ deck size`, then performs one **Fisher–Yates shuffle** and slices consecutive, non-overlapping hands for the players.
- Never use a global combined deck. On mode change, discard the previous session and apply the new theme and draw bounds.
- Mode-specific assets, rules, and components remain inside their mode folder. Shared core code knows nothing about Classic suits or artwork.
- Future modes can optionally provide a custom card renderer and rule controller without changing Classic behavior.

## 7. Technical implementation
- Recommended stack: **Vite + TypeScript + React**, compiled to static HTML/CSS/JS. No server-side runtime or API dependency.
- Use CSS custom properties for mode theme tokens and responsive layout with flex/grid, `min-height: 0`, `clamp()`, and container/viewport-aware sizing.
- Use a secure browser random source (`crypto.getRandomValues`) for unbiased Fisher–Yates index selection; avoid modulo bias or use a vetted utility. Gameplay need not be cryptographically secure, but the shuffle should be fair.
- Set Vite `base: './'` (relative) so the same `dist/` works from `file://`, any GitHub Pages subpath (e.g. `/D4K/`), or a custom domain.
- **`file://` compatibility:** browsers block ES-module scripts (`type="module"`, `crossorigin`), `fetch()` of local files, and dynamic `import()` on `file://`. The production build must therefore emit a **classic (non-module) single script** (IIFE, no code splitting, no `crossorigin`/`modulepreload` attributes) and CSS that is inlined or loaded via a plain `<link>`; ideally a single self-contained `index.html` (e.g. via `vite-plugin-singlefile`). No runtime `fetch`, no dynamic `import()`, no web workers loaded from files, no service worker.
- Deploy with **GitHub Actions** to **GitHub Pages** on pushes to `main`; run lint, type checks, and tests before publishing `dist/`.
- Avoid browser-history routing requirements (no `pushState`/path routing; `file://` has no server to resolve paths); one-screen conditional views work well for the MVP.
- Support current mobile Safari and Chrome, including iOS and Android; use no service worker in MVP unless offline caching is explicitly tested.

## 8. Accessibility and child-friendly design
- Use semantic buttons and accessible labels for all card controls and the number reel. Each hand card is a toggle button (`aria-pressed`) with its localized name; announce "picked out" / "back in your hand" with the card name through a scoped live region.
- Provide a non-gesture way to change card count. Never rely on color alone to distinguish suits or states.
- Use simple, encouraging language. Avoid advertisements, tracking, registration, chat, external links in the play flow, or collection of personal information.
- Keep essential text and controls readable at 200% text zoom where feasible; resolve the tension with the no-scroll requirement through adaptive layouts, not hidden controls.

## 9. Acceptance criteria
- [ ] App builds as static files and loads from its GitHub Pages project URL, including all card assets.
- [ ] **Portable:** opening `dist/index.html` directly via `file://` (double-click) in Chrome, Edge, Firefox, and Safari works fully offline — all screens, all 3 languages, all 54 cards — with no console errors and no network requests.
- [ ] Classic is selectable; future modes cannot accidentally start without a deck.
- [ ] Classic contains exactly 54 unique cards: 52 standard cards and 2 Jokers.
- [ ] The two number reels select players 2–4 and cards each 1…⌊54 ÷ players⌋ (Poker fixes it at 5 and locks that reel) (digits roll mechanically, odometer-style); values are visible and keyboard/touch/wheel accessible; changing players clamps cards each.
- [ ] Starting a session draws exactly N distinct cards from Classic, never more than 54.
- [ ] Start deals nothing automatically: the deck shows 54 and every player has an icon (left/right edges, vertically centred). Tapping an icon animates cards from the deck to that player and lowers the deck count by cards-each (54 → 49 → 44 …, "Deck is empty" at 0). No card is ever held by two players. Once all players have drawn, every player's vertical hand appears next to their own icon; touching a card pops it out of its hand (rises and grows within the hand, not centred); touching it again returns it; touching another card in the same hand switches the popped card; hands work independently; every card of 1–54 cards (and 4 × 13) is reachable by touch and keyboard without scrolling. Animations are instant with reduced motion.
- [ ] Theme switches through mode configuration, not scattered Classic-specific conditionals.
- [ ] At 320 × 568, 375 × 667, and representative mobile landscape viewports, all interactions fit without page scrolling or clipped controls.
- [ ] All three languages (en, zh-CN, nb) are selectable, translate every visible string and accessible label, and fit at 320 × 568 without scrolling or clipping; switching language mid-session keeps the current card and index.
- [ ] Locale catalogs have identical keys (enforced by type check and a unit test); card labels exist for all 54 cards in every locale.
- [ ] Touch, keyboard, screen-reader labels, contrast, and reduced-motion behavior are verified.
- [ ] Unit tests cover i18n key parity, locale detection, card label coverage, deck composition, uniqueness, shuffle permutation, draw bounds, focus toggling, hand layout bounds, session reset, and mode isolation.
- [ ] A smoke test verifies the production build under the GitHub Pages subpath **and** from `file://`.

## 10. Suggested delivery sequence
1. Scaffold Vite/React/TypeScript, GitHub Pages workflow, responsive single-screen shell, and the i18n provider with en/zh-CN/nb catalogs.
2. Implement mode registry and isolated Classic deck with unit tests.
3. Build the accessible steampunk number-reel selectors (players, cards each) and setup screen.
4. Build the deck pile with live count, player icons, the deck-to-player draw animation, per-player edge-held hands with pop-out, the rule switch, winner result with auto-popped winning cards, and next round, and restart.
5. Apply the child-friendly Victorian Gothic steampunk art direction.
6. Test small screens, accessibility, shuffle integrity, and production deployment.

## 11. Deferred decisions
- Additional languages and whether to persist the language choice (localStorage).
- Exact play rules beyond drawing and revealing cards.
- Whether cards are dealt face down, flipped, or shown immediately.
- Artwork style and sourcing for face cards and Jokers.
- Whether a session should survive refresh (the app itself is already fully offline-capable via `file://`).
- Names, deck sizes, mechanics, and themes of future modes.

**Guiding principle:** Make Classic delightful and complete, while ensuring every future mode is an independently defined experience that cannot contaminate another mode's deck, theme, or rules.
