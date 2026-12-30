import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { STAGES, roster } from '../src/game/content.ts'
import { enemySprite } from '../src/ui/enemies.ts'
import { loadHeroes } from '../tools/characters.ts'
import { seedRandom } from './helpers.ts'

const heroes = loadHeroes()
const page = readFileSync('dist/index.html', 'utf8')
const script = readFileSync('dist/assets/game.js', 'utf8')

// Exercise the shipped script without a browser dependency. Only emulate the DOM it uses.
class TestElement {
  id = ''
  tag = ''
  title = ''
  textContent = ''
  hidden = false
  disabled = false
  open = false
  isConnected = true
  children: TestElement[] = []
  attributes = new Map<string, string>()
  dataset: Record<string, string> = {}
  style = { setProperty: (key: string, value: string) => this.attributes.set(key, value) }
  classes = new Set<string>()
  classList = {
    add: (name: string) => this.classes.add(name),
    remove: (name: string) => this.classes.delete(name),
    toggle: (name: string, on: boolean) => on ? this.classes.add(name) : this.classes.delete(name),
    contains: (name: string) => this.classes.has(name),
  }
  onclick?: () => void
  private html = ''
  private parts = new Map<string, TestElement>()

  set className(value: string) { this.classes = new Set(value.split(' ')) }
  set innerHTML(value: string) {
    this.html = value
    this.replaceChildren()
  }
  get innerHTML() { return this.html }
  setAttribute(name: string, value: string) { this.attributes.set(name, value) }
  getAttribute(name: string) { return this.attributes.get(name) }
  append(...children: TestElement[]) { this.children.push(...children) }
  replaceChildren(...children: TestElement[]) { this.children = children }
  click() {
    assert(!this.disabled && this.onclick, this.title || this.id)
    this.onclick()
  }
  focus() {}
  remove() {}
  showModal() { this.open = true }
  close() { this.open = false }
  getBoundingClientRect() { return { left: 70, top: 125, width: 300, height: 300 } }
  querySelector(selector: string) {
    if (selector === 'svg') return this
    assert(this.html.includes('class="' + selector.slice(1) + '"'), selector)
    if (!this.parts.has(selector)) this.parts.set(selector, new TestElement())
    return this.parts.get(selector)!
  }
}

function boot() {
  const elements = new Map<string, TestElement>()
  function find(selector: string): TestElement {
    const existing = elements.get(selector)
    if (existing) return existing
    const element = new TestElement()
    element.id = selector.slice(1)
    elements.set(selector, element)
    return element
  }
  const document = {
    querySelector: find,
    querySelectorAll: (selector: string) => selector.includes('#end') ? [find('#end')] : [],
    createElement(tag: string) {
      const element = new TestElement()
      element.tag = tag
      return element
    },
    addEventListener() {},
  }
  let frame: FrameRequestCallback | undefined
  const timers: (() => void)[] = []
  runInNewContext(script, {
    document,
    Math,
    setTimeout(callback: () => void) { timers.push(callback) },
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame(callback: FrameRequestCallback) {
      frame = callback
      return 1
    },
    cancelAnimationFrame() { frame = undefined },
  })
  return {
    find,
    flushTimers() {
      while (timers.length) timers.shift()?.()
    },
    advance(time: number) {
      assert(frame)
      frame(time)
    },
    hasFrame: () => !!frame,
  }
}

test('portraits and the map use relative assets and expose three starting locations', () => {
  const { find } = boot()
  const portraits = find('#portraits').children
  assert.equal(portraits.length, heroes.length)
  for (const [index, hero] of heroes.entries()) {
    const html = portraits[index]!.innerHTML
    assert(html.includes(`${hero.maxHp} HP`))
    const sources = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1])
    assert.deepEqual(sources, [hero.portrait, hero.startingArtifact.icon])
  }
  portraits[0]!.click()
  const paths = find('#paths')
  assert.equal(paths.children.filter((button) => !button.disabled).length, 3)
  assert.equal(find('#mapArtifacts').children.length, STAGES)
  for (const [index, room] of paths.children.entries()) {
    const kind = room.innerHTML.match(/href="#room-(\w+)"/)?.[1]
    assert(kind && page.includes(`id="room-${kind}"`))
    assert.equal(room.disabled, index >= 3)
    assert.equal(room.getAttribute('aria-label'), room.title)
    if (kind !== 'boss') assert(paths.innerHTML.includes(`data-from="${index}"`))
  }
})

test('bestiary navigation wraps around all enemies', () => {
  const { find } = boot()
  find('#portraits').children[0]!.click()
  find('#bestiary').click()
  assert(find('dialog').open && find('dialog').classList.contains('bestiary'))
  for (const site of roster) {
    assert(find('#entry').innerHTML.includes(site.name))
    assert(find('#specimen').innerHTML.includes(enemySprite(site)))
    find('#nextEnemy').click()
  }
  assert(find('#entry').innerHTML.includes(roster[0]!.name))
  find('#prevEnemy').click()
  assert(find('#entry').innerHTML.includes(roster.at(-1)!.name))
})

test('the deck, hand and discard use the same illustrations and boost indicators', () => {
  const { find } = boot()
  find('#portraits').children[0]!.click()
  find('#collection').click()
  const info = find('#info')
  const preview = info.children
  assert.equal(find('#dialogTitle').textContent, 'Ваша колода · 10')
  assert.deepEqual(preview.map((card) => card.children[0]?.textContent), ['×5', '×3', '×2'])
  find('dialog').close()
  find('#paths').children[0]!.click()
  for (const [index, card] of preview.entries()) {
    const handCard = find('#hand').children[index]!
    assert.equal(card.tag, 'div')
    assert.equal(card.onclick, undefined)
    assert.equal(card.innerHTML, handCard.innerHTML)
    assert(card.innerHTML.includes('class="art"'))
    assert.equal(card.classes.has('boosted'), handCard.classes.has('boosted'))
  }
  find('#deck').click()
  assert.equal(info.children.length, 3)
  find('dialog').close()
  find('#discard').click()
  assert.equal(info.innerHTML, 'Пока пусто')
  assert(!find('dialog').classList.contains('deckView'))
  find('dialog').close()
  find('#hand').children[0]!.click()
  find('#discard').click()
  assert.equal(info.children.length, 1)
  assert(info.children[0]?.title.includes('Шип розы'))
})

test('Igor throws once and a second card can interrupt the pass', () => {
  const { find, advance, hasFrame } = boot()
  const index = heroes.findIndex((hero) => hero.animation === 'igor')
  assert(index >= 0)
  find('#portraits').children[index]!.click()
  find('#paths').children[0]!.click()
  const joint = (name: string) => find('#fighter').querySelector('.qb-' + name)
  const hits = () => find('.field').children.filter((child) => child.classes.has('impact')).length
  find('#hand').children[0]!.click()
  const sleeve = joint('shoulder')
  const ready = sleeve.getAttribute('transform')
  advance(300)
  const raised = sleeve.getAttribute('transform')
  assert(raised && !raised.includes('scale('))
  assert.notEqual(ready, raised)
  assert.equal(joint('ball').getAttribute('opacity'), '1')
  advance(500)
  assert.notEqual(sleeve.getAttribute('transform'), raised)
  assert.equal(joint('ball').getAttribute('opacity'), '0')
  assert.equal(joint('flight').getAttribute('opacity'), '1')
  assert.equal(hits(), 0)
  advance(810)
  assert.equal(hits(), 1)
  advance(840)
  assert.equal(sleeve.getAttribute('transform'), ready)
  advance(950)
  assert.equal(hits(), 1)
  assert(!hasFrame())
  find('#hand').children[2]!.click()
  advance(180)
  find('#hand').children[0]!.click()
  assert.equal(hits(), 2)
  assert(!hasFrame())
})

test('reward and rare cards keep their artwork when added to the deck', (t) => {
  // This route starts at Amber, with a secret room immediately behind it.
  seedRandom(t, 10829)
  const { find, flushTimers } = boot()
  const tanya = heroes.findIndex((hero) => hero.key === 'tanya')
  find('#portraits').children[tanya]!.click()
  find('#paths').children[1]!.click()
  for (const sequence of [[0, 2, 0], [0, 0, 1], [0, 1]]) {
    for (const index of sequence) find('#hand').children[index]!.click()
    if (!find('#end').disabled) {
      find('#end').click()
      assert(find('#end').disabled)
    }
    flushTimers()
  }
  assert(find('dialog').classes.has('reward'))
  const option = find('#options').children[2]!.children[0]!
  assert(option.classes.has('newCard'))
  option.click()
  find('#paths').children[4]!.click()
  assert(find('dialog').classes.has('treasure'))
  const loot = find('#lootArt').children[0]!
  assert(loot.classes.has('rareCard'))
  find('dialog').close()
  find('#collection').click()
  const deck = find('#info').children
  assert.equal(deck.length, 5)
  for (const [index, original] of [option, loot].entries()) {
    const preview = deck[3 + index]!
    assert.equal(preview.innerHTML, original.innerHTML)
    assert.equal(preview.getAttribute('--x'), original.getAttribute('--x'))
    assert.equal(preview.getAttribute('--y'), original.getAttribute('--y'))
    assert.equal(preview.onclick, undefined)
  }
})
