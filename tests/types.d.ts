declare module 'node:test' {
  export interface TestOptions {
    timeout?: number
  }
  export function test(name: string, fn: () => void | Promise<void>): void
  export function test(name: string, options: TestOptions, fn: () => void | Promise<void>): void
}

declare module 'node:assert/strict' {
  interface Assert {
    equal(actual: unknown, expected: unknown, message?: string): void
    notEqual(actual: unknown, expected: unknown, message?: string): void
    ok(value: unknown, message?: string): void
    deepEqual(actual: unknown, expected: unknown, message?: string): void
    throws(fn: () => unknown, expected?: RegExp | string, message?: string): void
  }
  const assert: Assert
  export default assert
}
