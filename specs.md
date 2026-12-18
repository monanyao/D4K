# Deck for Kids (D4K) — Specification

Derived from [intend.md](intend.md). Normative keywords: **MUST**, **SHOULD**, **MAY**.
Status: MVP (Classic mode only). Distribution: GitHub Pages **and** portable `file://` (double-click `index.html`). Languages: English (`en`), Simplified Chinese (`zh-CN`), Norwegian Bokmål (`nb`).

## 1. Overview
D4K is a static, mobile-first card-drawing web app hosted on GitHub Pages. The group picks the number of players (2–4) and the cards each player draws (1…⌊54 ÷ players⌋) with two steampunk mechanical number reels. In the game view each player taps their icon to draw: an animation takes cards from the 54-card deck to that player and the deck count drops. Once everyone has drawn, every player's hand appears at the screen edge beside their icon (cards turned toward the table, half off-screen); a Poker / Biggest card / Biggest hand rule (chosen on the landing page) decides the winner, whose winning cards pop out, and players can start a next round from the remaining deck. Touching a card pops it out. No backend, account, tracking, or persistence.

### Non-goals (MVP)
Turns, timers, additional modes, service worker/offline, persisted sessions, user accounts, analytics.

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
  components/   # NumberReel, PlayerBadge, Flight, Hand, DeckPile, CardFace, CardBack, Background, Gauge, Gear, SettingsMenu, LanguageSwitcher, ConfirmDialog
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
  minDraw: number;                    // cards one player may draw
  maxDraw: number;
  minPlayers: number;
  maxPlayers: number;
  rules: { id: string; nameKey: string; descKey: string }[]; // winner rules the player can pick (Classic: poker, card, hand)
  defaultRule: string;
  evaluate(ruleId: string, hands: Card[][], locale: Locale): RoundResult; // { winners, details, winning[p] }
};
type Session = {
  modeId: string;
  players: number;
  perPlayer: number;                  // cards each player draws
  deckSize: number;                   // full deck, e.g. 54
  order: Card[];                      // the whole shuffled deck; each round deals the next slice
  round: number;                      // 0-based
  hands: Card[][];                    // hands[p] = cards player p receives this round (disjoint slices of order)
};
// UI state (not in core): drawn: boolean[]; focus: (number | null)[] per player; landed: number (cards that have visually landed during a flight)
type Screen = 'home' | 'play';
```

### 3.2 Rules
- `registry.ts` explicitly registers implemented modes only; the selector and draw bounds derive from it.
- `createSession(lookup, modeId, players, perPlayer)`: look up mode (throw on unknown) → `createDeck()` → validate unique ids, `minPlayers ≤ players ≤ maxPlayers`, `minDraw ≤ perPlayer ≤ maxPerPlayer`, `players × perPlayer ≤ deck.length` → one Fisher–Yates shuffle → consecutive slices `[p·n, (p+1)·n)` are the hands (no card is ever in two hands). `maxPerPlayer(mode, players, deckSize) = min(maxDraw, ⌊deckSize / players⌋)` (54 / 27 / 18 / 13 for 1–4 players).
- Shuffle uses `crypto.getRandomValues` with rejection sampling (no modulo bias); input array is not mutated.
- `core/` MUST NOT import from `modes/` or reference suits/ranks/art. Modes MUST NOT import from each other.
- Changing mode discards the session, applies the new theme tokens (set on the root element) and new bounds.

## 4. Screens and behavior

### 4.1 Home (setup)
- Branding: title on a riveted nameplate flanked by two animated pressure gauges, localized tagline, mode selector (Classic enabled; no placeholder modes). There is **no language bar**: a **settings gear button** (48 px, top-right, `aria-expanded`/`aria-controls`) opens a popover panel ("Settings" → "Language" with English / 中文 / Norsk). The panel closes when a language is picked, on Escape (focus returns to the gear) or on an outside pointer-down; a global polite live region announces "Language: …". The top row of the Home screen holds the mode chips (left) and the gear (right).
- **Two number reels side by side** (§5): **Players** (2–4 — every rule needs at least 2 players, default 2, single drum) and **Cards each** (1…`maxPerPlayer`, default 5, two drums). Each reel has a **− key directly above** and a **+ key directly below** it (typewriter-key style, §5; part of the reel group). Changing players recomputes the cards-each maximum and clamps the value (e.g. 27 → 13 when going to 4 players).
- **Start** button (copper pressure plate with a slowly turning gear) → `createSession` → screen `play` in place (no navigation, no history entries).

### 4.2 Play
**Layout (top → bottom):** top row with **Home** and **Restart** (left) and the **settings gear** (right); a row with the **deck pile** (small stack of card backs with a live "{n} left" caption, "Deck is empty" at 0); a one-line **hint**; then the **arena**: a **left side column** and a **right side column** (each `flex: 1`; a column is omitted when it has no player, so a 1-player game uses the full width). Each column stacks **seats** (`flex: 1`); a seat = the **player icon** (vertically centred in the seat) plus that player's **hand area** (`.seat-hand`, fills the rest of the seat; on the right side the seat is mirrored so the hand is left of the icon). Player 1 and 3 sit in the left column (top, bottom), 2 and 4 in the right (`p % 2 === 0` → left), so each side holds at most two seats and a 2-player game has one seat per side. Icons are compact (avatar + "Player n" + status, ≥ 44 px tall; the drawn status shows "✓ n" and the full text is in the `aria-label`/`title`).

**Initial state:** nothing is drawn. Deck shows **54 left**. The hint line reads "Tap a player to draw cards"; the hand areas are empty. Each player icon (`PlayerBadge`: goggled steampunk avatar with a numbered badge, "Player n", and "Draw") pulses softly.

**Draw (tap an undrawn player icon):**
- The icon becomes busy (all icons disabled) while the flight plays. `Flight` renders up to 12 face-down card backs in a fixed overlay. Each starts at a **random position/rotation inside the deck pile**, then follows a **randomized arc** (random sideways drift, lift and spin) to the player's icon, shrinking and fading on arrival (≈650 ms each, staggered by `min(110 ms, 650/visual)`), using the Web Animations API with `transform`/`opacity` only. Each visual card stands for ⌊cards-each ÷ visual⌋ (+1) real cards.
- As each card lands, `landed` increases, so the **deck count visibly decreases during the flight**; when the last card lands the draw is committed (`drawn[p] = true`, `landed = 0`) and the deck count is `deckSize − drawnPlayers × perPlayer` (e.g. 54 → 49 → 44 with 5 each).
- The icon then shows "✓ {n} cards". A player draws only once. Which cards a player gets is fixed by the session's shuffle (§3.2), so the animation is cosmetic-random but results are fair and disjoint.
- With `prefers-reduced-motion` (or no Web Animations support) the draw is committed instantly.
- Tapping an already-drawn player **before everyone has drawn** does nothing visible and announces "Let everyone draw first".

**After all players have drawn:** when the last flight lands, **all hands appear at once**, each in its own seat next to its player icon (cards fly out of that icon, staggered `min(70 ms, 900/N)`, flipping face-up, ≈0.5 s `transform` transitions). The hint changes to "Tap a card to pick it out" and the live region announces "Everyone has drawn! Tap a card to pick it out". Tapping a player icon after drawing does nothing (before everyone has drawn it announces "Let everyone draw first"). The hand itself (fingers) is **not** drawn. Before all players have drawn, nobody's cards are visible.

**Player icon:** turned to face the table — the avatar is rotated 90° (left side: clockwise, right side: counter-clockwise) and the name/status text runs vertically (`writing-mode: vertical-rl`), so the icon is a narrow tall badge placed on the inner side of its hand (hand at the screen edge, icon next to it).

**Hand layout** (`core/handLayout.ts`, pure and unit-tested; computed per hand area of size W×H and the player's `side`):
- The hand is held like a real hand at the screen edge: cards are **turned 90° (tops point toward the table centre)**, stacked top-to-bottom, and **half of each card sits past the screen edge** — cards are drawn whole and are never cut by the layout; the hand area starts at the viewport edge (it cancels the shell padding) and the browser window clips the off-screen half. Each card keeps ≥ 18 px of its thickness visible (the corner index sits in the visible half). If one column does not fit, N is split into several columns, each sticking out 0.65 × the visible half-length beyond the previous one (earlier columns on top).
- Card size is the largest that fits the area while the **picked card still fits fully** inside it. A caption strip (18 px, only when H > 120) at the top shows the picked card's localized name.
- Every card and every picked card stays inside its hand area for N = 1…54 and sizes down to ~100 px wide.

**Pop out / put back (per hand):** tapping a card sets that hand's `focus = i`; the card **slides toward the table centre until the whole card is visible (scale 1.05)** (clamped inside the hand area), above all other cards (`z-index`), still within its own hand — it is **not** moved to a central focus area. Tapping the popped card clears the focus (it returns); tapping another card in the same hand switches the popped card (`toggleFocus`). Each player has an independent `focus`.
- Each hand card is a `<button aria-pressed>` with its localized name inside `role="group"` named "Player n – Cards"; keyboard: roving tabindex, ←/↑ →/↓ move, Home/End jump, Enter/Space toggle, Escape puts the popped card back.

**Controls:** **Home** (discard session) and **Restart** (in-viewport confirm dialog; on confirm: new shuffle, all players undrawn, deck back to 54, all focus cleared; dialog traps focus, closes on Esc, needs no scrolling). Announcements (polite live region): "{player} drew {n} cards", "Everyone has drawn! Tap a card to pick it out", "{label} picked out" / "{label} back in your hand", "Let everyone draw first".

### 4.3 Removed flows
The one-at-a-time Draw/Previous/Next flow, the single-player auto-dealt hand, the central focus area / "view one player's hand" selection and the completion screen no longer exist.

### 4.4 State
In-memory React state only (`mode`, `players`, `count`, `session`, `drawn`, `focus[]` per player, `locale`). No cookies, localStorage, IndexedDB, or network storage. Reload resets everything.

## 5. Number reel component (`NumberReel`)
Used twice on the Home screen (Players, Cards each). Props: `value, min, max, onChange, label, incLabel, decLabel, valueText`. The tens drum is only rendered when `max ≥ 10` (so the Players reel has one drum).
- **Visual:** a brass housing (copper-edged, riveted) with two **mechanical digit drums** (tens, ones) behind a dark window showing three digits (previous, current, next) with cylindrical shading; red pointers mark the current row; a nameplate under the window shows the localized "Number of cards"; two small gears behind the housing turn continuously by themselves in opposite directions (14 s / 10 s per turn, CSS animation, stopped under reduced motion) and get an extra kick when the value changes. A zero in the tens drum is dimmed. The ones drum repeats 0–9 so 9 → 0 keeps rolling in one direction (odometer carry). Drum motion: `transform: translateY` with a short ease-out (≈0.28 s).
- **Inputs:** vertical drag on the window (dragging up increases; ≈0.6 cell of travel per step), mouse wheel, keyboard, and two **typewriter keys** attached to the housing: **−** directly above the reel and **+** directly below it (the layout deliberately mirrors the drag direction: the keys are not tied to it). Keys: 50 px round keycaps (44 px in short landscape) — dark outer ring, brass collar, parchment cap with a centred bar-drawn − / + mark, a short brass stem welded to the housing (overlapping it by 8 px), pressed state sinks the cap 2 px, disabled state is desaturated. They are real `<button>`s with localized accessible names ("Fewer …" / "More …").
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

## 6a. Pokémon mode
- **Mode chip:** a **Pokémon** button next to **Classic** on the landing page (`mode.pokemon`: Pokémon / 宝可梦 / Pokémon). Switching mode switches the deck, the rules and the whole look (`html[data-mode="pokemon"]` + the mode's theme tokens); the choice is not persisted.
- **Deck:** 100 cards (`modes/pokemon/deck.ts`) — the most popular Pokémon, see `src/modes/pokemon/ASSETS.md`. Card = `{ id: "pk-<dex>", rank: String(base total), suit: null, asset: <inlined WebP>, data: { dex, types, stats[6], total } }`. Names: English, Chinese (official) and Norwegian (= English). The deck shows 100 at the start; players 2–4 → up to 50 / 33 / 25 cards each; no fixed card count.
- **Rules (only two), with type effectiveness** (`types.ts`, the standard 18-type chart; a multiplier is 0, ½, 1 or 2 per type pair, multiplied over a dual-type defender; a card attacks with its best type): *Biggest card* — each player's champion is their highest-**score** card (stat total at the current level); its score × the average multiplier against the other players' champions is its effective score (shown as `Name: 45 × 2 = 90`); highest wins, equal effective scores (rounded to 2 decimals) are a match. *Biggest hand* — each card's score × its average multiplier against all cards of the other players, summed (shown as `base → effective pts`); highest wins, ties are a match. Immunity gives 0 (no clamping). Same winner announcement, auto-popped winning cards/hand and Next round as Classic (§13a). No Poker.
- **Levels and stats:** a card's level is the round number (Lv = round + 1). Its six stats at that level come from the **official Pokémon stat formula** (`modes/pokemon/stats.ts`; IV 31, EV 0, neutral nature): HP = ⌊(2·B + 31) · L / 100⌋ + L + 10, other stats = ⌊(2·B + 31) · L / 100⌋ + 5, where B is the base stat from pokemondb.net/pokedex/all. A card's **score is the total of its level stats** (so the same card scores more in later rounds); both rules use it. `GameMode.cardLabel` and `evaluate` therefore take the round. From Lv 2 the card **highlights the growth since the previous level**: each stat shows a green `+N`, its bar gets a bright green segment for the gain, and the total shows `▲ +N` (nothing is highlighted at Lv 1).
- **All-cards browser:** in Pokémon mode a round **cards button** (two overlapping cards icon, `aria-label` "All cards") sits left of the settings gear on the landing and play screens. It opens a full-screen dialog to **swipe** (CSS scroll-snap, also ‹ › buttons, ←/→, Home/End) through all 100 cards at the current level, with a counter ("12 / 100"), a **Back to game** button and Esc; only the cards next to the current one are drawn. (Pattern from 2T1L4K's card browser.)
- **Enlarge a card:** in Pokémon mode touching a card pops it out (as in Classic); **touching the popped card again enlarges it** to fit the screen (a dialog showing the whole card, hint "Tap the card to put it back in your hand"); **touching the enlarged card (or Esc) closes it and puts the card back into the hand, not popped**. Applies to auto-popped winning cards too. Classic is unchanged (second touch puts the card back).
- **Card design** (baseline: the 2T1L4K game's Pokémon card): cream card with a yellow border and navy inner outline; name and total at the top; the picture on a radiant frame tinted with the primary type's colour; **type labels as pills in their colour codes** (pokemondb.net colours with a readable text colour, text also names the type); the six level stats (HP, Atk, Def, SpA, SpD, Spe) with bars. **Level:** every card's level is the **round number** (Round 1 → Lv 1; Next round → all cards Lv 2 …), drawn as a **shining gold badge** (turning rays, pulsing gloss) in the top-left corner so it also shows in an overlapped hand. Card back: blue sunburst with a bolt (no Poké Ball).
- **Theme:** electric yellow / blue / red tokens; backdrop = slowly turning sunburst, drifting type-coloured bubbles, twinkling stars; red reel housings with yellow keys, bolts instead of gauges, a star on the Start button. Generic shapes only — no Poké Ball, logos or own creature drawings. Animations obey `prefers-reduced-motion`.
- **Size:** the 100 pictures add ≈1 MB to the single-file build (WebP, base64).
- **Licensing:** the artwork is copyrighted by its owners and was copied at the project owner's request; do not publish the Pokémon build publicly (GitHub Pages) without the owner's explicit decision.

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
| `settings.title` | Settings | 设置 | Innstillinger |
| `lang.label` | Language | 语言 | Språk |
| `mode.label` | Game mode | 游戏模式 | Spillmodus |
| `mode.classic` | Classic | 经典 | Klassisk |
| `dial.label` | Cards each | 每人几张牌 | Kort til hver |
| `players.label` | Players | 玩家人数 | Spillere |
| `players.one` / `players.other` | {n} player / {n} players | {n} 位玩家 | {n} spiller / {n} spillere |
| `players.inc` / `players.dec` | More players / Fewer players | 增加玩家 / 减少玩家 | Flere spillere / Færre spillere |
| `player.name` | Player {n} | 玩家 {n} | Spiller {n} |
| `player.draw` | Draw | 抽牌 | Trekk |
| `play.hintDraw` | Tap a player to draw cards | 点一位玩家来抽牌 | Trykk på en spiller for å trekke kort |
| `play.drew` | {player} drew {cards} | {player}抽了{cards} | {player} trakk {cards} |
| `play.allDrawn` | Everyone has drawn! Tap a card to pick it out | 大家都抽完了！点一张牌把它抽出来 | Alle har trukket! Trykk på et kort for å ta det ut |
| `play.waiting` | Let everyone draw first | 先让大家都抽完牌 | La alle trekke først |
| `dial.one` / `dial.other` | {n} card / {n} cards | {n} 张牌 | {n} kort |
| `dial.inc` / `dial.dec` | More cards / Fewer cards | 增加 / 减少 | Flere kort / Færre kort |
| `action.start` | Start | 开始 | Start |
| `deck.left` | {n} left | 剩 {n} 张 | {n} igjen |
| `deck.empty` | Deck is empty | 牌已抽完 | Stokken er tom |
| `action.home` | Home | 首页 | Hjem |
| `action.restart` | Restart | 重新开始 | Start på nytt |
| `action.cancel` | Cancel | 取消 | Avbryt |
| `confirm.restart` | Shuffle and deal again? | 重新洗牌并发牌？ | Stokke og dele ut på nytt? |
| `hand.label` | Cards | 手牌 | Kort |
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
- Session: two players deal N distinct cards each for N = 1…27; for 2–4 players every card across all hands is distinct and `players × perPlayer ≤ 54`; `maxPerPlayer` = 54/27/18/13; rejects 0 or > max cards, bad player counts (0, 5, non-integers), over-dealing (4 × 14) and unknown modes; duplicate-id decks rejected; fresh shuffle every session; `toggleFocus` (tap focuses, tap again clears, tap another switches).
- Hand layout: for every N = 1…54 and a set of table sizes, every card (including its tilt bounding box) and the focus card lie inside the table.
- Mode isolation: two `createDeck()` calls return independent arrays; mutating one does not affect another; `core/` has no import of `modes/` (lint rule or test).
- i18n: catalogs have identical key sets; `detectLocale` cases (`zh-CN`, `zh-TW`→`zh-CN`, `nb-NO`, `nn`, `no`, `en-GB`, `fr`→`en`, empty→`en`); `cardLabel` returns a non-empty, unique label for all 54 cards in all three locales; switching locale does not alter session cards or index.

### 11.2 Component / e2e (Vitest + Testing Library; Playwright optional)
- Reels: Players 2–4 and Cards each reachable via keyboard/buttons/drag/wheel; raising players lowers the cards-each maximum (27 → 13) and clamps the value; digit drums roll with the value.
- Settings: no language buttons are visible by default; the gear opens the panel (`aria-expanded`), Escape closes it, picking a language closes it. `+` is the first and `−` the last child of each reel group.
- Rules (`modes/classic/rules.test.ts`): card values, Biggest card (jokers, Ace match), Biggest hand totals, Poker categories/kickers/ties/wheel, winning-card indexes; rounds (`nextRound` disjoint slices, stops when too few cards); App: rule switch, verdict, next round, single player, auto-popped winning cards.
- Reels: `−` is the first and `+` the last child of each reel group (typewriter keys above/below the housing).
- Full flow: Home → Start (deck "54 left", one icon per player, no hand shown, hint) → tap Player 1 (deck "49 left", icon "✓ 5") → tapping Player 1 again before everyone drew shows no hand → tap Player 2 ("44 left") → **both hands appear at once, each in the same seat as its icon**, no card shared → pop a card in hand 1 and one in hand 2 (independent, two `aria-pressed`), switch inside hand 1, put back; keyboard (arrows, Enter, Escape); odd players are in the left column and even players in the right; single player with 54 cards empties the deck ("Deck is empty") and the 54-card hand appears; Restart confirm/cancel resets to "54 left"; language switch keeps drawn state.
- In the real-browser smoke test the flight animation runs (layout checked mid-flight), every hand card has a tappable (topmost) area, a 2-player 27 + 27 card (54 on screen) layout and a 4-player 4 × 13 layout (52 cards on screen) are checked on all six viewports.
- Reduced motion: with `prefers-reduced-motion`, the draw commits instantly (no flight), hands appear without fly-in, and the backdrop is static (no steam).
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
3. Number reels (typewriter keys: − above, + below) and Home screen (nameplate, gauges, mode chips) with the settings gear/panel.
4. Play screen: deck pile, deal animation, edge-held hands with pop-out, rule switch, result and next round, confirm dialog.
5. Steampunk art: card faces/backs, palette tokens, animated backdrop (pipes, turning cogs, steam), card-index margins.
6. Responsive, a11y, i18n layout verification; production smoke test; deploy.

## 6b. Auto-draw and shuffling
- **Auto-draw switch** (`ToggleSwitch`, `role=switch`, On/Off text) on the landing page below the rule switch (short landscape: beside Start), all modes. When on, nobody taps a player icon: after the shuffle, the players draw one after another with the normal flight animation; icons are disabled; Next round stays a button and auto-deals again. State is kept on Home/Restart, not persisted.
- **Shuffle:** the deck is shuffled when a game is created and `nextRound` **reshuffles the cards not yet dealt** (finished rounds keep their order). Before every deal (game start and each new round) a riffle-shuffle overlay (`ShuffleAnimation`, ~1.9 s, hint "Shuffling the deck…") plays; taps and auto-draw wait for it. Skipped without animation support or with reduced motion.

## 13a. Rules and rounds (Classic)
- **Selector:** on the landing page, a steampunk three-position switch (`RuleSwitch`, `role=radiogroup`, arrows move, brass knob slides on a rail) with a one-line description under it (hidden in short landscape). Default: Biggest card. The choice lives in UI state (not persisted) and is kept on Restart/Home.
- **Fixed cards for Poker:** choosing Poker sets **Cards each to 5 and locks that reel** (keys disabled, drag/wheel/keyboard ignored, `aria-disabled`, dimmed; `RuleDef.fixedCards`). The player's earlier choice returns when another rule is picked. **Minimum players is 2 for every rule** (`minPlayers = 2`; there is no single-player game).
- **Poker:** best poker hand from the player's cards (best five when more; fewer than five cards still rank pairs/trips/quads/high card). Categories: straight flush > four > full house > flush > straight (A-2-3-4-5 allowed) > three > two pair > pair > high card; kickers break ties. **Jokers are not used in Poker (not wild)** — an assumption, see Open items. Equal hands are a match.
- **Biggest card:** value 2–10, J 11, Q 12, K 13, A 14, plain (black) Joker 15, coloured (red) Joker 16. The player holding the single highest card wins; equal top values (e.g. two Aces) are a **match** (no kicker).
- **Biggest hand:** sum of those values per hand (A = 14). Highest total wins; equal totals are a match.
- **Result:** once all have drawn, the deck row shows "Player n wins!" or "It's a match: Player 1 and Player 3!" plus a per-player detail line (hand name / best card / points); winners' icons glow and show ★ (and "Winner" in the accessible name). Rule evaluation lives in `modes/classic/rules.ts` (`GameMode.rules`, `evaluate`); `core` only carries `RoundResult {winners, details}`.
- **Next round:** a "Next round" button appears beside the hint once all have drawn. It deals the next disjoint slices of the same shuffled deck (`nextRound(session)`), clears hands, and every player draws again; the deck count continues from what is left. When fewer than players × cards-each remain, the button is replaced by "Not enough cards for another round" (Restart reshuffles).
- **Winning cards pop out by themselves** (with 2+ players, ~1.5 s after the hands are dealt; immediately without animation): *Biggest card* → each winner's top card; *Poker* → the cards that make the winning hand (pair/trips/five-card hands; the single best card for High card); *Biggest hand* → the **entire** winning hand. On a match every tied player's cards pop. `RoundResult.winning[p]` carries the indexes. The caption above a hand with several popped cards shows its detail (hand name / points); players can then tap popped cards to put them back or tap others to pop them (`toggleFocus` on `number[]`: one popped card is switched, several are added to).
- i18n keys: `rule.*`, `result.*`, `player.winner`, `round.*` (3 locales).

## 14. Open items (deferred)
Whether the Pokémon build may be published publicly (artwork rights); Pokémon type/stat label wording in Chinese/Norwegian needs native review; Jokers as wild cards in Poker (currently not used); Poker hand-name wording in Chinese/Norwegian needs native review; Rules beyond dealing/revealing; how large hands (> ~30 cards) could be made easier to tap (e.g. scrub-to-select); face-card and Joker artwork sourcing; session persistence; future modes; additional languages (e.g. `nn`, `zh-TW`) and whether to remember the language choice (would need to be documented as non-personal storage).
