# Gridora

Gridora is a browser Sudoku game with six variants. Each puzzle is generated so it has exactly one solution. You can leave a game and resume it later, and you can print the original clues as an A4 worksheet.

[Play Gridora](https://gridora-sudoku.vercel.app)

The home page is a short introduction. Choosing a variant opens the board.

The **Solver** tab accepts custom puzzles. Choose a type and size, enter digits on the board, and select **Solve puzzle**. Killer, Arrow, and Thermo clues can be drawn with the clue tools. The solver reports conflicting clues and multiple solutions.

## Puzzle variants

| Variant | Board | Extra rule |
| --- | --- | --- |
| Classic | 6×6 or 9×9 | Each digit once in every row, column, and box. A 6×6 box is 2 rows by 3 columns. A 9×9 box is 3×3. |
| Diagonal | 9×9 | Both main diagonals also contain each digit once. |
| Killer | 6×6 or 9×9 | Digits in a cage are all different and add up to the printed total. Cage totals stay on the board at every difficulty. |
| Samurai | Five overlapping 9×9 grids | Each corner grid shares its inner 3×3 box with the center. A shared cell is one digit and must satisfy both grids. |
| Arrow | 9×9 | The circled digit equals the sum of the digits along its arrow. The circle is not part of that sum. |
| Thermo | 9×9 | Digits strictly increase from the bulb to the tip of each thermometer. |

## Playing

Pick a variant from the navigation, then a difficulty from **mode**. The levels are Easy, Medium, Hard, Expert, and Evil. Select an empty cell and type a digit, or use the on-screen keypad. The small number on a key is how many of that digit are still missing. Arrow keys move the selection. On Samurai they skip the empty gaps between grids.

- **Pencil** writes candidate marks. Marks do not count as mistakes.
- **Lightning** (the bolt, or `I`) locks one digit so you can tap several cells. With Pencil on, each tap adds or removes that mark.
- **Erase** clears your digit or marks. Given clues stay.
- **Undo** steps back one move, including a mistake.
- **Hint** fills one cell when the solver finds a forcing move. Each puzzle allows three hints. If no move is found, the hint is kept.
- **Restart** clears your entries on the same puzzle. **New puzzle** replaces the saved board for that variant, size, and difficulty.
- A wrong digit turns red and counts as a mistake. The round ends at three mistakes unless **Mistake limit** is off in Settings.
- The timer counts up and has no limit. Settings can hide it, turn sound on or off, and toggle house and matching-digit highlights.

Progress stays in this browser under `localStorage`. Reopen the same variant, size, and difficulty to resume. The trophy shows the best score and recent finishes for that combination.

A finished puzzle starts from a base that depends on difficulty (1,000 Easy through 8,000 Evil). The result subtracts 120 points per mistake, 180 per hint, and 8 points per second while the timer is visible. The score cannot go below zero.

**Print** asks for a layout, then opens the browser print dialog. Full A4 prints the current puzzle in portrait. Half A4 pairs it with a second puzzle of the same variant and size on one landscape sheet. The second puzzle can use a different difficulty. Worksheets show the original clues, not your entries.

## Run locally

Node.js 22.18 or newer runs the TypeScript directly. There is no compile step and nothing to install.

```sh
git clone https://github.com/alyyyyyanna/gridora.git
cd gridora
npm start
```

Open http://127.0.0.1:4173. Set `PORT` before starting if you want another port.

| Command | Purpose |
| --- | --- |
| `npm start` | Start the local server. |
| `npm run dev` | Restart the server when server source changes. |
| `npm test` | Run the tests: variant rules, unique solutions, and play sessions. |

On Windows PowerShell, use `npm.cmd start`, `npm.cmd run dev`, or `npm.cmd test` if script execution is restricted.

The same request handler serves the local site and the [Vercel function](api/index.ts).

## How a puzzle is made

Difficulty is the number of given digits. Fewer givens is harder. Cage totals, arrows, and thermometers stay visible at every level. The ranges live in [src/engine/difficulty.ts](src/engine/difficulty.ts).

| Puzzle | Easy | Medium | Hard | Expert | Evil |
| --- | --- | --- | --- | --- | --- |
| Classic 6×6 | 20–24 | 16–19 | 13–15 | 11–12 | 9–10 |
| Classic 9×9 | 42–50 | 34–41 | 29–33 | 25–28 | 22–24 |
| Diagonal 9×9 | 36–46 | 30–35 | 25–29 | 21–24 | 17–20 |
| Killer 6×6 | 8–12 | 5–7 | 3–4 | 1–2 | 0 |
| Killer 9×9 | 12–18 | 7–11 | 4–6 | 1–3 | 0 |
| Arrow 9×9 | 34–44 | 28–33 | 23–27 | 18–22 | 14–17 |
| Thermo 9×9 | 34–44 | 28–33 | 23–27 | 18–22 | 14–17 |
| Samurai | 210–250 | 175–209 | 145–174 | 120–144 | 100–119 |

The generator fills a complete legal grid, then removes digits one at a time. A removal stays only when the solver still sees exactly one completion. The same seed rebuilds the same puzzle. [src/generate.ts](src/generate.ts) chooses the variant and retries. [src/puzzles](src/puzzles) holds each extra constraint. [src/engine](src/engine) holds the solver, the carving step, hints, and the play session.

## Layout

```text
src/index.ts        public engine entry
src/generate.ts     variant choice and retries
src/catalog.ts      names, sizes, and rule text
src/puzzles/        Classic, Diagonal, Killer, Samurai, Arrow, Thermo
src/engine/         solver, fill, carve, session, hints, save
src/server/         local server and shared request handler
api/index.ts        Vercel entry, same handler
web/                landing page, board, print, and browser saves
tests/              rules, generation, and sessions
```
