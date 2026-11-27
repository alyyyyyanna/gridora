import { cornerOf, shapeElements } from './puzzle-shapes.js'

function gridDrawing(puzzle, markerId) {
  const thin = []
  const bold = []
  for (const frame of puzzle.frames) {
    const { originRow: y, originCol: x, size } = frame
    for (let offset = 0; offset <= size; offset++) {
      const vertical = offset % puzzle.boxCols === 0 ? bold : thin
      const horizontal = offset % puzzle.boxRows === 0 ? bold : thin
      vertical.push(`M${x + offset} ${y}v${size}`)
      horizontal.push(`M${x} ${y + offset}h${size}`)
    }
  }
  const totals = puzzle.cages.map(cage => {
    const cell = puzzle.cells[cornerOf(puzzle, cage)]
    return `<text x="${cell.col + .13}" y="${cell.row + .29}" font-size=".20">${cage.sum}</text>`
  })
  const digits = puzzle.cells.map(({row, col}, index) => {
    const digit = puzzle.givens[index]
    return digit == null ? '' : `<text x="${col + .5}" y="${row + .665}" text-anchor="middle" font-size=".47">${digit}</text>`
  })
  return `<g fill="none"><path d="${thin.join('')}" stroke="#999" stroke-width=".016"/>
    <path d="${bold.join('')}" stroke="#222" stroke-width=".05"/></g>
    ${shapeElements(puzzle, markerId, .07)}${totals.join('')}${digits.join('')}`
}

function panel(puzzle, name, difficulty, half, index) {
  const size = `${puzzle.rows} × ${puzzle.cols}`
  const wordmark = '<rect width="10" height="10" rx=".6"/><path d="M5 0v10M0 5h10"/>'
  const metadata = half
    ? `<text x="14" y="63">${difficulty.toUpperCase()} · ${size}</text>`
    : `<text x="14" y="63">DIFFICULTY: ${difficulty.toUpperCase()}</text><text x="196" y="63" text-anchor="end">${size}</text><path d="M14 69h182" stroke="#aaa" stroke-width=".35"/>`
  return `<svg x="${half ? index * 148.5 : 0}" width="${half ? 148.5 : 210}" height="${half ? 210 : 297}" viewBox="0 0 210 297">
    <g stroke="#222" fill="none" stroke-width="1" transform="translate(63 15)">${wordmark}</g>
    <text x="105" y="25" text-anchor="middle" font-size="14" font-weight="700">gridora</text>
    <g stroke="#222" fill="none" stroke-width="1" transform="translate(137 15)">${wordmark}</g>
    <text x="14" y="50" font-size="13">${name} Sudoku</text>
    <g font-size="5">${metadata}</g>
    <svg x="14" y="76" width="182" height="182" viewBox="-.04 -.04 ${puzzle.cols + .08} ${puzzle.rows + .08}">
      ${gridDrawing(puzzle, 'worksheet-arrow-' + index)}
    </svg>
    <g font-size="5"><text x="14" y="271">Time:</text><text x="155" y="271">Date:</text></g>
    <path d="M27 272h24M169 272h27" fill="none" stroke="#555" stroke-width=".35"/>
    <text x="105" y="288" font-size="5.4" text-anchor="middle">gridora-sudoku.vercel.app</text>
  </svg>`
}

export function worksheetSvg(puzzles, name, modes) {
  const half = puzzles.length === 2
  const panels = puzzles.map((puzzle, index) => {
    const difficulty = modes.find(([id]) => id === puzzle.difficulty)[1]
    return panel(puzzle, name, difficulty, half, index)
  })
  const cut = half ? '<path d="M148.5 4v202" stroke="#888" stroke-width=".35" stroke-dasharray="3 2"/>' : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name} Sudoku worksheet" viewBox="0 0 ${half ? '297 210' : '210 297'}" font-family="Arial, sans-serif" fill="#222">${panels.join('')}${cut}</svg>`
}

export function openPrintOptions(puzzle, name, modes) {
  const dialog = document.createElement('dialog')
  dialog.className = 'howto print-options'
  dialog.setAttribute('aria-labelledby', 'print-title')
  dialog.innerHTML = `<form>
    <h1 id="print-title">Print puzzle</h1>
    <label>Worksheet size <select name="layout"><option value="one">Full A4 · one puzzle, portrait</option><option value="two">Half A4 · two puzzles, landscape</option></select></label>
    <label hidden>Second puzzle difficulty <select name="difficulty">${modes.map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
    <p role="status"></p>
    <div class="row"><button class="text-btn" type="submit">Print</button><button class="text-btn" type="button">Cancel</button></div>
  </form>`
  document.body.append(dialog)
  const form = dialog.querySelector('form')
  const { layout, difficulty } = form.elements
  const submit = form.querySelector('[type="submit"]')
  const status = form.querySelector('[role="status"]')
  difficulty.value = puzzle.difficulty
  let second = null
  let request

  async function prepare() {
    request?.abort()
    second = null
    const half = layout.value === 'two'
    difficulty.parentElement.hidden = !half
    submit.disabled = half
    status.textContent = half ? 'Preparing the second puzzle…' : ''
    if (!half) return
    request = new AbortController()
    const { signal } = request
    try {
      const response = await fetch('/api?path=api/puzzle', {
        method: 'POST', signal, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ variant: puzzle.variant, size: puzzle.digits, difficulty: difficulty.value }),
      })
      if (!response.ok) throw new Error()
      const next = await response.json()
      if (signal.aborted) return
      second = next
      submit.disabled = false
      status.textContent = ''
    } catch {
      if (signal.aborted) return
      status.textContent = 'Could not load the second puzzle. Choose Print to try again.'
      submit.disabled = false
    }
  }

  form.onchange = prepare
  form.querySelector('[type="button"]').onclick = () => dialog.close()
  dialog.onclose = () => { request?.abort(); dialog.remove() }
  form.onsubmit = event => {
    event.preventDefault()
    const half = layout.value === 'two'
    if (half && !second) { void prepare(); return }
    const sheet = document.createElement('div')
    sheet.id = 'worksheet'
    sheet.className = half ? 'landscape' : 'portrait'
    sheet.innerHTML = worksheetSvg(half ? [puzzle, second] : [puzzle], name, modes)
    document.querySelector('#worksheet')?.remove()
    document.body.append(sheet)
    dialog.close()
    window.addEventListener('afterprint', () => sheet.remove(), { once: true })
    window.print()
  }
  dialog.showModal()
}
