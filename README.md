# Deck for Kids (D4K)

A playful, mobile-first card-drawing game (Classic 54-card deck) in English, 中文 and Norsk. Pick how many cards with a rotary dial, then press **Draw** — each card flies out of the deck pile and flips onto the table. No going back, just draw again.

- **Play online:** https://monanyao.github.io/D4K/
- **Play offline / portable:** build once, then double-click `dist/index.html` (no server needed). CI also publishes `D4K-portable.zip` as a build artifact.

## Develop
```bash
npm ci
npm run dev        # dev server
npm run lint       # architecture boundaries + typecheck
npm test           # unit + component tests
npm run build      # typecheck, bundle, inline into one dist/index.html, static guard
npm run smoke      # file:// + /D4K/ subpath browser smoke tests (needs Edge/Chrome or CHROMIUM_PATH)
```

See [intend.md](intend.md) (intent), [specs.md](specs.md) (requirements), [plan.md](plan.md) (delivery plan) and [CLAUDE.md](CLAUDE.md) (agent guide).
