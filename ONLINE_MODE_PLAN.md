# Online mode plan

## Goal

Players join one room from separate phones, receive their own secret word, vote privately, and stay in sync through the verdict and results. The existing pass-one-phone game remains available offline.

## Current starting point

- Vite/React is deployed as a static PWA on Vercel. `src/App.tsx` holds the complete game in one browser and saves it to `localStorage`.
- `src/game/` already contains role assignment, voting, ties, Mr. White's guess, win checks, and scoring. These pure rules can be reused on the server.
- The current `Game` object contains every role and both words. It must never be sent to an online player's browser as one object.
- The existing reveal and secret-vote screens assume one phone is passed between people. Online mode needs its own screens and state flow.

## Proposed first release

1. Home offers **Pass one phone**, **Create online room**, and **Join room**.
2. Host creates a room and shares a short join code or link. Players enter a name and join anonymously, without accounts.
3. Lobby shows names and connection status. Host selects categories, role counts, and timers, then starts once 3–20 players are present. Host can remove someone before the game starts.
4. The server deals roles and words. Civilians and Undercovers see only their own word, without being told which role they have; Mr. White sees that they have no word. Everyone can see the speaking order, current speaker, phase, and remaining players.
5. Clues and discussion happen in person or over a separate voice call. The host advances the phase; synchronized timers show the same deadline on every device.
6. Every living player votes on their own phone, once per ballot, and cannot vote for themselves. Voting closes when everyone has voted; the host can handle a disconnected player by explicitly closing the ballot early.
7. The server counts votes, handles ties and revotes, reveals the eliminated player's role, accepts only an eliminated Mr. White's last guess, checks the winner, and publishes results.
8. Players who reload or briefly disconnect rejoin their seat and see the current room state. The host can start another game with the same group.

For this first release: no built-in audio/video, chat, spectators, custom words, or open voting. Those can follow after the room flow works reliably.

## Architecture

- Keep the Vercel-hosted React app. Use Firebase Anonymous Authentication for stable player IDs and Firebase Realtime Database for live room updates.
- Use authenticated Vercel API functions with the Firebase Admin SDK for commands: create/join room, change settings, start game, advance phase, cast vote, close ballot, submit guess, next game, and leave/kick. The server verifies the Firebase ID token and checks room membership, host privileges, and the current phase for every command.
- Store a **public room view** containing names, phase, speaking order, deadlines, vote progress, revealed roles, and scores. Store only each player's card (word, or Mr. White's no-word message) under a **private path keyed by their Firebase UID**. Store the full game, hidden roles, and raw votes in a **server-only path**. Database rules allow room members to read the public view, each player to read only their own private view, and no client to read server-only data or write game outcomes.
- Give each command a room revision or phase ID so duplicate taps and stale requests cannot apply twice. Use atomic server updates or transactions when changing a ballot or phase.
- Use Firebase presence with per-connection records and `onDisconnect`; show a temporary disconnected state without deleting a seat. Persist the room ID locally for rejoining. Use server timestamps for timer deadlines.
- Use a six-character, case-insensitive code with collision checks and an expiry. Add basic rate limits and cleanup for abandoned rooms. Keep any Firebase Admin credentials only in Vercel server environment variables; public Firebase web config can be shipped to the browser.

## Build order

1. **Server boundary:** extract reusable game rules, define room phases and public/private/server data types, and test that a public snapshot never contains unexposed words or roles.
2. **Firebase setup:** create the project, enable anonymous sign-in and Realtime Database, add restrictive rules, emulator tests, and separate development/production configuration.
3. **Room foundation:** implement server commands, join codes, lobby subscriptions, host controls, and reconnect/presence.
4. **Play loop:** deal private cards, synchronized clue/discussion phases, online ballots, tie handling, elimination, Mr. White's guess, winner, and scores.
5. **Release checks:** test with several real browsers/devices, simultaneous votes, duplicate requests, refresh/reconnect, host disconnect, expired rooms, invalid codes, and attempted reads of another player's private data. Then deploy behind the new Online entry point.

## Decisions to settle before implementation

- **Host disconnect:** default: keep the room alive and transfer host control to the longest-connected player after a grace period.
- **Missing voter:** default: host may close a ballot early after a visible wait; absent players do not cast a vote.
- **Timer behavior:** default: advisory only. The host can advance manually; a timer reaching zero does not automatically eliminate or move phases.
- **Voice:** default: players talk in person or use a separate call. Built-in voice would be a later feature.
- **Room lifetime:** default: expire inactive rooms after 24 hours; preserve no long-term personal history beyond the room.

## Deployment note

Vercel deployment serves the current app, but does not itself create shared rooms. Online mode requires the database, authentication, API functions, and environment configuration above. Check current Firebase and Vercel plan limits before enabling production traffic.
