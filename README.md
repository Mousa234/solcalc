# SolCalc

Offline-first crypto futures, memecoin exit ladder, and tax reserve calculator PWA (English & Arabic RTL).

![SolCalc](public/og.jpg)

**Live demo:** https://solcalc.apps.grok.bot

## Features

- **Futures** — Isolated-margin position size, estimated liquidation, net P&L after fees, ROE, risk/reward, break-even, and a stop-loss-at-entry margin free-up helper.
- **Memecoin** — Price or market-cap entry, USD or SOL sizing, take-profit ladder, and take-initial-out / moonbag math after buy and sell fees.
- **Tax** — Local closed-trade log for spot, memecoin, and futures; short- and long-term rates; estimated tax reserve; CSV export on device.
- **Tracker** — Companion spreadsheet product page plus install notes and a privacy view.
- **English & Arabic RTL** — Full UI copy in both languages, with document direction switching.
- **Offline-first PWA** — Installable app shell with a service worker cache.
- **Local-only data** — Calculator inputs, language, and tax logs stay in `localStorage`. No wallet keys, accounts, backend, or tracking.

## Tech stack

- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- oxlint

## Getting started

```bash
npm ci
npm run dev
```

Other scripts from `package.json`:

```bash
npm test
npm run lint
npm run build
npm run preview
```

## Disclaimer

SolCalc is a planning and calculation tool for educational use only. It is not financial, investment, or tax advice. Figures are estimates; always verify with your own records and a qualified professional.

## License

MIT
