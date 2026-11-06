export function bit(digit: number): number {
  return 1 << (digit - 1)
}

export function maskThrough(digits: number): number {
  return (1 << digits) - 1
}

export function popcount(mask: number): number {
  let count = 0
  let rest = mask
  while (rest) {
    rest &= rest - 1
    count++
  }
  return count
}

export function digitFromBit(singleBit: number): number {
  return 32 - Math.clz32(singleBit)
}

export function digitsIn(mask: number): number[] {
  const digits: number[] = []
  let rest = mask
  while (rest) {
    const lowest = rest & -rest
    digits.push(digitFromBit(lowest))
    rest ^= lowest
  }
  return digits
}
