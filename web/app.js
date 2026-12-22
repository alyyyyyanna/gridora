import { cornerOf, shapeElements } from './puzzle-shapes.js'
import { openPrintOptions } from './print.js'
import { emptyProgress, forgetResult, loadMemory, logMove, recordResult, saveMemory, scoreFor } from './memory.js'
import { setSound } from './sound.js'
import { renderSolver } from './solver-ui.js'

const MODES = [
  ['easy', 'Easy'],
  ['medium', 'Medium'],
  ['hard', 'Hard'],
  ['expert', 'Expert'],
  ['extreme', 'Evil'],
]

const VARIANTS = {
  classic: { name: 'Classic', sizes: [6, 9], rule: 'Each row, column, and box contains every digit once.' },
  diagonal: { name: 'Diagonal', sizes: [9], rule: 'Classic 9×9, and both main diagonals also contain each digit once.' },
  killer: { name: 'Killer', sizes: [6, 9], rule: 'Classic rules, plus cages. Digits in a cage do not repeat and add up to the cage total.' },
  samurai: { name: 'Samurai', sizes: [9], rule: 'Five 9×9 grids. Each corner grid shares one box with the center.' },
  arrow: { name: 'Arrow', sizes: [9], rule: 'The digit in the circle is the sum of the digits along the arrow.' },
  thermo: { name: 'Thermo', sizes: [9], rule: 'Digits strictly increase from the bulb to the tip.' },
}

const ICONS = {
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 8V3h11v5M6.5 18H2.8V8h18.4v10h-3.7"/><rect x="6.5" y="14.5" width="11" height="7" rx=".8"/><circle cx="6" cy="11" r=".8" fill="currentColor" stroke="none"/></svg>',
  lightning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M14.6 2 5 13.4h6.1L9.5 22 19 10.3h-6z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 2.8h3.6l.5 2.2a6.2 6.2 0 0 1 1.7.9l2-1.1 2.5 2.5-1.1 2c.4.5.7 1.1.9 1.7l2.2.5v3.6l-2.2.5a6.2 6.2 0 0 1-.9 1.7l1.1 2-2.5 2.5-2-1.1a6.2 6.2 0 0 1-1.7.9l-.5 2.2h-3.6l-.5-2.2a6.2 6.2 0 0 1-1.7-.9l-2 1.1-2.5-2.5 1.1-2a6.2 6.2 0 0 1-.9-1.7l-2.2-.5V9.5l2.2-.5c.2-.6.5-1.2.9-1.7l-1.1-2 2.5-2.5 2 1.1c.5-.4 1.1-.7 1.7-.9l.5-2.2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.2 3.8 20.2 9.8 8.6 21.2 3.2 21.6 3.6 16.2 14.2 3.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12.6 5.4 18.6 11.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.6 16.2 8.6 21.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  erase: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.4 4.2 20.2 10 11.2 19H6.2L3.6 16.4 12.6 7.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.2 14.2 14.2 9.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 21.2h16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 7.2H4.4V3.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.8 7a7.4 7.4 0 1 1-1.2 6.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  hint: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4v1.5M4.8 6.2l1.1 1.1M19.2 6.2l-1.1 1.1M3.4 12.2h1.6M19 12.2h1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8.4 14.2a4.4 4.4 0 1 1 7.2 0c-.5.7-1.1 1.2-1.2 2.3H9.6c-.1-1.1-.7-1.6-1.2-2.3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.6 18.2h4.8M10.2 20.6h3.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  restart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.4 12a7.4 7.4 0 1 1-2.1-5.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M19.6 3.6v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.6h8v6.2a4 4 0 0 1-8 0V3.6z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 6.2H5.2a2.6 2.6 0 0 0 2.6 3.4M16 6.2h2.8a2.6 2.6 0 0 1-2.6 3.4M12 13.8v2.4M9.2 20.4h5.6M10.2 16.2h3.6v4.2h-3.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="6.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 9.6V13l2.4 1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.6 4.6a7.6 7.6 0 0 1 3.2 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M18.2 4.2v2.6h-2.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  miss: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8.8 8.8 15.2 15.2M15.2 8.8 8.8 15.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
}

const COLORS = [
  ['blue', '#d7e8f8'],
  ['sage', '#d7ead9'],
  ['lilac', '#e6dff6'],
  ['sand', '#f4e7cb'],
  ['rose', '#f8dbe2'],
  ['slate', '#d9e0e8'],
  ['mint', '#d4f0ea'],
  ['amber', '#f8e4c4'],
]

const memory = loadMemory()
const view = document.querySelector('#view')
let game = null
let busy = false
let asking = false
let generation = 0

applyChrome()
setSound(memory.settings.sound)
render()
window.setInterval(paintTimer, 250)
window.addEventListener('pagehide', () => { if (game) commit() })
window.addEventListener('pageshow', (event) => {
  if (event.persisted && game?.status === 'playing') game.anchor = Date.now()
})
document.querySelector('.top-actions').addEventListener('click', (event) => {
  const button = event.target.closest('[data-theme-set]')
  if (!button) return
  memory.theme = button.dataset.themeSet
  saveMemory(memory)
  applyChrome()
})
const howtoDialog = document.querySelector('#howto')
document.querySelector('.howto-open').addEventListener('click', () => {
  const name = pageName().slice(1)
  howtoDialog.innerHTML = name === 'solver'
    ? `<div class="howto-head"><h1>Using the solver</h1><button class="text-btn" type="button" data-close-howto>Close</button></div>
      <p>Choose the puzzle type and size, then select cells and enter digits with the keypad or keyboard. For Killer, Arrow, and Thermo, use the clue tool to select cells on the board and add each clue.</p>
      <p>Select Solve puzzle to see a completed grid. The solver will tell you if there are multiple solutions or if the clues conflict.</p>`
    : howtoHtml(VARIANTS[name] ? name : null)
  howtoDialog.showModal()
})
howtoDialog.addEventListener('click', (event) => {
  if (event.target === howtoDialog || event.target.closest('[data-close-howto]')) howtoDialog.close()
})
document.querySelector('.nav').addEventListener('click', (event) => {
  const link = event.target.closest('[data-board-size]')
  if (!link) return
  event.preventDefault()
  const variant = link.getAttribute('href').slice(1)
  const size = Number(link.dataset.boardSize)
  memory.choices[variant] = { ...choice(variant), size }
  saveMemory(memory)
  const menu = link.closest('details')
  if (menu) menu.open = false
  applyChrome()
  if (pageName() === `/${variant}`) render()
  else location.assign(`/${variant}`)
})
document.querySelector('.nav').addEventListener('toggle', (event) => {
  const opened = event.target
  if (!opened.open) return
  for (const menu of document.querySelectorAll('.nav details')) {
    if (menu !== opened) menu.open = false
  }
}, true)
document.addEventListener('keydown', onKey)
document.addEventListener('click', onClick)

function pageName() {
  const path = location.pathname.length > 1 && location.pathname.endsWith('/')
    ? location.pathname.slice(0, -1)
    : location.pathname
  return path || '/'
}

function applyChrome() {
  document.documentElement.dataset.theme = memory.theme === 'dark' ? 'dark' : 'light'
  document.documentElement.dataset.color = memory.color || 'blue'
  const active = memory.theme === 'dark' ? 'dark' : 'light'
  for (const button of document.querySelectorAll('[data-theme-set]')) {
    button.setAttribute('aria-pressed', button.dataset.themeSet === active ? 'true' : 'false')
  }
  const path = pageName()
  for (const link of document.querySelectorAll('.nav a, .brand')) {
    if (link.dataset.boardSize) continue
    const on = link.getAttribute('href') === path
    if (on) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  for (const summary of document.querySelectorAll('.size-nav summary')) {
    const href = summary.parentElement.querySelector('[data-board-size]')?.getAttribute('href')
    if (href === path) summary.setAttribute('aria-current', 'page')
    else summary.removeAttribute('aria-current')
  }
  const typeName = document.querySelector('.type-nav-name')
  const typeSize = document.querySelector('.type-nav-size')
  const info = VARIANTS[path.slice(1)]
  if (typeName && typeSize) {
    if (info) {
      const picked = choice(path.slice(1))
      typeName.textContent = info.name
      typeSize.textContent = info.sizes.length > 1 ? `${picked.size}×${picked.size}` : ''
    } else {
      typeName.textContent = 'Puzzles'
      typeSize.textContent = ''
    }
  }
  for (const link of document.querySelectorAll('[data-board-size]')) {
    const variant = link.getAttribute('href').slice(1)
    link.setAttribute('aria-pressed', Number(link.dataset.boardSize) === choice(variant).size ? 'true' : 'false')
  }
}

function render() {
  const path = pageName()
  document.title = path === '/' ? 'Gridora' : `${titleFor(path)} · Gridora`
  if (path === '/') renderHome()
  else if (path === '/solver') renderSolver(view)
  else if (VARIANTS[path.slice(1)]) renderGame(path.slice(1))
  else if (path === '/settings') renderSettings()
  else if (path === '/help') renderHelp()
  else if (path === '/how-to-play') renderHowTo()
  else if (path === '/about') renderAbout()
  else renderPlain('Page not found', 'That page is not part of Gridora.')
}

function titleFor(path) {
  if (path === '/solver') return 'Sudoku Solver'
  if (path === '/settings') return 'Settings'
  if (path === '/help') return 'Help'
  if (path === '/how-to-play') return 'How to play'
  if (path === '/about') return 'About'
  return VARIANTS[path.slice(1)]?.name ?? 'Gridora'
}

function renderHowTo() {
  game = null
  view.innerHTML = `<section class="sheet">
    <h1>How to play</h1>
    ${howtoBody(null)}
  </section>`
}

function howtoHtml(variant) {
  const title = variant ? `How to play ${VARIANTS[variant].name}` : 'How to play'
  return `<div class="howto-head"><h1>${title}</h1><button class="text-btn" type="button" data-close-howto>Close</button></div>
    ${howtoBody(variant)}`
}

function howtoBody(variant) {
  const lessons = variant ? lesson(variant) : Object.keys(VARIANTS).map(lesson).join('')
  return `<h2>The buttons</h2>
    <ul class="control-list">
      ${control('mode', 'Mode', 'The word mode.')}
      ${control('trophy', 'Score', ICONS.trophy)}
      ${control('clock', 'Timer', ICONS.clock)}
      ${control('miss', 'Mistakes', ICONS.miss)}
      ${control('gear', 'Settings', ICONS.gear)}
      ${control('pencil', 'Pencil', ICONS.pencil)}
      ${control('lightning', 'Lightning', ICONS.lightning)}
      ${control('erase', 'Erase', ICONS.erase)}
      ${control('undo', 'Undo', ICONS.undo)}
      ${control('hint', 'Hint', ICONS.hint)}
      ${control('print', 'Print', ICONS.print)}
      ${control('restart', 'Restart', ICONS.restart)}
    </ul>
    <h2>What they do</h2>
    <ul>
      <li><strong>Mode</strong> chooses Easy, Medium, Hard, Expert, or Evil, and starts a new puzzle. Board size is not in this menu.</li>
      <li><strong>Score</strong> is the best finish for this type and difficulty. Open it to see recent finished games.</li>
      <li><strong>Timer</strong> counts up from 00:00. It can be hidden in Settings. There is no time limit.</li>
      <li><strong>Mistakes</strong> start at 0/3. A wrong digit turns red and adds one. Three mistakes end the round, unless the limit is turned off.</li>
      <li><strong>Keypad</strong> fills the selected cell. The small number is how many of that digit are left. A digit with none left cannot be entered.</li>
      <li><strong>Settings</strong> holds sound, the timer, the mistake limit, highlights, and delete progress.</li>
      <li><strong>Pencil</strong> writes a small candidate instead of a final digit.</li>
      <li><strong>Lightning</strong> locks a digit for repeated entry. Select the bolt or press <kbd>I</kbd>, choose a digit, then tap each cell where you want it. With Pencil on, each tap adds or removes that pencil mark. Choose another digit to switch, or turn Lightning off to return to normal entry.</li>
      <li><strong>Erase</strong> clears your digit or pencil marks. Given numbers stay.</li>
      <li><strong>Undo</strong> steps back one move, including a mistake.</li>
      <li><strong>Hint</strong> fills one cell. You get three hints.</li>
      <li><strong>Print</strong> opens worksheet options. Choose one puzzle on portrait A4 or two half-page puzzles on landscape A4. The worksheet uses the original clues. Choose Print to select a printer or save a PDF in your browser.</li>
      <li><strong>Restart</strong> clears this puzzle and starts it again. The timer, mistakes, and hints go back to zero. The puzzle stays the same.</li>
    </ul>
    <h2>Game play</h2>
    ${lessons}`
}

function control(id, label, icon) {
  const mark = id === 'mode' ? '<strong>mode</strong>' : icon
  return `<li>${mark}<span>${label}</span></li>`
}

function lesson(variant) {
  const info = VARIANTS[variant]
  return `<section><h2>${info.name}</h2>${demoFor(variant)}<p>${info.rule}</p><p>${playSteps(variant)}</p></section>`
}

function demoFor(variant) {
  if (variant === 'classic') {
    return `<div class="demo" style="grid-template-columns:repeat(3,1fr)" aria-hidden="true"><span class="given">5</span><span></span><span>3</span><span></span><span class="given">1</span><span></span><span>4</span><span></span><span class="given">2</span></div>`
  }
  if (variant === 'diagonal') {
    return `<div class="demo demo-x" style="grid-template-columns:repeat(3,1fr)" aria-hidden="true"><span class="given">2</span><span></span><span>4</span><span></span><span class="given">5</span><span></span><span>7</span><span></span><span class="given">8</span></div>`
  }
  if (variant === 'killer') {
    return `<div class="demo demo-cage" style="grid-template-columns:repeat(2,1fr)" aria-hidden="true"><span class="given">2</span><span>6</span><span>1</span><span class="given">3</span></div>`
  }
  if (variant === 'samurai') {
    return `<div class="demo-samurai" aria-hidden="true"><span class="on"></span><span></span><span class="on"></span><span></span><span class="on"></span><span></span><span class="on"></span><span></span><span class="on"></span></div>`
  }
  if (variant === 'arrow') {
    return `<div class="demo-line" aria-hidden="true"><span class="circle given">4</span><span class="shaft">→</span><span>1</span><span class="shaft">→</span><span>3</span></div>`
  }
  return `<div class="demo-line" aria-hidden="true"><span class="bulb given">2</span><span class="shaft">—</span><span>5</span><span class="shaft">—</span><span>8</span></div>`
}

function playSteps(variant) {
  const shared = 'Select a cell, then type or use the keypad. Blue numbers are given and stay. A correct digit you enter stays in the normal ink so it can still be erased.'
  if (variant === 'classic') return `${shared} On 9×9, each row, column, and 3×3 box uses 1–9 once. On 6×6, each row, column, and 2×3 box uses 1–6 once. Choose the size from the Classic menu.`
  if (variant === 'diagonal') return `${shared} Both dashed diagonals also use 1–9 once. The dashes sit behind the digits.`
  if (variant === 'killer') return `${shared} A dashed cage shows its total in the corner. Digits in that cage add up to the total and do not repeat. Classic and Killer both offer 6×6 and 9×9 from their menu.`
  if (variant === 'samurai') return `${shared} Solve the five grids together. A corner grid and the center grid share one 3×3 box, so those cells belong to both.`
  if (variant === 'arrow') return `${shared} The circled digit equals the sum of the digits along its arrow.`
  return `${shared} From the round bulb toward the tip, each digit is greater than the one before it.`
}

function renderHome() {
  game = null
  view.innerHTML = `<section class="home"><p>Gridora is a home for sudoku and a few of its variants.</p></section>`
}

function renderPlain(heading, text) {
  game = null
  view.innerHTML = `<section class="sheet"><h1>${heading}</h1><p>${text}</p></section>`
}

function renderAbout() {
  game = null
  view.innerHTML = `<section class="sheet">
    <h1>About Gridora</h1>
    <p>Gridora is a place to play sudoku and explore how a single rule can change the way you solve a grid.</p>
    <p>Start with Classic, where each digit appears once in every row, column, and box. Diagonal extends that rule to both main diagonals. Killer and Arrow use sums as clues, while Thermo asks you to arrange digits in increasing order along a thermometer. In Samurai, five grids overlap, so a digit you place in a shared box helps solve two grids at once.</p>
    <h2>How Gridora makes a puzzle</h2>
    <p>Gridora starts with a completed grid and removes digits one at a time. After each removal, it checks whether the puzzle still has exactly one solution. If a second solution becomes possible, it puts the digit back.</p>
    <a href="/classic">Play Classic sudoku</a>
  </section>`
}

function renderHelp() {
  game = null
  view.innerHTML = `<section class="sheet">
    <h1>Help</h1>
    <h2>How many hints can I use?</h2>
    <p>You have three hints per puzzle. Select <strong>Hint</strong> to fill one cell. If Gridora cannot find a move, you keep the hint.</p>
    <h2>What counts as a mistake?</h2>
    <p>A wrong digit turns red and adds one mistake. Pencil marks let you try possible digits without adding mistakes. Use <strong>Undo</strong> immediately after a wrong entry to reverse both the entry and the mistake.</p>
    <h2>Why did my round end after three mistakes?</h2>
    <p>The third mistake ends the round when <strong>Mistake limit</strong> is on. Turn it off in <a href="/settings">Settings</a> to keep playing past three mistakes.</p>
    <h2>How is my score calculated?</h2>
    <p>Your difficulty sets the starting score. When you solve the puzzle, Gridora deducts 120 points per mistake and 180 per hint used. If the timer is on when you finish, it also deducts 8 points per second. The lowest score is zero.</p>
    <h2>Where can I see my best score?</h2>
    <p>Select the trophy beside the board to see your best score and recent wins for that puzzle type, board size, and difficulty.</p>
    <h2>How do I resume a saved game?</h2>
    <p>Gridora saves your moves automatically in this browser. On the same device and browser profile, reopen the same puzzle type, size, and difficulty to pick up where you left off. Clearing Gridora’s site data removes those saves.</p>
    <h2>What happens if I restart or choose a new puzzle?</h2>
    <p><strong>Restart</strong> keeps the same puzzle and clears your entries and pencil marks. The timer and mistake count return to zero, and all three hints are available again. <strong>Mode → New puzzle</strong> replaces the saved board for the current type, size, and difficulty.</p>
  </section>`
}

function choice(variant) {
  const info = VARIANTS[variant]
  const saved = memory.choices[variant] ?? {}
  const size = info.sizes.includes(saved.size) ? saved.size : info.sizes.includes(9) ? 9 : info.sizes[0]
  const difficulty = MODES.some(([id]) => id === saved.difficulty) ? saved.difficulty : 'easy'
  return { size, difficulty }
}

function renderGame(variant) {
  const request = ++generation
  const picked = choice(variant)
  memory.choices[variant] = picked
  const info = VARIANTS[variant]
  const key = `${variant}-${picked.size}-${picked.difficulty}`
  const saved = memory.saved[key]
  if (saved?.puzzle) {
    game = saved
    if (game.status === 'playing') game.anchor = Date.now()
    view.innerHTML = gameShell(variant, info, picked, boardHtml())
    return
  }
  game = null
  view.innerHTML = gameShell(variant, info, picked, `<p class="note">Making a puzzle…</p>`)
  void freshGame(variant, picked.size, picked.difficulty, request)
}

function gameShell(variant, info, picked, stage) {
  const span = gridSpan(variant, picked)
  return `<section class="play" data-variant="${variant}">
    <div class="table">
      <aside class="stats">
        ${modeControl(variant, info, picked)}
        <button class="stat" type="button" data-action="trophy" aria-label="Highest score">${ICONS.trophy}<span id="score">${formatScore(bestScore())}</span></button>
        <p class="stat">${ICONS.clock}<span id="timer">${timerText()}</span></p>
        <p class="stat">${ICONS.miss}<span id="mistakes">${mistakeText()}</span></p>
      </aside>
      <div class="stage" id="stage" style="--cols:${span.cols};--rows:${span.rows}">${stage}</div>
      <div class="tools">
        <a class="tool" href="/settings" aria-label="Settings">${ICONS.gear}</a>
        <button class="tool" type="button" data-action="pencil" aria-pressed="${game?.pencil ? 'true' : 'false'}" aria-label="Pencil">${ICONS.pencil}</button>
        <button class="tool" type="button" data-action="lightning" aria-pressed="${!!game?.lightning}" aria-label="Lightning" aria-keyshortcuts="I" title="Lightning (I)">${ICONS.lightning}</button>
        <button class="tool" type="button" data-action="erase" aria-label="Erase">${ICONS.erase}</button>
        <button class="tool" type="button" data-action="undo" aria-label="Undo">${ICONS.undo}</button>
        <button class="tool" type="button" data-action="hint" aria-label="Hint">${hintLabel()}</button>
        <button class="tool" type="button" data-action="print" aria-label="Print puzzle" title="Print puzzle" ${game ? '' : 'disabled'}>${ICONS.print}</button>
        <button class="tool" type="button" data-action="restart" aria-label="Restart puzzle">${ICONS.restart}</button>
      </div>
    </div>
  </section>`
}

function gridSpan(variant, picked) {
  if (game?.puzzle) return { cols: game.puzzle.cols, rows: game.puzzle.rows }
  if (variant === 'samurai') return { cols: 21, rows: 21 }
  return { cols: picked.size, rows: picked.size }
}

function modeControl(_variant, _info, picked) {
  const modes = MODES.map(([id, label]) => `<button type="button" data-mode="${id}" aria-pressed="${picked.difficulty === id ? 'true' : 'false'}">${label}</button>`).join('')
  return `<details class="mode-pick"><summary>mode</summary><div class="mode-menu">${modes}<button type="button" data-action="new">New puzzle</button></div></details>`
}

function bestScore() {
  if (!game) return 0
  return memory.scores[game.key]?.best ?? 0
}

function formatScore(value) {
  return Number(value || 0).toLocaleString('en-US')
}

function timerText() {
  if (!memory.settings.timer) return '—'
  return formatTime(game ? elapsed() : 0)
}

function mistakeText() {
  const count = game?.mistakes ?? 0
  if (!memory.settings.mistakeLimit) return String(count)
  return `${count}/3`
}

function hintLabel() {
  const left = Math.max(0, 3 - (game?.hintsUsed ?? 0))
  return `${ICONS.hint}<span class="sr-only"> ${left} left</span>`
}

function boardHtml() {
  if (!game) return ''
  const puzzle = game.puzzle
  const marks = houseMarks()
  const stock = stockOf()
  const shaped = puzzle.cells.length !== puzzle.rows * puzzle.cols
  const cells = []
  for (let row = 0; row < puzzle.rows; row++) {
    for (let col = 0; col < puzzle.cols; col++) {
      const index = puzzle.indexAt[row][col]
      if (index == null) {
        cells.push('<span class="cell hole"></span>')
        continue
      }
      const given = puzzle.givens[index] != null
      const value = game.values[index]
      const wrong = value != null && !given && value !== puzzle.solution[index]
      const classes = ['cell']
      if (given) classes.push('given')
      if (wrong) classes.push('wrong')
      if (game.selected === index) classes.push('selected')
      if (memory.settings.highlightHouses && marks.peers.has(index)) classes.push('peer')
      if (memory.settings.highlightSame && marks.same.has(index)) classes.push('same')
      if (thick(puzzle, row, col, 1, 0)) classes.push('thick-r')
      if (thick(puzzle, row, col, 0, 1)) classes.push('thick-b')
      if (shaped && missingSide(puzzle, row, col, -1, 0)) classes.push('edge-t')
      if (shaped && missingSide(puzzle, row, col, 1, 0)) classes.push('edge-b')
      if (shaped && missingSide(puzzle, row, col, 0, -1)) classes.push('edge-l')
      if (shaped && missingSide(puzzle, row, col, 0, 1)) classes.push('edge-r')
      const sum = cageSum(index)
      const body = value == null ? marksHtml(game.pencils[index] ?? []) : `${value}`
      cells.push(`<button class="${classes.join(' ')}" type="button" data-cell="${index}" aria-label="${cellName(row, col, value, given)}">${sum}${body}</button>`)
    }
  }
  const shapes = shapeElements(puzzle, 'arrow-head')
  const overlay = shapes ? `<svg class="overlay" viewBox="0 0 ${puzzle.cols} ${puzzle.rows}">${shapes}</svg>` : ''
  const end = endHtml()
  const pad = stock.map((item) => {
    const hidden = !memory.settings.showRemaining
    const blocked = !hidden && item.remaining <= 0
    const pressed = game.lightning && game.locked === item.digit
    return `<button class="digit" type="button" data-digit="${item.digit}" ${blocked ? 'disabled' : ''} aria-pressed="${pressed ? 'true' : 'false'}">${item.digit}${hidden ? '' : `<small>${item.remaining}</small>`}</button>`
  }).join('')
  const track = shaped ? 'minmax(0, 1fr)' : '1fr'
  return `<div class="board-wrap"><div class="board${shaped ? ' shaped' : ''}" style="--cols:${puzzle.cols};--rows:${puzzle.rows};grid-template-columns:repeat(${puzzle.cols},${track});grid-template-rows:repeat(${puzzle.rows},${track})">${cells.join('')}${overlay}</div></div>
    ${end}
    <div class="pad" style="grid-template-columns:repeat(${stock.length},minmax(0,1fr))">${pad}</div>
    ${asking ? trophyHtml() : ''}`
}

function marksHtml(marks) {
  if (marks.length === 0) return ''
  const slots = Array.from({ length: 9 }, () => '')
  for (const digit of marks) slots[digit - 1] = String(digit)
  return `<span class="marks">${slots.map((slot) => `<span>${slot}</span>`).join('')}</span>`
}

function cageSum(index) {
  const cage = game.puzzle.cages.find((item) => item.cells.includes(index) && cornerOf(game.puzzle, item) === index)
  if (!cage) return ''
  return `<span class="cage-sum">${cage.sum}</span>`
}

function missingSide(puzzle, row, col, dRow, dCol) {
  const nextRow = row + dRow
  const nextCol = col + dCol
  if (nextRow < 0 || nextCol < 0 || nextRow >= puzzle.rows || nextCol >= puzzle.cols) return true
  return puzzle.indexAt[nextRow][nextCol] == null
}

function thick(puzzle, row, col, dCol, dRow) {
  const nextRow = row + dRow
  const nextCol = col + dCol
  if (nextRow >= puzzle.rows || nextCol >= puzzle.cols) return false
  const next = puzzle.indexAt[nextRow][nextCol]
  if (next == null) return true
  if (dCol === 1) return (col + 1) % puzzle.boxCols === 0
  return (row + 1) % puzzle.boxRows === 0
}

function houseMarks() {
  const peers = new Set()
  const same = new Set()
  const index = game.selected
  if (index == null) return { peers, same }
  if (memory.settings.highlightHouses) {
    for (const house of game.puzzle.houses) {
      if (!house.cells.includes(index)) continue
      for (const cell of house.cells) if (cell !== index) peers.add(cell)
    }
  }
  const digit = game.values[index]
  if (memory.settings.highlightSame && digit != null) {
    game.values.forEach((value, cell) => {
      if (value === digit) same.add(cell)
    })
  }
  return { peers, same }
}

function stockOf() {
  const total = Array(game.puzzle.digits + 1).fill(0)
  const placed = Array(game.puzzle.digits + 1).fill(0)
  for (const digit of game.puzzle.solution) total[digit] += 1
  for (const digit of game.values) if (digit != null) placed[digit] += 1
  const stock = []
  for (let digit = 1; digit <= game.puzzle.digits; digit++) {
    stock.push({ digit, remaining: total[digit] - placed[digit] })
  }
  return stock
}

function endHtml() {
  if (!game || game.status === 'playing') return game?.note ? `<p class="note">${game.note}</p>` : ''
  if (game.status === 'won') {
    const score = scoreFor(game, memory.settings.timer)
    return `<div class="end"><p>Solved. Score ${score}.</p><button class="text-btn" type="button" data-action="new">New puzzle</button></div>`
  }
  return `<div class="end"><p>Three mistakes. This round is over.</p><button class="text-btn" type="button" data-action="new">New puzzle</button></div>`
}

function trophyHtml() {
  const bucket = memory.scores[game.key] ?? { best: 0, games: [] }
  const rows = bucket.games.filter((item) => item.won).slice(0, 8)
  const list = rows.length
    ? `<ul>${rows.map((item) => `<li>${item.score} points · ${formatTime(item.elapsedMs)} · ${item.mistakes} mistakes</li>`).join('')}</ul>`
    : '<p>No finished game for this board and difficulty yet.</p>'
  return `<div class="end"><p>Best score: ${bucket.best}</p><p>A finished game starts from a base for its difficulty, then loses 8 points per second while the timer is on, 120 per mistake, and 180 per hint.</p>${list}<button class="text-btn" type="button" data-action="close-trophy">Close</button></div>`
}

function cellName(row, col, value, given) {
  const place = `Row ${row + 1}, column ${col + 1}`
  if (value == null) return place
  return `${place}, ${given ? 'given' : 'entered'} ${value}`
}

function renderSettings() {
  game = null
  const s = memory.settings
  view.innerHTML = `<section class="sheet"><h1>Settings</h1>
    ${toggle('sound', 'Sound', 'A quiet original loop. Loudness follows this device.', s.sound)}
    ${toggle('timer', 'Timer', 'Show a count-up clock. There is no time limit.', s.timer)}
    ${toggle('mistakeLimit', 'Mistake limit', 'Three mistakes end the round. Turn this off to keep counting with no limit.', s.mistakeLimit)}
    ${toggle('highlightHouses', 'Highlight row and column', 'The row, column, and box of the selected cell use the theme color.', s.highlightHouses)}
    <div class="setting"><div><strong>Theme color</strong><p>Eight colors for the highlight.</p></div><div class="colors">${COLORS.map(([id, hex]) => `<button class="swatch" type="button" data-color="${id}" style="background:${hex}" aria-label="${id}" aria-pressed="${memory.color === id ? 'true' : 'false'}"></button>`).join('')}</div></div>
    ${toggle('highlightSame', 'Highlight same number', 'Other cells with the selected digit use the theme color.', s.highlightSame)}
    ${toggle('showRemaining', 'Show remaining numbers', 'Counts under the keypad. A digit with none left cannot be entered.', s.showRemaining)}
    <p class="links"><a href="/help">Help</a><a href="/about">About</a></p>
    <div class="wipe"><p>Delete saved games, scores, and the move history. Settings stay.</p>
    <div class="row"><button class="danger" type="button" data-action="ask-wipe">Delete progress</button></div>
    ${asking ? '<p>Delete all progress? This cannot be undone.</p><div class="row"><button class="danger" type="button" data-action="wipe">Delete</button><button class="text-btn" type="button" data-action="keep">Keep</button></div>' : ''}
    </div></section>`
}

function toggle(key, label, detail, on) {
  return `<label class="setting"><span><strong>${label}</strong><p>${detail}</p></span><input data-setting="${key}" type="checkbox" ${on ? 'checked' : ''}></label>`
}

function onClick(event) {
  const target = event.target.closest('[data-action], [data-cell], [data-digit], [data-mode], [data-color]')
  if (!target || !view.contains(target)) return
  if (target.dataset.cell != null) select(Number(target.dataset.cell))
  else if (target.dataset.digit != null) chooseDigit(Number(target.dataset.digit))
  else if (target.dataset.mode) pickMode(target.dataset.mode)
  else if (target.dataset.sizePick != null) pickSize(Number(target.dataset.sizePick))
  else if (target.dataset.color) pickColor(target.dataset.color)
  else act(target.dataset.action)
}

function onKey(event) {
  if (!game || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]') || event.target.closest('input, select, textarea, [contenteditable="true"]')) return
  if (event.key.toLowerCase() === 'i') {
    if (!event.repeat) act('lightning')
    return
  }
  if (event.key === 'Backspace' || event.key === 'Delete') {
    event.preventDefault()
    erase()
    return
  }
  const arrows = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
  if (arrows[event.key]) {
    event.preventDefault()
    move(arrows[event.key])
    return
  }
  if (/^[1-9]$/.test(event.key)) chooseDigit(Number(event.key))
}

document.addEventListener('change', (event) => {
  const setting = event.target.dataset?.setting
  if (setting) {
    memory.settings[setting] = event.target.checked
    if (setting === 'sound') setSound(memory.settings.sound)
    saveMemory(memory)
    return
  }
  if (event.target.dataset?.size != null) {
    const variant = pageName().slice(1)
    const size = Number(event.target.value)
    memory.choices[variant] = { ...choice(variant), size }
    saveMemory(memory)
    render()
  }
})

function act(name) {
  if (name === 'pencil') {
    if (!game) return
    game.pencil = !game.pencil
    commit()
    render()
  } else if (name === 'lightning') {
    if (game?.status !== 'playing') return
    game.lightning = !game.lightning
    if (!game.lightning) game.locked = null
    commit()
    paintStage()
  } else if (name === 'print') {
    if (game) openPrintOptions(game.puzzle, VARIANTS[game.puzzle.variant].name, MODES)
  } else if (name === 'erase') erase()
  else if (name === 'undo') undo()
  else if (name === 'hint') void hint()
  else if (name === 'restart') restart()
  else if (name === 'new') void freshFromPage()
  else if (name === 'trophy') { asking = true; render() }
  else if (name === 'close-trophy') { asking = false; render() }
  else if (name === 'ask-wipe') { asking = true; render() }
  else if (name === 'keep') { asking = false; render() }
  else if (name === 'wipe') {
    emptyProgress(memory)
    game = null
    asking = false
    saveMemory(memory)
    render()
  }
}

function pickMode(difficulty) {
  const variant = pageName().slice(1)
  memory.choices[variant] = { ...choice(variant), difficulty }
  saveMemory(memory)
  render()
}

function pickSize(size) {
  const variant = pageName().slice(1)
  memory.choices[variant] = { ...choice(variant), size }
  saveMemory(memory)
  render()
}

function pickColor(color) {
  memory.color = color
  saveMemory(memory)
  applyChrome()
  render()
}

async function freshFromPage() {
  const variant = pageName().slice(1)
  const picked = choice(variant)
  delete memory.saved[`${variant}-${picked.size}-${picked.difficulty}`]
  game = null
  saveMemory(memory)
  render()
}

async function freshGame(variant, size, difficulty, request) {
  try {
    const response = await fetch('/api?path=api/puzzle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ variant, size, difficulty }),
    })
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'The puzzle could not be made')
    if (request !== generation) return
    const key = `${variant}-${size}-${difficulty}`
    game = {
      key,
      puzzle: body,
      values: body.givens.slice(),
      pencils: body.cells.map(() => []),
      selected: null,
      mistakes: 0,
      hintsUsed: 0,
      past: [],
      future: [],
      pencil: false,
      lightning: false,
      locked: null,
      status: 'playing',
      elapsedMs: 0,
      anchor: Date.now(),
      recorded: false,
      resultId: null,
      note: '',
    }
    memory.saved[key] = game
    logMove(memory, game, 'new', null, null)
    saveMemory(memory)
    const picked = choice(variant)
    if (pageName() === `/${variant}` && `${variant}-${picked.size}-${picked.difficulty}` === key) render()
  } catch (error) {
    if (request === generation && pageName() === `/${variant}`) {
      const stage = view.querySelector('#stage')
      if (stage) {
        stage.replaceChildren()
        const message = document.createElement('p')
        message.className = 'blocked'
        message.textContent = error.message || 'The puzzle could not be made.'
        stage.append(message)
      }
    }
  }
}

function select(index, enterLocked = true) {
  if (!game || game.status !== 'playing') return
  game.selected = index
  logMove(memory, game, 'select', index, null)
  if (enterLocked && game.lightning && game.locked != null) {
    place(game.locked)
    return
  }
  commit()
  paintStage()
}

function chooseDigit(digit) {
  if (!game || game.status !== 'playing') return
  if (game.lightning) {
    if (digit > game.puzzle.digits) return
    if (memory.settings.showRemaining && stockOf()[digit - 1].remaining <= 0) return
    game.locked = digit
    commit()
    paintStage()
    return
  }
  place(digit)
}

function place(digit) {
  if (!game || game.status !== 'playing') return
  const index = game.selected
  if (index == null || game.puzzle.givens[index] != null) return
  if (!Number.isInteger(digit) || digit < 1 || digit > game.puzzle.digits) return
  if (game.lightning && game.locked != null && digit !== game.locked) return
  const item = stockOf().find((entry) => entry.digit === digit)
  if (memory.settings.showRemaining && item && item.remaining <= 0 && game.values[index] !== digit) return
  if (game.pencil) {
    if (game.values[index] != null) return
    remember()
    const marks = (game.pencils[index] ?? []).slice()
    const at = marks.indexOf(digit)
    if (at >= 0) marks.splice(at, 1)
    else marks.push(digit)
    marks.sort((a, b) => a - b)
    game.pencils[index] = marks
    logMove(memory, game, 'pencil', index, digit)
  } else {
    if (game.values[index] === digit) return
    remember()
    game.values[index] = digit
    game.pencils[index] = []
    if (digit !== game.puzzle.solution[index]) game.mistakes += 1
    logMove(memory, game, 'digit', index, digit)
  }
  game.note = ''
  finish()
  commit()
  paintStage()
}

function erase() {
  if (!game || game.status !== 'playing') return
  const index = game.selected
  if (index == null || game.puzzle.givens[index] != null) return
  if (game.values[index] == null && (game.pencils[index] ?? []).length === 0) return
  remember()
  if (game.values[index] != null) game.values[index] = null
  else game.pencils[index] = []
  logMove(memory, game, 'erase', index, null)
  finish()
  commit()
  paintStage()
}

function undo() {
  if (!game || game.past.length === 0) return
  const snap = game.past.pop()
  const resultId = game.resultId
  game.future.push(snapshot())
  applySnap(snap)
  if (!snap.recorded && resultId) forgetResult(memory, game.key, resultId)
  logMove(memory, game, 'undo', game.selected, null)
  commit()
  paintStage()
}

function restart() {
  if (!game || busy) return
  game.values = game.puzzle.givens.slice()
  game.pencils = game.puzzle.cells.map(() => [])
  game.selected = null
  game.mistakes = 0
  game.hintsUsed = 0
  game.past = []
  game.future = []
  game.pencil = false
  game.lightning = false
  game.locked = null
  game.status = 'playing'
  game.elapsedMs = 0
  game.anchor = Date.now()
  game.recorded = false
  game.resultId = null
  game.note = ''
  logMove(memory, game, 'restart', null, null)
  commit()
  render()
}

async function hint() {
  if (!game || game.status !== 'playing' || game.hintsUsed >= 3 || busy) return
  const target = game
  const values = JSON.stringify(game.values)
  busy = true
  try {
    const response = await fetch('/api?path=api/hint', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ puzzle: game.puzzle, values: game.values }),
    })
    const body = await response.json()
    if (game !== target || game.status !== 'playing' || JSON.stringify(game.values) !== values) return
    if (!response.ok) throw new Error('Hint request failed')
    const hint = body.hint
    if (!hint || hint.cell == null || hint.digit == null) {
      game.note = 'No hint is available for this board.'
      paintStage()
      return
    }
    remember()
    game.selected = hint.cell
    game.values[hint.cell] = hint.digit
    game.pencils[hint.cell] = []
    game.hintsUsed += 1
    game.note = ''
    logMove(memory, game, 'hint', hint.cell, hint.digit)
    finish()
    commit()
    paintStage()
  } catch {
    if (game !== target) return
    game.note = 'The hint could not be loaded.'
    paintStage()
  } finally {
    busy = false
  }
}

function move(direction) {
  if (!game) return
  if (game.selected == null) {
    const first = game.puzzle.indexAt.flat().find((index) => index != null)
    if (first != null) select(first, false)
    return
  }
  const cell = game.puzzle.cells[game.selected]
  const step = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[direction]
  let row = cell.row + step[0]
  let col = cell.col + step[1]
  while (row >= 0 && col >= 0 && row < game.puzzle.rows && col < game.puzzle.cols) {
    const next = game.puzzle.indexAt[row][col]
    if (next != null) {
      select(next, false)
      return
    }
    row += step[0]
    col += step[1]
  }
}

function remember() {
  game.past.push(snapshot())
  if (game.past.length > 100) game.past.shift()
  game.future = []
}

function snapshot() {
  return {
    values: game.values.slice(),
    pencils: game.pencils.map((marks) => marks.slice()),
    selected: game.selected,
    mistakes: game.mistakes,
    hintsUsed: game.hintsUsed,
    status: game.status,
    elapsedMs: elapsed(),
    recorded: game.recorded,
    resultId: game.resultId,
  }
}

function applySnap(snap) {
  game.values = snap.values.slice()
  game.pencils = snap.pencils.map((marks) => marks.slice())
  game.selected = snap.selected
  game.mistakes = snap.mistakes
  game.status = snap.status
  game.anchor = Date.now()
  game.recorded = snap.recorded
  game.resultId = snap.resultId
}

function finish() {
  if (game.status !== 'playing') return
  if (memory.settings.mistakeLimit && game.mistakes >= 3) {
    game.elapsedMs = elapsed()
    game.status = 'lost'
    if (!game.recorded) recordResult(memory, game, false, memory.settings.timer)
    return
  }
  const solved = game.values.every((value, index) => value === game.puzzle.solution[index])
  if (!solved) return
  game.elapsedMs = elapsed()
  game.status = 'won'
  if (!game.recorded) recordResult(memory, game, true, memory.settings.timer)
}

function commit() {
  if (!game) return
  if (game.status === 'playing') {
    game.elapsedMs = elapsed()
    game.anchor = Date.now()
  }
  memory.saved[game.key] = game
  if (!saveMemory(memory)) game.note = 'Browser storage is full or unavailable. Your latest progress could not be saved.'
}

function elapsed() {
  if (!game) return 0
  if (game.status !== 'playing') return game.elapsedMs
  return game.elapsedMs + Math.max(0, Date.now() - game.anchor)
}

function paintTimer() {
  const node = document.querySelector('#timer')
  if (node && memory.settings.timer) node.textContent = formatTime(game ? elapsed() : 0)
}

function paintStage() {
  const stage = document.querySelector('#stage')
  if (!stage || !game) return
  const shell = stage.closest('.play')
  stage.innerHTML = boardHtml()
  const pencil = shell?.querySelector('[data-action="pencil"]')
  const lightning = shell?.querySelector('[data-action="lightning"]')
  if (lightning) lightning.setAttribute('aria-pressed', String(!!game.lightning))
  if (pencil) pencil.setAttribute('aria-pressed', game.pencil ? 'true' : 'false')
  const hint = shell?.querySelector('[data-action="hint"]')
  if (hint) hint.innerHTML = hintLabel()
  const score = document.querySelector('#score')
  const mistakes = document.querySelector('#mistakes')
  if (score) score.textContent = formatScore(bestScore())
  if (mistakes) mistakes.textContent = mistakeText()
}

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
