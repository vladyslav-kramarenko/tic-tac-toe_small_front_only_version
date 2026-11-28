# TicTacToe — play against the bot

A browser-based Tic-Tac-Toe game built with **Angular 14, TypeScript and RxJS**.

**Live site:** https://tic-tac-toe.kramarenko.info/  
**Portfolio:** https://kramarenko.info/

This project began as part of the **EPAM Systems IT Marathon (2022)**. The hosted edition is the **frontend-only** variant: it does not require a backend or user accounts. Other repositories from the original project contain prototypes for Angular authentication, ASP.NET Core/Cognito and Java/AWS WebSockets; those services are **not part of this deployed build**. This README does not claim sole authorship of the original team project.

## Play

Choose **Play with robot** on the home page, select your symbol (X/O), choose a difficulty and select an empty cell.

- **Easy:** random valid moves.
- **Medium:** wins immediately when possible, otherwise blocks an immediate player win, then favors the center and corners.
- **Hard:** alpha-beta minimax strategy. When the player starts, the bot cannot be forced to lose.
- The player moves first. Further input is locked during the 500 ms bot response, while a round is complete, or when a cell is occupied.
- Changing difficulty starts a fresh round. **Play again** restarts without changing the difficulty. Navigating away cancels a pending move.
- The nine board cells are actual accessible buttons with keyboard focus and coordinate labels.

## Developer setup

The project currently uses Angular **14** and was originally built with Node **16**. These versions are legacy and should be upgraded separately if active long-term maintenance is planned.

```bash
npm ci
npm start
```

Development app: http://localhost:4200/

Build and test:

```bash
npm test -- --watch=false --browsers=ChromeHeadlessNoSandbox
npm run build
```

Tests run in Jasmine/Karma with Chrome Headless. They cover winning lines, draw detection, Easy/Medium/Hard bot choices, the no-loss property of Hard from legal human-first turns, board immutability, repeated taps, occupied-cell validation, cancelled timers and difficulty changes. GitHub Actions runs tests and a production build on each push to the **single default branch** `frontOnlyVersion`.

## Deploy to Cloudflare Workers

Keep **one branch only**: `frontOnlyVersion` (already the repository's default branch). There is no separate `dev`/release branch.

In Cloudflare Workers & Pages, import **vladyslav-kramarenko/tic-tac-toe_small_front_only_version**:

| Setting | Value |
| --- | --- |
| Git branch | `frontOnlyVersion` |
| Worker name | `tic-tac-toe` |
| Root path | `/` |
| Build command | `npm ci && NODE_OPTIONS=--openssl-legacy-provider npm run build` |
| Deploy command | `npx wrangler deploy` |
| Assets directory (from Wrangler) | `./dist/tic-tac-toe` |

The `wrangler.jsonc` file enables SPA fallback so Angular routes such as `/game_room/bot_confrontation` work after refresh. First verify the `workers.dev` hostname; only then attach `tic-tac-toe.kramarenko.info` as a custom domain. Do **not** delete a wildcard DNS record during this deployment; the new site can be migrated independently.

**Node compatibility:** Cloudflare Workers Builds defaults to Node 24. We verified this legacy Angular 14 build on Node 24 in CI using `NODE_OPTIONS=--openssl-legacy-provider`. The flag is included in the build command above. The deployed site is static; the flag is only needed during compilation. Angular should be upgraded separately for long-term maintenance.

## Relevant source

- `src/app/features/game/game-ai.ts` — deterministic strategy logic.
- `src/app/features/game/game.service.ts` — turn lifecycle, UI state and timers.
- `src/app/features/game/*.spec.ts` — automated strategy and state tests.
- `src/app/features/game/components/bot-game/` — difficulty controls and game view.
- `src/app/core/components/game-field/` — keyboard-accessible board.

## Scope

This is a small browser game, not a production multiplayer platform. There is no registration, ranking, realtime multiplayer, API, or payment feature in this frontend-only release.
