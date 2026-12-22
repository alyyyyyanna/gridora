import { cornerOf, shapeElements } from './puzzle-shapes.js'

const names = { classic: 'Classic', diagonal: 'Diagonal', killer: 'Killer', samurai: 'Samurai', arrow: 'Arrow', thermo: 'Thermo' }
const frames = [[0, 0], [0, 12], [6, 6], [12, 0], [12, 12]]

export function renderSolver(view) {
  view.innerHTML = `<section class="solver-page">
    <header class="solver-heading"><h1>Sudoku Solver</h1><p>Enter a puzzle and solve it on the board.</p></header>
    <div class="solver-layout">
      <aside class="solver-controls">
        <label>Puzzle type <select id="solver-type">${Object.entries(names).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label>
        <label id="solver-size-label">Board size <select id="solver-size"><option value="9">9×9</option><option value="6">6×6</option></select></label>
        <div id="solver-tools" hidden>
          <p>Input tool</p>
          <div class="solver-tool-buttons"><button type="button" id="solver-digits">Digits</button><button type="button" id="solver-clue-tool"></button></div>
          <p id="solver-help"></p>
          <label id="solver-sum-label" hidden>Cage sum <input id="solver-sum" type="number" min="1" max="45"></label>
          <div class="solver-tool-buttons"><button type="button" id="solver-add">Add clue</button><button type="button" id="solver-cancel">Cancel</button></div>
          <div id="solver-clue-list"></div>
        </div>
        <div class="solver-tool-buttons"><button type="button" id="solver-run">Solve puzzle</button><button type="button" id="solver-clear">Clear board</button></div>
        <p id="solver-status" role="status" aria-live="polite"></p>
      </aside>
      <div class="solver-stage">
        <div class="solver-board-wrap"><div id="solver-board" class="board"></div></div>
        <div class="solver-pad" id="solver-pad"></div>
      </div>
    </div>
    <details class="solver-paste"><summary>Paste a grid</summary>
      <p>Use digits for givens and dots or zeroes for blanks. Samurai uses 21 rows of 21 characters, including dots for holes.</p>
      <textarea id="solver-text" rows="4" aria-label="Pasted grid"></textarea>
      <button type="button" id="solver-import">Import grid</button>
    </details>
  </section>`
  const find = (id) => view.querySelector('#solver-' + id)
  const type = find('type'), size = find('size'), board = find('board'), status = find('status')
  let width = 9, values = [], live = new Set(), clues = [], pending = [], selected = null
  let tool = 'digits', solution = null, busy = false
  const clueName = () => ({ killer: 'Cage', arrow: 'Arrow', thermo: 'Thermometer' })[type.value]
  const pos = (i) => ({ row: Math.floor(i / width), col: i % width })
  const distance = (a, b) => Math.max(Math.abs(pos(a).row - pos(b).row), Math.abs(pos(a).col - pos(b).col))
  const coordinate = (i) => `r${pos(i).row + 1}c${pos(i).col + 1}`
  function changed() { solution = null; status.textContent = '' }
  function reset() {
    if (type.value !== 'classic' && type.value !== 'killer') size.value = '9'
    find('size-label').hidden = !['classic', 'killer'].includes(type.value)
    width = type.value === 'samurai' ? 21 : Number(size.value)
    values = Array(width * width).fill(null)
    live = new Set()
    for (let r = 0; r < width; r++) for (let c = 0; c < width; c++) {
      if (type.value !== 'samurai' || frames.some(([a, b]) => r >= a && r < a + 9 && c >= b && c < b + 9)) live.add(r * width + c)
    }
    clues = []; pending = []; selected = 0; tool = 'digits'
    find('sum').value = ''
    find('text').value = ''
    find('tools').hidden = !clueName()
    find('sum-label').hidden = type.value !== 'killer'
    find('clue-tool').textContent = clueName() ?? ''
    find('help').textContent = ({
      killer: 'Choose Cage, select its cells, enter the sum, and add it. Every cell needs a cage.',
      arrow: 'Choose Arrow, select the bulb first and then the shaft in order. Add each arrow.',
      thermo: 'Choose Thermometer, select cells from bulb to tip, then add it.',
    })[type.value] ?? ''
    changed(); paint()
  }
  function puzzleShape() {
    const cells = Array.from({ length: width * width }, (_, i) => pos(i))
    const indexAt = Array.from({ length: width }, (_, r) => Array.from({ length: width }, (_, c) => live.has(r * width + c) ? r * width + c : null))
    const puzzle = { variant: type.value, rows: width, cols: width, cells, indexAt, cages: [], arrows: [], thermos: [] }
    for (const [n, clue] of clues.entries()) {
      if (type.value === 'killer') puzzle.cages.push({ id: String(n), cells: clue.cells, sum: clue.sum })
      if (type.value === 'arrow') puzzle.arrows.push({ id: String(n), bulb: clue.cells[0], shaft: clue.cells.slice(1) })
      if (type.value === 'thermo') puzzle.thermos.push({ id: String(n), cells: clue.cells })
    }
    return puzzle
  }
  function paint() {
    const puzzle = puzzleShape()
    const boxRows = Number(size.value) === 6 ? 2 : 3
    board.className = 'board' + (type.value === 'samurai' ? ' shaped' : '')
    board.style.setProperty('--cols', width)
    board.style.setProperty('--rows', width)
    board.style.gridTemplateColumns = `repeat(${width}, minmax(0, 1fr))`
    board.style.gridTemplateRows = `repeat(${width}, minmax(0, 1fr))`
    let html = ''
    for (let i = 0; i < width * width; i++) {
      if (!live.has(i)) { html += '<span class="cell hole"></span>'; continue }
      const { row, col } = pos(i)
      const classes = ['cell']
      if ((col + 1) % 3 === 0 || !live.has(i + 1) || col === width - 1) classes.push('thick-r')
      if ((row + 1) % boxRows === 0 || !live.has(i + width)) classes.push('thick-b')
      if (type.value === 'samurai') {
        if (row === 0 || !live.has(i - width)) classes.push('edge-t')
        if (col === 0 || !live.has(i - 1)) classes.push('edge-l')
      }
      if (values[i] != null) classes.push('given')
      if (selected === i || pending.includes(i)) classes.push('selected')
      const cage = puzzle.cages.find((item) => cornerOf(puzzle, item) === i)
      const sum = cage ? `<span class="cage-sum">${cage.sum}</span>` : ''
      const value = solution?.[i] ?? values[i] ?? ''
      html += `<button type="button" class="${classes.join(' ')}" data-spos="${i}" aria-label="Row ${row + 1}, column ${col + 1}${value ? ', ' + value : ''}">${sum}${value}</button>`
    }
    const shapes = shapeElements(puzzle, 'solver-arrow-head', 0.1)
    board.innerHTML = html + (shapes ? `<svg class="overlay" viewBox="0 0 ${width} ${width}" aria-hidden="true">${shapes}</svg>` : '')
    find('pad').innerHTML = Array.from({ length: Number(size.value) }, (_, i) => `<button class="digit" type="button" data-sdigit="${i + 1}">${i + 1}</button>`).join('') + '<button class="digit" type="button" data-sdigit="erase" aria-label="Erase" title="Erase">×</button>'
    find('pad').style.gridTemplateColumns = `repeat(${Number(size.value) + 1}, minmax(0, 1fr))`
    find('digits').setAttribute('aria-pressed', String(tool === 'digits'))
    find('clue-tool').setAttribute('aria-pressed', String(tool === 'clue'))
    find('add').disabled = tool !== 'clue' || pending.length === 0
    find('cancel').disabled = pending.length === 0
    find('clue-list').innerHTML = clues.map((clue, n) => `<p>${clueName()} ${n + 1} · ${clue.cells.map(coordinate).join(', ')}${clue.sum ? ' · ' + clue.sum : ''} <button type="button" data-remove="${n}">Remove</button></p>`).join('')
  }
  function chooseCell(i) {
    if (busy) return
    selected = i
    if (tool === 'clue') {
      if (pending.includes(i)) pending = pending.slice(0, pending.indexOf(i))
      else {
        const last = pending.at(-1)
        const adjacent = last == null || (type.value === 'killer'
          ? pending.some((p) => Math.abs(pos(p).row - pos(i).row) + Math.abs(pos(p).col - pos(i).col) === 1)
          : distance(last, i) === 1)
        if (!adjacent) { status.textContent = 'Select a touching cell.'; return }
        if (type.value === 'killer' && clues.some((clue) => clue.cells.includes(i))) {
          status.textContent = 'This cell already belongs to a cage.'; return
        }
        pending.push(i)
      }
      status.textContent = pending.map(coordinate).join(' → ')
    }
    paint()
    board.querySelector(`[data-spos="${i}"]`)?.focus({ preventScroll: true })
  }
  function putDigit(digit) {
    if (busy || selected == null || tool !== 'digits') return
    values[selected] = digit === 'erase' ? null : digit
    changed(); paint()
    board.querySelector(`[data-spos="${selected}"]`)?.focus({ preventScroll: true })
  }
  board.addEventListener('click', (event) => {
    const cell = event.target.closest('[data-spos]')
    if (cell) chooseCell(Number(cell.dataset.spos))
  })
  board.addEventListener('keydown', (event) => {
    if (busy || selected == null) return
    if (/^[1-9]$/.test(event.key) && Number(event.key) <= Number(size.value)) { event.preventDefault(); putDigit(Number(event.key)); return }
    if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') { event.preventDefault(); putDigit('erase'); return }
    const steps = { ArrowUp: -width, ArrowDown: width, ArrowLeft: -1, ArrowRight: 1 }
    if (!(event.key in steps)) return
    event.preventDefault()
    let next = selected + steps[event.key]
    while (next >= 0 && next < width * width && !live.has(next)) next += steps[event.key]
    if (live.has(next)) chooseCell(next)
  })
  find('pad').addEventListener('click', (event) => {
    const button = event.target.closest('[data-sdigit]')
    if (button) putDigit(button.dataset.sdigit === 'erase' ? 'erase' : Number(button.dataset.sdigit))
  })
  type.addEventListener('change', reset)
  size.addEventListener('change', reset)
  find('digits').addEventListener('click', () => { tool = 'digits'; pending = []; status.textContent = ''; paint() })
  find('clue-tool').addEventListener('click', () => { tool = 'clue'; pending = []; status.textContent = ''; paint() })
  find('cancel').addEventListener('click', () => { pending = []; status.textContent = ''; paint() })
  find('add').addEventListener('click', () => {
    const sum = Number(find('sum').value)
    const min = type.value === 'killer' ? 1 : type.value === 'arrow' ? 3 : 2
    if (pending.length < min || pending.length > Number(size.value)) { status.textContent = `Select ${min} to ${size.value} cells.`; return }
    if (type.value === 'killer' && (!Number.isInteger(sum) || sum < 1 || sum > 45)) { status.textContent = 'Enter a valid cage sum.'; return }
    clues.push({ cells: pending.slice(), sum: type.value === 'killer' ? sum : null })
    pending = []; find('sum').value = ''; changed(); paint()
  })
  find('clue-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]')
    if (button) { clues.splice(Number(button.dataset.remove), 1); changed(); paint() }
  })
  find('clear').addEventListener('click', reset)
  find('import').addEventListener('click', () => {
    const text = find('text').value.replace(/\s/g, '')
    if (text.length !== width * width || !/^[0-9.]+$/.test(text)) { status.textContent = `Paste exactly ${width * width} digits or blanks.`; return }
    const next = [...text].map((ch, i) => ch === '.' || ch === '0' ? null : live.has(i) && Number(ch) <= Number(size.value) ? Number(ch) : -1)
    if (next.includes(-1)) { status.textContent = 'The grid contains an invalid digit or a digit in a hole.'; return }
    values = next; changed(); paint()
  })
  find('run').addEventListener('click', async () => {
    if (pending.length) { status.textContent = 'Add or cancel the current clue first.'; return }
    busy = true; changed(); status.textContent = 'Solving…'
    const controls = view.querySelectorAll('button, select, input, textarea')
    controls.forEach((control) => { control.disabled = true })
    const clueText = clues.map((clue) => [...(clue.sum == null ? [] : [clue.sum]), ...clue.cells.map(coordinate)].join(' ')).join('\n')
    try {
      const response = await fetch('/api/solve', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ variant: type.value, size: Number(size.value), values, clues: clueText }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not solve this puzzle.')
      solution = data.grid
      if (solution) selected = null
      status.textContent = {
        unique: 'Solved. The completed board is shown.',
        multiple: 'Multiple solutions exist. One valid solution is shown.',
        none: 'No solution. Check the digits and clues.',
        unknown: solution ? 'A valid solution is shown. Uniqueness could not be confirmed.' : 'Search limit reached. Check the clues or add givens.',
      }[data.status]
    } catch (error) { status.textContent = error.message || 'Could not solve this puzzle.' }
    finally { busy = false; controls.forEach((control) => { control.disabled = false }); paint() }
  })
  reset()
}
