# Gridora

Gridora is a sudoku site for more than one ruleset. The rules engine makes a legal puzzle, checks it, and plays it. Sign-in is a local screen on top of that. The puzzle board, leaderboard, and printing are not built yet.

The playable types are Classic 6×6, Classic 9×9, Diagonal 9×9, Killer 6×6, Killer 9×9, Samurai, Arrow 9×9, and Thermo 9×9. Killer is the sums puzzle. It is not a second ruleset.

## Language

The engine is TypeScript, run as plain ESM on Node 22 or newer. Node strips the types, so there is no compile step and no package install. A later interface can import `src/index.ts` directly. Puzzle objects and session objects are plain data, so a save file, a print job, or a score submission can wrap them later without changing the rules.

## House rules

- **Classic.** Each row, column, and box contains every digit once. 6×6 boxes are 2 rows by 3 columns. 9×9 boxes are 3×3.
- **Diagonal.** Classic 9×9, and both main diagonals also contain 1–9 once.
- **Killer (Sums).** Classic rules, plus cages. Digits in a cage do not repeat and add up to the cage total. The total is always shown.
- **Samurai.** Five 9×9 grids. The corner grids each share one 3×3 box with the center. A shared cell is one digit and has to satisfy both grids. The figure has 369 cells.
- **Arrow.** Classic 9×9. The digit in the circle is the sum of the digits on the arrow. The circle is not part of that sum. A shaft is two or three cells. Shaft digits may repeat when the houses allow it.
- **Thermo.** Classic 9×9. Digits strictly increase from the bulb to the tip.

## How a puzzle is made

1. Fill a complete grid that already obeys that variant. Samurai fills the center first, then each corner with the shared box locked.
2. For Killer, partition that filled grid into connected cages of two cells, plus one triple on 9×9, and store each sum.
3. For Arrow and Thermo, keep only shapes whose digits already satisfy the clue. Each puzzle gets at least six of them, and they do not share cells.
4. Delete given digits one at a time. A deletion stays only when the solver can still see exactly one completion.
5. Stop inside the given-count band for the requested difficulty. If a layout cannot reach that band, start over from a new filled grid. The seed controls the whole retry sequence, so the same seed rebuilds the same puzzle.

The stored solution is the grid from step 1. The player is not shown it.

## Difficulty

Difficulty is the number of given digits. More givens is easier. Cage totals, arrows, and thermometers stay on the board at every level. The bands live in `src/engine/difficulty.ts`.

| Puzzle | Easy | Medium | Hard | Expert | Extreme |
| --- | --- | --- | --- | --- | --- |
| Classic 6×6 | 20–24 | 16–19 | 13–15 | 11–12 | 9–10 |
| Classic 9×9 | 42–50 | 34–41 | 29–33 | 25–28 | 22–24 |
| Diagonal 9×9 | 36–46 | 30–35 | 25–29 | 21–24 | 17–20 |
| Killer 6×6 | 8–12 | 5–7 | 3–4 | 1–2 | 0 |
| Killer 9×9 | 12–18 | 7–11 | 4–6 | 1–3 | 0 |
| Arrow 9×9 | 34–44 | 28–33 | 23–27 | 18–22 | 14–17 |
| Thermo 9×9 | 34–44 | 28–33 | 23–27 | 18–22 | 14–17 |
| Samurai | 210–250 | 175–209 | 145–174 | 120–144 | 100–119 |

## Play flow

`generatePuzzle` returns a puzzle. `createSession` starts a run with the timer already going, mistakes at 0, and pencil mode off.

- The number pad follows the current mode. `input` writes a digit, or toggles a pencil mark when pencil mode is on.
- A normal digit that does not match the stored solution adds one mistake and stays on the board until deleted.
- Pencil marks do not add mistakes. They are cleared when a digit is entered.
- Delete clears the digit. On an empty cell it clears pencil marks. Givens cannot be edited.
- Arrow keys move the selection. On Samurai they skip empty holes.
- Pause freezes the timer and ignores entries. Resume continues it.
- The run is won when every cell matches the solution. The timer stops.
- `mistakeLimit` is optional. Leave it unset and the counter never ends the run. A positive limit stops the run at that many mistakes.
- Undo and redo step through digits, pencil marks, and deletes. They do not change the mistake count.
- `saveSession` writes one JSON blob. `loadSession` restores the board, the timer, and the undo stack.
- `selectionMarks` lists the selected cell's houses, the other cells in those houses, matching digits, and conflicts. `digitStock` counts how many of each digit are still missing.
- `nextHint` returns the next naked single, hidden single, or forcing cage, arrow, or thermo step.
- `puzzleCode` is the share string. `dailyRequest` turns a UTC date into one seed. `listPack` is two fixed seeds for every variant and level.

`validateComplete` checks a filled board against the rules. `conflictCells` reports duplicates and finished clues that no longer add up, which is what a later board can highlight. `cellLabel` is the 1-based text for a screen reader.

## Layout of the code

```text
src/index.ts                 public entry
src/generate.ts              chooses a variant and retries until one puzzle survives
src/catalog.ts               names, sizes, and rule text
src/puzzles/classic.ts
src/puzzles/diagonal.ts
src/puzzles/killer.ts
src/puzzles/samurai.ts
src/puzzles/arrow.ts
src/puzzles/thermo.ts
src/engine/solver.ts         propagation and search
src/engine/fill.ts           complete grid first
src/engine/carve.ts          remove givens, keep one solution
src/engine/session.ts        timer, mistakes, pencil, delete, undo, movement
src/engine/marks.ts          selection highlights and remaining digits
src/engine/hint.ts           next forcing step
src/engine/save.ts           save and resume JSON
src/engine/share.ts          share codes and the daily seed
src/pack.ts                  fixed seeds for every level
src/engine/validate.ts       make and break checks
src/future/extensions.ts     account, leaderboard, and print types only
src/accounts/service.ts      local accounts and sessions
src/server/app.ts            sign-in routes
src/server/pages.ts          auth, play, terms, and privacy pages
src/server/main.ts           starts the site
web/                         sign-in styles and corner grids
```

## Sign-in

`npm start` serves the site at http://127.0.0.1:4173.

- Email creates an account or signs back into that address. There is no password and no mail is sent.
- Continue with Google stores the same kind of account. The app does not call Google.
- Play without signing up opens a guest session and lands on `/play`.
- Accounts and sessions live in `data/auth.json` on the machine running the server. That folder is not committed.

## Left for later

Leaderboard and printing are still types only in `src/future/extensions.ts`. The puzzle board is not on the sign-in screen. Hints stop at singles and at cage, arrow, and thermo eliminations that force one digit. Harder chains, such as pairs and wings, are not named yet.

## Checks

`npm test` builds every packed puzzle, confirms the solution follows that variant, changes a digit and confirms the board is rejected, and confirms the givens have one solution. It also covers the timer, pencil marks, delete, undo, save and resume, hints, share codes, the daily seed, and Samurai movement across a hole.

## Decisions worth correcting

- 6×6 boxes are 2×3, which is the usual published shape. A 3×2 box set would be a different puzzle.
- Arrow shafts are two or three cells, because a bulb is at most 9.
- A wrong digit stays visible and counts as a mistake against the stored solution.
- The mistake cap is off unless a caller sets one.
