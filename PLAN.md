# Mr. White — Party Game Website Plan

Party game website (Undercover / Mr. White style). Hosted for free; friends play from a link — no app install or Play Store needed.

## Decisions

| Topic | Choice |
|---|---|
| Platform | Website, mobile-first (works on Android, iPhone and laptop) |
| Tech | React + TypeScript + Vite, tests with Vitest |
| Words | English, 1,010 pairs in 21 categories — `src/data/word_pairs.json` |
| Roles | Civilian, Undercover, Mr. White |
| Modes | Pass-one-phone (offline) first, online rooms (Firebase free plan) later |
| Hosting | Free static hosting (Netlify / Vercel / GitHub Pages) |
| Install | Later: PWA so it can be added to the home screen and work offline |

### Word file format
```json
{ "version": 1, "categories": [ { "id": "food", "name": "Food & Snacks", "pairs": [["Pizza", "Burger"], ...] } ] }
```
Pair order does **not** decide who gets which word. The app randomly picks which word goes to Civilians and which to the Undercover each game, so the same pair plays differently every time.

---

## Look & feel

**Noir luxury**: a private members' club or a vintage casino at midnight. Refined, never cartoonish.

- **Palette:** near-black with champagne-gold hairlines and soft gold light. Role colours are jewel tones: Civilian sapphire, Undercover crimson, Mr. White pearl.
- **Type:** Cormorant Garamond (high-contrast serif) for titles, names and secret words. Inter for UI text, with wide-tracked small-caps labels.
- **No emoji:** custom thin-line icons (top hat, mask, bust, crown…) throughout.
- **Crest:** an art-deco gold top-hat emblem with engraved ring lettering, used as the logo and on card backs.
- **Players:** serif monograms in jewel-toned rings, one colour per seat.
- **Cards:** the secret card back is a black-and-gold playing card with a sunburst pattern. The word side is an ivory invitation card. Mr. White's side is black and pearl. The elimination verdict is a playing card that flips to the role.
- **Motion:** slow, smooth easing with no bounce. The big monogram has an orbiting gold arc. The background has drifting gold dust and film grain.
- **Guided round:** a stage shows whose turn it is, with a gold clue-timer ring (Off / 20s / 30s / 45s), then a "Discuss" step before voting.
- **Suspense:** eliminations play a soft drumroll on a pulsing "?" card before it flips.
- **Winning:** a "The verdict" headline with rising gold champagne bubbles (no confetti).
- **Sound and haptics:** soft synthesised tones and short vibrations (Android), with a mute button.
- **Comfort:** big tap targets, phone-first layout, long words shrink to fit instead of breaking, and reduced motion for players who turn animations off.

---

## Phase 1 — Core game, pass one phone (offline)

1. **Home** — New Game, Continue, How to Play, Settings.
2. **Players** — add 3–20 names, reorder, remove. Saved groups ("College gang", "Family") so you don't retype names.
3. **Game setup**
   - Pick categories (or "All").
   - Players explicitly choose the number of Undercovers and Mr. Whites. Undercover may be 0 if at least one Mr. White is selected.
   - The app blocks setups with no impostor or where impostors start at or above half the group.
4. **Secret reveal** — each player taps their name, **press and hold** to see the word (releases hide it), then taps "Got it". A blank "Pass to *next player*" screen sits between players so nobody sees the last word by accident.
5. **Clue round** — app shows the speaking order. Random start, but **Mr. White never speaks first** (otherwise they have nothing to copy).
6. **Discussion & vote** — optional timer. Group agrees on who to eliminate; the eliminated player's role is revealed.
7. **Mr. White's last chance** — when eliminated, Mr. White types a guess. Matching is forgiving: ignores case, spaces, plural "s", and small typos.
8. **Win check** after every elimination:
   - Civilians win when all Undercovers and Mr. Whites are out.
   - Impostors win when only they and 1 Civilian remain.
   - Mr. White wins instantly with a correct guess.
9. **Results** — everyone's role and word, who won, "Play again" with the same players.

---

## Phase 2 — Improvements that make the game better

### Fairness & fun
- **No repeats** — remember used pairs on the phone; don't repeat until every pair in the chosen categories has been played.
- **Difficulty levels** — tag pairs Easy (clearly different, e.g. Cat/Elephant feel) → Hard (very close, e.g. Latte/Cappuccino). Pick per game.
- **Undercover doesn't know they're Undercover** — they only see a word, exactly like Civilians (classic rule; toggle in settings).
- **Mr. White guess hint (optional)** — show the word's category to Mr. White to help new players.
- **Tie votes** — revote between tied players only; if still tied, nobody is eliminated that round.

### Pass-phone voting options
- **Open vote** — group decides out loud, someone taps the name (fastest).
- **Secret vote** — phone goes around, each player votes privately, app reveals the result (stops people copying votes).

### Timers & flow
- Per-player clue timer (e.g. 20 s) and discussion timer (e.g. 2 min) with vibration when time is up.
- "Speaking now: Riya" big-text screen so everyone knows whose turn it is.
- Round counter and live "players left" display.

### Scores & stats
- Points across a session: Civilian win +2 each, Undercover win +10, Mr. White win +6 (or correct guess +6).
- Session leaderboard between rounds, plus "MVP" of the night.
- Per-player lifetime stats: games played, win % per role, Mr. White guesses hit.

### Custom content
- **Add your own pairs** (inside jokes, friend names, college stuff) in a "My Words" category.
- **Hide a pair** button if a pair is bad or confusing.
- Import/export your custom pairs as a file to share with friends.

### Polish
- Dark mode, big readable fonts, haptic feedback on reveal and elimination.
- Sounds: reveal, vote drum-roll, win/lose stingers (toggle off).
- Elimination animation with role card flip.
- Fully offline, no ads, no sign-in.

### Extra roles (optional toggles, later)
- **Lovers** — two random players are linked; if one is eliminated, the other goes too.
- **Mime** — this player can only give clues with gestures, no words.
- **Revenger** — when eliminated, picks one more player to eliminate.
- **Double Agent** — a Civilian who wins only if the Undercover wins.

---

## Phase 3 — Online rooms (each player on their own phone)

- Host creates a room → 4-letter code; friends join with the code or a shared link (Firebase Realtime Database + anonymous sign-in, free tier).
- Each player sees their own word on their own phone — no passing.
- Private voting on each phone, host taps "Reveal votes".
- Host controls: kick player, start next round, change settings.
- Reconnect if someone's app closes or the network drops.
- Same scoring, categories, and custom words as offline mode.

---

## Build order

1. Web project skeleton (Vite + React + TypeScript).
2. Load `word_pairs.json`, role assignment logic + unit tests.
3. Phase 1 screens end to end → first playable version.
4. Deploy to free hosting + PWA (home-screen install, offline).
5. Phase 2 improvements, highest value first: timers, secret vote, scores, custom words.
6. Phase 3 online rooms.

## Running it
```
npm install
npm run dev     # local dev server
npm test        # game-logic tests
npm run build   # production build in dist/
```
