# Tic Tac Toe — lightweight browser game

**Play:** https://tic-tac-toe.kramarenko.info/  
**Portfolio:** https://kramarenko.info/

This is a small, dependency-free website built with **HTML, CSS and JavaScript modules**. It keeps the classic game and three bot levels, without a frontend framework, backend, account system, cookies or APIs. This modernized edition grew out of an **EPAM IT Marathon-era educational project**; the original team and backend prototypes are not part of this deployed build.

## Features

- **Easy:** random legal bot moves.
- **Medium:** immediately wins or blocks, otherwise favors center/corners.
- **Hard:** alpha-beta minimax. A human who moves first cannot force a win.
- Strict turns: cells lock immediately while the bot thinks (500ms), and on win/draw. Restart or switching settings cancels a pending bot move.
- Choose X or O (human always plays first), start a new round, view this-session wins/draws/losses.
- Mobile-first game view, reduced-motion support, keyboard-operated game cells and live status messages.
- Five complete interface languages (English, Russian, Ukrainian, French, German) including results and screen-reader labels.
- System/Light/Dark theme modes, reacting to OS appearance changes and remembering preferences locally. Changing appearance or language never restarts a round.
- Legacy routes `/game_room/start`, `/game_room/bot_confrontation` and `/terms_and_conditions` still work via SPA fallback.
- Links back to `https://kramarenko.info/`.

## Run locally

Node.js 20 or later is sufficient. **No packages are needed for the game or for compilation.**

```bash
npm ci
npm test
npm run build
npm start
```

Local preview: http://127.0.0.1:4173/

`site/` contains everything the browser needs. `scripts/build-static.mjs` copies it into `dist/tic-tac-toe/`. `scripts/serve-static.mjs` is a tiny development-only server. The browser does not use this server in production.

## Tests

`npm test` uses Node's built-in test runner, with no Jest/Karma dependencies. It checks all game rules, bot behavior, exhaustive Hard-mode human-first play trees, turn locking, restart, score and timer cancellation.

GitHub Actions additionally opens the served site in mobile Chromium and tests clicks, difficulty/symbol changes, old deep links and responsive layout.

The original Angular source still exists in Git history. Angular is not used by the deployed game.

Localization dictionaries live in `site/i18n.mjs`; color-scheme bootstrapping lives in `site/preferences-init.js`. Changes to their static UI, translations, or themes are verified in mobile Chromium on both local and live Cloudflare domains.

## Cloudflare Workers deployment

This repository intentionally has **one branch only**: `frontOnlyVersion`, which is also the default and production branch.

| Setting | Value |
| --- | --- |
| Repository | `vladyslav-kramarenko/tic-tac-toe_small_front_only_version` |
| Branch | `frontOnlyVersion` |
| Worker name | `tic-tac-toe` |
| Root directory | `/` |
| Build command | `npm ci && npm run build` |
| Deploy command | `npx wrangler deploy` |
| Static assets | `./dist/tic-tac-toe` |

If Cloudflare is still configured with the old build command `npm ci && NODE_OPTIONS=--openssl-legacy-provider npm run build`, it also works; the OpenSSL flag is no longer needed. You can simplify the build command when convenient.

`wrangler.jsonc` retains the existing Worker identity and SPA fallback. Keep the production custom domain `tic-tac-toe.kramarenko.info`; a DNS change is not necessary for this migration.

## Scope and attribution

This browser edition is an adaptation of a team-era educational project, not a running multiplayer platform. It requires no Java, .NET, Cognito, Redis or DynamoDB services. Historical code remains available in Git history.
