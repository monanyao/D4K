# Deck for Kids (D4K)

A playful, mobile-first card game (Classic 54-card deck) in English, 中文 and Norsk, with a steampunk look. Roll the two brass number reels to choose how many players (1–4) and how many cards each draws, press **Start**, then tap each player icon to draw — cards fly from the 54-card deck (watch the count drop). When everyone has drawn, the last drawer's fanned hand appears and you can tap a player to see theirs; language is under the settings gear (top-right); tap a card to pop it out, tap it again to put it back.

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
