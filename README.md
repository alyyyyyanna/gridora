# Gridora

Gridora is a browser-based Sudoku game with six variants. Play a generated puzzle, leave it and resume later, or print its original clues as an A4 worksheet. The TypeScript generator checks that each puzzle has exactly one solution.

[Play Gridora](https://gridora-sudoku.vercel.app)

## Puzzle variants

| Variant | Board | Rule |
| --- | --- | --- |
| Classic | 6×6 or 9×9 | Use each digit once in every row, column, and box. |
| Diagonal | 9×9 | Both main diagonals must also contain each digit once. |
| Killer | 6×6 or 9×9 | Digits in each outlined cage add up to its total. Each digit can appear only once per cage. |
| Samurai | Five overlapping 9×9 grids | A digit in a shared box must satisfy both grids. |
| Arrow | 9×9 | The circled digit equals the sum of the digits along its arrow. |
| Thermo | 9×9 | Digits strictly increase from the bulb to the tip of each thermometer. |

## Playing

Choose a variant from the navigation and a difficulty from the **mode** menu. Select an empty cell, then type a digit or use the on-screen keypad.

- **Pencil** toggles candidate marks. **Lightning** (the bolt icon or the `I` key) lets you choose a digit once and tap several cells to enter it. The two tools work together.
- **Hint** fills one cell when the solver finds a move. Each puzzle allows three hints. **Undo** reverses the last move.
- **Saved games** stay in the current browser profile. Reopen the same variant, size, and difficulty to resume. The trophy shows your best score and recent wins for that combination.
- **Print** opens the browser’s printer options after you choose a layout. Full A4 prints the current puzzle in portrait. Half A4 pairs it with a fresh puzzle of the same variant and size on one landscape sheet. You can choose the second puzzle’s difficulty.

## Run locally

Use Node.js 24 or newer to run the TypeScript source directly. The project uses Node’s built-in modules and has no package dependencies to install.

```sh
git clone https://github.com/alyyyyyanna/gridora.git
cd gridora
npm start
```

Open [Gridora on localhost](http://localhost:4173). To use a different port, set the `PORT` environment variable before starting the server.

| Command | Purpose |
| --- | --- |
| `npm start` | Start the local server. |
| `npm run dev` | Restart the server automatically when its source changes. |
| `npm test` | Run the automated tests, including variant rules, puzzle uniqueness, and saved sessions. |

On Windows PowerShell, use `npm.cmd start`, `npm.cmd run dev`, or `npm.cmd test` if script execution is restricted.

## How puzzles are generated

Gridora builds a completed grid that satisfies the selected variant, then tries removing digits one at a time. After each removal, the solver counts possible completions. The generator keeps the change only when exactly one solution remains. Each difficulty has a target range for the number of starting digits.

The generator and solver live in [src/engine](src/engine) and [src/generate.ts](src/generate.ts). The [variant implementations](src/puzzles) define the additional constraints. The [web interface](web) handles input, browser saves, and printing. Both the local server and the [Vercel entry point](api/index.ts) use the same [request handler](src/server/app.ts).
