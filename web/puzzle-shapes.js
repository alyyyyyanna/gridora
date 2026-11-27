function cageLines(puzzle, inset) {
  if (!puzzle.cages?.length) return ''
  const lines = []
  for (const cage of puzzle.cages) {
    const members = new Set(cage.cells)
    for (const index of cage.cells) {
      const { row, col } = puzzle.cells[index]
      const inside = (nextRow, nextCol) => {
        const next = puzzle.indexAt[nextRow]?.[nextCol]
        return next != null && members.has(next)
      }
      if (!inside(row - 1, col)) lines.push(`<line x1="${col}" y1="${row + inset}" x2="${col + 1}" y2="${row + inset}"/>`)
      if (!inside(row + 1, col)) lines.push(`<line x1="${col}" y1="${row + 1 - inset}" x2="${col + 1}" y2="${row + 1 - inset}"/>`)
      if (!inside(row, col - 1)) lines.push(`<line x1="${col + inset}" y1="${row}" x2="${col + inset}" y2="${row + 1}"/>`)
      if (!inside(row, col + 1)) lines.push(`<line x1="${col + 1 - inset}" y1="${row}" x2="${col + 1 - inset}" y2="${row + 1}"/>`)
    }
  }
  return lines.join('')
}

export function cornerOf(puzzle, cage) {
  return cage.cells.slice().sort((left, right) => {
    const a = puzzle.cells[left]
    const b = puzzle.cells[right]
    return a.row - b.row || a.col - b.col
  })[0]
}

export function shapeElements(puzzle, markerId, cageInset = 0) {
  const diagonal = puzzle.variant === 'diagonal'
    ? `<g class="diag-lines"><line x1="0.15" y1="0.15" x2="${puzzle.cols - 0.15}" y2="${puzzle.rows - 0.15}"/><line x1="${puzzle.cols - 0.15}" y1="0.15" x2="0.15" y2="${puzzle.rows - 0.15}"/></g>`
    : ''
  const cages = cageLines(puzzle, cageInset)
  const arrows = (puzzle.arrows ?? []).map((arrow) => {
    const points = [arrow.bulb, ...arrow.shaft].map((index) => centerOf(puzzle, index)).join(' ')
    const bulb = centerOf(puzzle, arrow.bulb).split(' ')
    return `<polyline points="${points}" fill="none" stroke="currentColor" stroke-width="0.07" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#${markerId})"/><circle cx="${bulb[0]}" cy="${bulb[1]}" r="0.32" fill="var(--paper)" stroke="currentColor" stroke-width="0.06"/>`
  }).join('')
  const thermos = (puzzle.thermos ?? []).map((thermo) => {
    const points = thermo.cells.map((index) => centerOf(puzzle, index)).join(' ')
    const bulb = centerOf(puzzle, thermo.cells[0]).split(' ')
    return `<polyline points="${points}" fill="none" stroke="currentColor" stroke-width="0.28" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${bulb[0]}" cy="${bulb[1]}" r="0.36" fill="currentColor"/>`
  }).join('')
  if (!diagonal && !cages && !arrows && !thermos) return ''
  return `<defs><marker id="${markerId}" markerUnits="userSpaceOnUse" markerWidth="0.42" markerHeight="0.42" refX="0.32" refY="0.21" orient="auto"><path d="M0 0 L0.42 0.21 L0 0.42 Z" fill="currentColor"/></marker></defs>${diagonal}<g class="cage-lines">${cages}</g><g class="arrow-lines">${arrows}</g><g class="thermo-lines">${thermos}</g>`
}

function centerOf(puzzle, index) {
  const cell = puzzle.cells[index]
  return `${cell.col + 0.5} ${cell.row + 0.5}`
}
