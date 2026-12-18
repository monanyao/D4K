# Deck for Kids (D4K)

A playful, mobile-first card game (Classic 54-card deck) in English, 中文 and Norsk, with a steampunk look. Roll the two brass number reels to choose how many players (2–4) and how many cards each draws, pick a winner rule (Poker, Biggest card or Biggest hand) with the brass switch, press **Start**, then tap each player icon to draw — cards fly from the 54-card deck (watch the count drop). When everyone has drawn, every player's vertical hand appears next to their icon — tap a card to pop it out of the hand, tap it again to put it back; the winner is announced, their winning cards pop out, and **Next round** draws again from the rest of the deck; language is under the settings gear (top-right).

- **Play online:** https://monanyao.github.io/D4K/
- **Play offline / portable:** double-click **`index.html` in the repo root** (or `dist/index.html`) — it is the pre-built, self-contained game, no server needed. `npm run build` regenerates both. (`dev.html` is the *source* template for Vite; opening it directly shows a blank page.) CI also publishes `D4K-portable.zip` as a build artifact.

## Develop
```bash
npm ci
npm run dev        # dev server (serves dev.html)
npm run lint       # architecture boundaries + typecheck
npm test           # unit + component tests
npm run build      # typecheck, bundle, inline into one self-contained dist/index.html (+ copy to ./index.html), static guard
npm run smoke      # file:// + /D4K/ subpath browser smoke tests (needs Edge/Chrome or CHROMIUM_PATH)
```

See [intend.md](intend.md) (intent), [specs.md](specs.md) (requirements), [plan.md](plan.md) (delivery plan) and [CLAUDE.md](CLAUDE.md) (agent guide).

**Auto-draw** (landing-page switch, all modes) deals the cards without tapping the player icons; the deck is shuffled (with animation) before every game and every new round.

**Pokémon mode:** pick **Pokémon** next to Classic for a 100-card Pokémon deck (stats and pictures from pokemondb.net, copied at the owner's request — unofficial fan project), a Pokémon look, and two rules: *Biggest card* and *Biggest hand*, scored by base-stat total. Scores are multiplied by Pokémon type effectiveness (e.g. Fire vs Grass ×2, Normal vs Ghost ×0). Each card's shining level is the round number. A cards button opens a swipeable list of all 100 cards; touch a popped card again to enlarge it, and touch the big card to put it back in your hand.
