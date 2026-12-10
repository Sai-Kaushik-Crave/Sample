# Online rooms setup

The app now supports two modes:

- **Pass & Play** keeps the existing one-phone, offline experience.
- **Play online** creates a six-character room so every player can use their own phone.

Online rooms use Firebase Anonymous Authentication and Firebase Realtime Database. Vercel API functions own the full game state, deal private cards, validate votes, and publish only safe room data to players.

## 1. Create the Firebase project

1. Create a Firebase project and add a Web app.
2. In **Authentication → Sign-in method**, enable **Anonymous**.
3. Create a **Realtime Database** in the region closest to the players.
4. In the Realtime Database Rules editor, publish the contents of `firebase-database.rules.json`.
5. In **Project settings → Service accounts**, create a service-account key for the Vercel API.

## 2. Add Vercel environment variables

Add these to Production, Preview, and Development as appropriate. The Web app values come from Firebase's SDK configuration:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_DATABASE_URL
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
```

Add these server-only values from the service-account JSON. Never prefix them with `VITE_`:

```text
FIREBASE_PROJECT_ID
FIREBASE_CLIENT_EMAIL
FIREBASE_PRIVATE_KEY
FIREBASE_DATABASE_URL
```

For `FIREBASE_PRIVATE_KEY`, paste the complete key including the `BEGIN PRIVATE KEY` and `END PRIVATE KEY` lines. Vercel stores it as a secret and the API normalizes escaped newlines.

## 3. Redeploy

Run a new production deployment after the environment variables are saved. The online client is loaded only when a player chooses **Play online**, so Pass & Play remains lightweight and continues to work offline.

## Current online flow

1. The host creates a room and shares the code.
2. Players join anonymously from their phones.
3. The host chooses Undercover and Mr. White counts (either can be zero, but at least one impostor is required). The server validates the balance and sends each player only their word or a wordless Mr. White card.
4. The host advances clue turns and opens discussion.
5. Living players vote privately on their own devices.
6. The server handles ties, eliminations, Mr. White's final guess, and the result.
7. The host can deal another game to the same room.

## Development and verification

`npm run dev` runs the frontend only. Use `vercel dev` with the Firebase environment variables to exercise `/api/room` locally. The local environment is configured for `mr-white-4f566`. Firebase values have also been saved to the linked Vercel project for Production and Preview.

Run `npm test` and `npm run build` before deployment. Commands carry a phase version so stale clicks cannot skip clue turns or submit votes to a later ballot. Private cards contain `word` and an `isMrWhite` flag; hidden Civilian/Undercover roles stay on the server. The flag keeps wordless cards from disappearing when Firebase removes null values.

Before treating online rooms as release-ready, verify with three separate browser profiles or phones: create/join, role settings including zero Undercover, private reveal, refresh/rejoin, clue turns, votes, ties, elimination, Mr. White guessing, and play again. Confirm that nonmembers and other players cannot read private cards under the published database rules.

Still planned: connection presence and host recovery, true leave/kick controls, invite links, category selection, shared timers, room expiry, and Firebase emulator integration tests. Players currently use an external call or talk in person; there is no built-in voice chat.

## Ending a game

Pass & Play offers End game with confirmation; it clears the current game and returns to setup with players and settings preserved. No winner is recorded.

In online rooms, any seated player can end an active game after confirmation. The server publishes that player's verified room name, removes the current game and private cards, and keeps everyone in the same room. Everyone sees who ended the game. Only the host can change settings and start the next game. Stale commands cannot overwrite the end notice.

For an opt-in live smoke test against a protected Vercel preview, run `node scripts/test-online-preview.mjs https://YOUR-PREVIEW.vercel.app`. It uses the local configuration and signed-in Vercel CLI, tests three independent players and privacy rules, and removes only its own test room and accounts.

## Vercel runtime compatibility

The API uses explicit `.js` imports and a JSON import attribute so its emitted modules load directly in Node. Node is pinned to the 24.x LTS line in `package.json`.

`postinstall` runs `scripts/fix-jwks-esm.cjs` for the upstream jwks-rsa issue https://github.com/auth0/node-jwks-rsa/issues/507. It changes the two jose loads to asynchronous imports, preserving the installed jose version. The patch is idempotent and fails if the dependency source changes unexpectedly; review it when upgrading jwks-rsa. Startup and RSA signing-key conversion were verified with `--no-experimental-require-module` to reproduce the serverless restriction.
