# Gridora

Gridora is a browser-based Sudoku game with six variants, a custom puzzle solver, and printable worksheets. Games are generated with a unique solution and saved in your browser so you can return to them later.

[Play Gridora](https://gridora-sudoku.vercel.app)

## Puzzle variants

| Variant | Board | Rules |
| --- | --- | --- |
| Classic | 6×6 or 9×9 | Each digit appears once in every row, column, and box. |
| Diagonal | 9×9 | Both main diagonals must also contain each digit once. |
| Killer | 6×6 or 9×9 | Digits in each cage are distinct and add up to its total. |
| Samurai | Five overlapping 9×9 grids | Shared cells must satisfy both grids. |
| Arrow | 9×9 | The digit in each circle equals the sum along its arrow. |
| Thermo | 9×9 | Digits increase strictly from the bulb to the tip. |

Classic 6×6 boards use 2×3 boxes. The 9×9 boards use 3×3 boxes.

## Playing

Choose a variant from the navigation and select **mode** to change the difficulty. The levels are Easy, Medium, Hard, Expert, and Evil.

- Select a cell and enter a digit with the keyboard or keypad. Arrow keys move the selection.
- **Pencil** adds candidate marks. **Lightning** or `I` locks a digit for repeated entry.
- **Erase** clears an entry or pencil marks. **Undo** reverses the last board move.
- **Hint** fills a cell when a forcing move is available. Each puzzle has three hints.
- **Restart** resets the current puzzle. **New puzzle** replaces the saved board for the selected variant, size, and difficulty.
- Wrong entries count as mistakes. The round ends after three unless the mistake limit is off.

Settings control the timer, sound, highlights, remaining-digit counts, and mistake limit. Progress and scores are stored in the browser's local storage. Reopen the same variant, size, and difficulty to resume.

The trophy shows your best score and recent finishes. Scores depend on difficulty, mistakes, hints, and elapsed time when the timer is enabled at completion.

## Custom solver

Open **Solver** after **Thermo** in the navigation. Choose a puzzle type and, where available, a board size. Select cells and enter the given digits using the keypad or keyboard.

For Killer, Arrow, and Thermo, select the corresponding clue tool and choose the cells on the board. Enter each cage total or select the arrow or thermometer cells in order, then add the clue. Killer cages must cover the whole board.

Select **Solve puzzle** to display the completed board. The solver reports when clues conflict, when multiple solutions exist, or when its search cannot establish uniqueness. You can also paste a grid using the import control. The solver has no score or timer.

## Printing

Select **Print puzzle** on a game board. Choose a portrait A4 worksheet or two puzzles on one landscape A4 sheet. The second puzzle can use a different difficulty. Worksheets contain the original clues and omit your entries.

## Run locally

Use Node.js 22.18 or newer. The app runs TypeScript directly and has no runtime packages to install.

```sh
git clone https://github.com/alyyyyyanna/gridora.git
cd gridora
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Set the `PORT` environment variable to use another port.

| Command | Purpose |
| --- | --- |
| `npm start` | Start the local server. |
| `npm run dev` | Restart the server when server source changes. |
| `npm test` | Run the automated tests. |

On Windows, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script.

## How generation works

The generator fills a legal grid, then removes given digits while checking that exactly one solution remains. Variant clues stay visible. Difficulty bands are based on the number of given digits and are defined in [difficulty.ts](src/engine/difficulty.ts). A seed can reproduce a generated puzzle.

## Project structure

| Path | Purpose |
| --- | --- |
| [src/puzzles](src/puzzles) | Rules and generation for each variant |
| [src/engine](src/engine) | Solving, validation, hints, sessions, and saves |
| [src/server](src/server) | Local server and shared API request handling |
| [api/index.ts](api/index.ts) | Vercel entry point |
| [web](web) | Landing page, game board, solver, and printing |
| [tests](tests) | Automated rule, generation, session, and API tests |

The local server and Vercel function share the same request handler. Vercel routing is configured in [vercel.json](vercel.json).
