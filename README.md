# Chick vs. Frog

A turn-based cartoon throwing game. Open `index.html` in a browser; there is nothing to install or build.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Aim and throw | Point, hold to charge, let go. Or ↑ ↓ to aim and hold Space | Press and hold the battlefield, let go |
| Walk | ← → or A D | Arrow buttons |
| Hop, and panic hop while under fire | W, or Space while something is flying at you | Hop button |
| Pick an item | Click, or 1 to 5 | Tap |
| Cancel a charge | Esc or right-click | |

## Where things live

| File | What it holds |
| --- | --- |
| `js/weapons.js` | Damage, splash, weight and descriptions of everything you can throw |
| `js/talk.js` | Jokes: speech bubbles, commentary, endings |
| `js/art.js` | Drawings of the fighters and items |
| `js/stages.js` | The four battlefields, with their gravity, wind and walls |
| `js/audio.js` | Sound effects and music, all synthesised |
| `js/game.js` | Turns, physics, the computer player, input |

To add an item, give it an entry in `weapons.js` and a drawing with the same id in `ITEM` in `art.js`. It joins the random draw by itself. Difficulty is the `LEVELS` line near the top of `game.js`.

The fonts come from Google Fonts. Offline, the game still runs with system fonts.
