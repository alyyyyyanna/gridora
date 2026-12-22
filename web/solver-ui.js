const names = { classic: 'Classic', diagonal: 'Diagonal', killer: 'Killer', samurai: 'Samurai', arrow: 'Arrow', thermo: 'Thermo' }
const frames = [[0, 0], [0, 12], [6, 6], [12, 0], [12, 12]]

export function renderSolver(view) {
  view.innerHTML = `<section class="solver-page">
    <h1>Sudoku Solver</h1>
    <p>Choose a puzzle type, enter its given digits and clues, then solve the board.</p>
    <fieldset class="solver-form">
      <legend>Enter your puzzle</legend>
      <div class="solver-options">
        <label>Puzzle type <select id="solver-type">${Object.entries(names).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label>
        <label id="solver-size-label">Board size <select id="solver-size"><option value="9">9×9</option><option value="6">6×6</option></select></label>
      </div>
      <p id="solver-instructions"></p>
      <div class="solver-scroll"><div id="solver-board"></div></div>
      <details class="solver-paste"><summary>Paste a grid</summary>
        <label for="solver-text">Use digits for givens and dots or zeroes for blanks. For Samurai use 21 rows of 21 characters, with dots for holes.</label>
        <textarea id="solver-text" rows="5" placeholder="Paste your grid here"></textarea>
        <button type="button" id="solver-import">Import grid</button>
      </details>
      <div id="solver-clue-wrap" hidden>
        <label for="solver-clues">Variant clues</label>
        <p id="solver-clue-help"></p>
        <textarea id="solver-clues" rows="5" spellcheck="false"></textarea>
      </div>
      <div class="solver-actions">
        <button type="button" id="solver-run">Solve puzzle</button>
        <button type="button" id="solver-clear">Clear input</button>
      </div>
    </fieldset>
    <p id="solver-status" role="status" aria-live="polite"></p>
    <section id="solver-answer" hidden><h2>Solution</h2><div class="solver-scroll"><div id="solver-result"></div></div></section>
  </section>`
  const find = (id) => view.querySelector('#solver-' + id)
  const type = find('type'), size = find('size'), board = find('board')
  const status = find('status'), answer = find('answer'), clues = find('clues')
  let values = [], live = new Set(), width = 9, height = 9
  const invalidate = () => { answer.hidden = true; status.textContent = '' }
  const draw = () => {
    const variant = type.value
    const sized = variant === 'classic' || variant === 'killer'
    find('size-label').hidden = !sized
    if (!sized) size.value = '9'
    const digits = Number(size.value)
    width = height = variant === 'samurai' ? 21 : digits
    values = Array(width * height).fill(null)
    live = new Set()
    for (let r = 0; r < height; r++) for (let c = 0; c < width; c++) {
      if (variant !== 'samurai' || frames.some(([a, b]) => r >= a && r < a + 9 && c >= b && c < b + 9)) live.add(r * width + c)
    }
    board.className = 'solver-grid' + (variant === 'samurai' ? ' solver-samurai' : '')
    board.style.setProperty('--solver-width', width)
    board.innerHTML = cellsHtml(null, true)
    find('instructions').textContent = variant === 'samurai'
      ? 'Enter digits in the five overlapping grids. Shared cells are entered once.'
      : 'Enter the given digits. Leave empty cells blank.'
    const hints = {
      killer: ['One cage per line. Start with the sum, followed by its cells. Cover every cell once.', '15 r1c1 r1c2 r2c1'],
      arrow: ['One arrow per line. Enter the bulb first, then the shaft cells in order.', 'r1c1 r1c2 r1c3'],
      thermo: ['One thermometer per line. Enter cells from bulb to tip.', 'r1c1 r1c2 r2c2'],
    }
    find('clue-wrap').hidden = !hints[variant]
    find('clue-help').textContent = hints[variant]?.[0] ?? ''
    clues.placeholder = hints[variant]?.[1] ?? ''
    clues.value = ''
    find('text').value = ''
    invalidate()
  }
  function cellsHtml(result, editable) {
    let html = ''
    for (let i = 0; i < width * height; i++) {
      const r = Math.floor(i / width), c = i % width
      if (!live.has(i)) { html += '<span class="solver-hole"></span>'; continue }
      const boxRows = Number(size.value) === 6 ? 2 : 3
      const edges = (c % 3 === 2 ? ' solver-box-right' : '') + (r % boxRows === boxRows - 1 ? ' solver-box-bottom' : '')
      if (editable) {
        html += `<input class="solver-cell${edges}" data-pos="${i}" aria-label="Row ${r + 1}, column ${c + 1}" inputmode="numeric" autocomplete="off" maxlength="1">`
      } else {
        html += `<span class="solver-cell${edges}${values[i] == null ? ' solver-filled' : ' solver-given'}">${result[i] ?? ''}</span>`
      }
    }
    return html
  }
  function sync() {
    for (const input of board.querySelectorAll('input')) input.value = values[Number(input.dataset.pos)] ?? ''
  }
  board.addEventListener('input', (event) => {
    const cell = event.target.closest('[data-pos]')
    if (!cell) return
    const digit = Number(cell.value)
    const valid = /^[1-9]$/.test(cell.value) && digit <= Number(size.value)
    cell.value = valid ? String(digit) : ''
    values[Number(cell.dataset.pos)] = valid ? digit : null
    invalidate()
  })
  board.addEventListener('keydown', (event) => {
    const cell = event.target.closest('[data-pos]')
    if (!cell) return
    const offsets = { ArrowUp: -width, ArrowDown: width, ArrowLeft: -1, ArrowRight: 1 }
    if (!(event.key in offsets)) return
    event.preventDefault()
    const next = Number(cell.dataset.pos) + offsets[event.key]
    board.querySelector(`[data-pos="${next}"]`)?.focus()
  })
  clues.addEventListener('input', invalidate)
  type.addEventListener('change', draw)
  size.addEventListener('change', draw)
  find('clear').addEventListener('click', () => { draw() })
  find('import').addEventListener('click', () => {
    const text = find('text').value.replace(/\s/g, '')
    if (text.length !== width * height || !/^[0-9.]+$/.test(text)) {
      status.textContent = `Paste exactly ${width * height} digits or blanks.`
      return
    }
    const next = [...text].map((ch, i) => {
      if (ch === '.' || ch === '0') return null
      const n = Number(ch)
      return live.has(i) && n <= Number(size.value) ? n : -1
    })
    if (next.includes(-1)) { status.textContent = 'The pasted grid contains an invalid digit or a digit in a Samurai hole.'; return }
    values = next
    sync()
    invalidate()
  })
  find('run').addEventListener('click', async () => {
    const form = view.querySelector('.solver-form')
    invalidate()
    form.disabled = true
    status.textContent = 'Solving…'
    try {
      const response = await fetch('/api/solve', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ variant: type.value, size: Number(size.value), values, clues: clues.value }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not solve this puzzle.')
      if (result.grid) {
        const output = find('result')
        output.className = board.className
        output.style.setProperty('--solver-width', width)
        output.innerHTML = cellsHtml(result.grid, false)
        answer.hidden = false
      }
      status.textContent = {
        unique: 'Solved. The puzzle has one solution.',
        multiple: 'This puzzle has multiple solutions. One valid solution is shown.',
        none: 'No solution found. Check your digits and clues.',
        unknown: result.grid ? 'A valid solution is shown. Uniqueness could not be confirmed.' : 'The search limit was reached. Check your clues or add more givens.',
      }[result.status]
    } catch (error) { status.textContent = error.message || 'Could not solve this puzzle.' }
    finally { form.disabled = false }
  })
  draw()
}
