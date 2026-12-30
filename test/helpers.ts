import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import { cards } from '../src/game/content.ts'

export function seedRandom(t: TestContext, seed = 2026) {
  const original = Math.random
  t.after(() => { Math.random = original })
  Math.random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function card(name: string) {
  const match = cards.find((item) => item.name === name)
  assert(match, name)
  return match
}
