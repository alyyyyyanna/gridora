const SOLUTION = [
  5, 3, 4, 6, 7, 8, 9, 1, 2,
  6, 7, 2, 1, 9, 5, 3, 4, 8,
  1, 9, 8, 3, 4, 2, 5, 6, 7,
  8, 5, 9, 7, 6, 1, 4, 2, 3,
  4, 2, 6, 8, 5, 3, 7, 9, 1,
  7, 1, 3, 9, 2, 4, 8, 5, 6,
  9, 6, 1, 5, 3, 7, 2, 8, 4,
  2, 8, 7, 4, 1, 9, 6, 3, 5,
  3, 4, 5, 2, 8, 6, 1, 7, 9,
]

const HERO_HOLES = [22, 40, 68]
const DEMO_HOLES = [0, 34, 47, 80]
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function thickClass(index) {
  const col = index % 9
  const row = Math.floor(index / 9)
  return `${col % 3 === 2 ? 'thick-r' : ''} ${row % 3 === 2 ? 'thick-b' : ''}`
}

function paintHero(doneCount) {
  const board = document.querySelector('#hero-board')
  const count = document.querySelector('#hero-count')
  const status = document.querySelector('#hero-status')
  board.replaceChildren()
  HERO_HOLES.forEach((hole, order) => {
    /* filled holes are those before doneCount */
    void order
  })
  for (let index = 0; index < 81; index++) {
    const cell = document.createElement('span')
    cell.className = `cell ${thickClass(index)}`
    const holeAt = HERO_HOLES.indexOf(index)
    const filled = holeAt === -1 || holeAt < doneCount
    const active = holeAt === doneCount
    if (filled) cell.textContent = String(SOLUTION[index])
    if (active) cell.classList.add('hot')
    if (holeAt !== -1 && holeAt < doneCount) cell.classList.add('placed')
    board.appendChild(cell)
  }
  const placed = 78 + Math.min(doneCount, 3)
  count.textContent = `${placed} / 81`
  if (doneCount >= 3) status.textContent = 'Puzzle complete.'
  else if (doneCount > 0) status.textContent = 'Finding the next number...'
  else status.textContent = 'A few more to go...'
}

const heroTimers = []
function later(fn, ms) {
  const id = window.setTimeout(fn, ms)
  heroTimers.push(id)
}
function clearHero() {
  while (heroTimers.length) window.clearTimeout(heroTimers.pop())
}

function playHero() {
  clearHero()
  if (reduceMotion) {
    paintHero(0)
    return
  }
  for (let count = 0; count <= 3; count++) later(() => paintHero(count), count * 1100)
  later(() => { if (heroOn) playHero() }, 6200)
}

const heroCard = document.querySelector('.preview-card')
let heroOn = true
if (!reduceMotion && 'IntersectionObserver' in window) {
  const watcher = new IntersectionObserver((entries) => {
    const visible = entries.some((entry) => entry.isIntersecting)
    if (visible && !heroOn) {
      heroOn = true
      playHero()
    } else if (!visible && heroOn) {
      heroOn = false
      clearHero()
    }
  })
  watcher.observe(heroCard)
}
playHero()
window.addEventListener('pagehide', clearHero)

function miniGrid(values, marks = {}) {
  const board = document.createElement('div')
  board.className = 'mini-board'
  board.style.gridTemplateColumns = 'repeat(9, 1fr)'
  for (let index = 0; index < 81; index++) {
    const cell = document.createElement('span')
    const col = index % 9
    const row = Math.floor(index / 9)
    if (col % 3 === 2) cell.classList.add('box-r')
    if (row % 3 === 2) cell.classList.add('box-b')
    if (marks.cage?.has(index)) cell.classList.add('cage')
    if (values[index] != null) cell.textContent = String(values[index])
    board.appendChild(cell)
  }
  return board
}

const shown = new Set([0, 1, 4, 10, 13, 20, 22, 24, 30, 40, 44, 53, 60, 66, 70, 80])
const partial = SOLUTION.map((value, index) => (shown.has(index) ? value : ''))

document.querySelector('[data-preview="classic"]').append(miniGrid(partial))
document.querySelector('[data-preview="diagonal"]').append(miniGrid(partial))
document.querySelector('[data-preview="killer"]').append(miniGrid(partial, { cage: new Set([0, 1, 9]) }))

const samurai = document.createElement('div')
samurai.className = 'overlap'
samurai.innerHTML = '<span></span><span></span><span></span><span></span><span></span>'
document.querySelector('[data-preview="samurai"]').append(samurai)

function linePreview(kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 180 72')
  svg.innerHTML = kind === 'arrow'
    ? '<circle cx="28" cy="36" r="16" fill="#fff" stroke="#111" stroke-width="1.6"/><text x="28" y="41" text-anchor="middle" font-size="16" font-family="Nunito, sans-serif" font-weight="800">4</text><path d="M48 36h28" stroke="#111" stroke-width="1.4"/><path d="M70 30l8 6-8 6" fill="none" stroke="#111" stroke-width="1.4"/><text x="100" y="41" font-size="16" font-family="Nunito, sans-serif" font-weight="800">1</text><text x="132" y="41" font-size="16" font-family="Nunito, sans-serif" font-weight="800">3</text>'
    : '<circle cx="28" cy="36" r="16" fill="#eee" stroke="#111" stroke-width="1.6"/><text x="28" y="41" text-anchor="middle" font-size="16" font-family="Nunito, sans-serif" font-weight="800">2</text><path d="M50 44h96" stroke="#111" stroke-width="6" stroke-linecap="round"/><text x="86" y="30" text-anchor="middle" font-size="16" font-family="Nunito, sans-serif" font-weight="800">5</text><text x="126" y="30" text-anchor="middle" font-size="16" font-family="Nunito, sans-serif" font-weight="800">8</text>'
  return svg
}
document.querySelector('[data-preview="arrow"]').append(linePreview('arrow'))
document.querySelector('[data-preview="thermo"]').append(linePreview('thermo'))

const diagonal = document.querySelector('[data-preview="diagonal"] .mini-board')
if (diagonal) {
  const line = document.createElement('span')
  line.className = 'diag'
  diagonal.append(line)
}

const demoBoard = document.querySelector('#demo-board')
const demoStatus = document.querySelector('#demo-status')
const demoDone = document.querySelector('#demo-done')
const demoMore = document.querySelector('#demo-more')
let demoValues = SOLUTION.map((value, index) => (DEMO_HOLES.includes(index) ? null : value))
let selected = DEMO_HOLES[0]

function renderDemo() {
  demoBoard.replaceChildren()
  let open = 0
  for (let index = 0; index < 81; index++) {
    const given = !DEMO_HOLES.includes(index)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = `demo-cell ${thickClass(index)}`
    button.dataset.index = String(index)
    const value = demoValues[index]
    if (value != null) button.textContent = String(value)
    const row = Math.floor(index / 9) + 1
    const col = (index % 9) + 1
    if (given) {
      button.classList.add('given')
      button.disabled = true
      button.setAttribute('aria-label', `Row ${row}, column ${col}, given ${value}`)
    } else {
      open += value == null || value !== SOLUTION[index] ? 1 : 0
      if (value != null && value === SOLUTION[index]) button.classList.add('good')
      if (value != null && value !== SOLUTION[index]) button.classList.add('bad')
      if (index === selected) button.classList.add('selected')
      button.setAttribute('aria-label', `Row ${row}, column ${col}${value == null ? ', empty' : `, entered ${value}`}`)
    }
    demoBoard.append(button)
  }
  const finished = open === 0
  demoDone.hidden = !finished
  demoMore.hidden = !finished
  if (finished) demoStatus.textContent = ''
}

function enterDigit(digit) {
  if (!DEMO_HOLES.includes(selected)) return
  demoValues[selected] = digit
  if (digit === SOLUTION[selected]) demoStatus.textContent = ''
  else demoStatus.textContent = 'Check the numbers in this row, column, and box.'
  renderDemo()
}

document.querySelector('#demo-pad').append(...Array.from({ length: 9 }, (_, i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = String(i + 1)
  button.setAttribute('aria-label', `Enter ${i + 1}`)
  button.addEventListener('click', () => enterDigit(i + 1))
  return button
}))

demoBoard.addEventListener('click', (event) => {
  const cell = event.target.closest('[data-index]')
  if (!cell || cell.disabled) return
  selected = Number(cell.dataset.index)
  renderDemo()
})

document.querySelector('#demo-erase').addEventListener('click', () => {
  if (!DEMO_HOLES.includes(selected)) return
  demoValues[selected] = null
  demoStatus.textContent = ''
  renderDemo()
})

document.querySelector('#demo-hint').addEventListener('click', () => {
  const target = DEMO_HOLES.includes(selected) && demoValues[selected] !== SOLUTION[selected]
    ? selected
    : DEMO_HOLES.find((index) => demoValues[index] !== SOLUTION[index])
  if (target == null) return
  selected = target
  demoValues[target] = SOLUTION[target]
  demoStatus.textContent = ''
  renderDemo()
})

document.querySelector('#demo-reset').addEventListener('click', () => {
  demoValues = SOLUTION.map((value, index) => (DEMO_HOLES.includes(index) ? null : value))
  selected = DEMO_HOLES[0]
  demoStatus.textContent = ''
  renderDemo()
})

document.addEventListener('keydown', (event) => {
  const demo = document.querySelector('.demo')
  if (!demo.contains(document.activeElement)) return
  if (/^[1-9]$/.test(event.key)) enterDigit(Number(event.key))
  if (event.key === 'Backspace' || event.key === 'Delete') {
    if (!DEMO_HOLES.includes(selected)) return
    demoValues[selected] = null
    demoStatus.textContent = ''
    renderDemo()
  }
})

renderDemo()
