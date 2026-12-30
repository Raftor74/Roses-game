import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { STAGES, roster, treasures } from '../src/game/content.ts'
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
  scrolls = 0
  scrollWidth = 0
  clientWidth = 0
  scrollLeft = 0
  tabIndex = 0
  resize?: () => void
  onscroll?: () => void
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
  scrollTo({ left }: ScrollToOptions) {
    this.scrollLeft = left ?? 0
    this.onscroll?.()
  }
  scrollIntoView() { this.scrolls++ }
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

function boot(reducedMotion = false) {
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
    querySelector: (selector: string) => selector === '.room.open'
      ? find('#paths').children.find((room) => !room.disabled)
      : find(selector),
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
    ResizeObserver: class {
      notify: () => void
      constructor(notify: () => void) { this.notify = notify }
      observe(element: TestElement) { element.resize = this.notify }
    },
    setTimeout(callback: () => void) { timers.push(callback) },
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: reducedMotion }),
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
  assert.equal(find('#mapArtifacts').children.length, treasures.length + 1)
  assert.equal(paths.getAttribute('--stages'), String(STAGES))
  assert.equal(find('#step').textContent, 'Этап 1 из 13 · Выберите путь')
  assert.equal(paths.children[0]!.scrolls, 1)
  find('#step').click()
  assert.equal(paths.children[0]!.scrolls, 2)
  for (const [index, room] of paths.children.entries()) {
    const kind = room.innerHTML.match(/href="#room-(\w+)"/)?.[1]
    assert(kind && page.includes(`id="room-${kind}"`))
    assert.equal(room.disabled, index >= 3)
    assert.equal(room.getAttribute('aria-label'), room.title)
    if (kind !== 'boss') assert(paths.innerHTML.includes(`data-from="${index}"`))
  }
})

test('mobile hero selection follows swipes, buttons and rotation without starting a journey', () => {
  const { find } = boot()
  const track = find('#portraits')
  const pages = find('#heroPages').children
  assert.equal(pages.length, heroes.length)
  track.clientWidth = 390
  track.scrollWidth = 390 + 300 * (heroes.length - 1)
  track.resize!()
  assert.equal(pages[0]!.getAttribute('aria-current'), 'true')
  track.scrollLeft = 300
  track.onscroll!()
  assert.equal(pages[1]!.getAttribute('aria-current'), 'true')
  find('#prevHero').click()
  assert.equal(track.scrollLeft, 0)
  find('#prevHero').click()
  assert.equal(track.scrollLeft, track.scrollWidth - track.clientWidth)
  assert.equal(pages.at(-1)!.getAttribute('aria-current'), 'true')
  find('#nextHero').click()
  assert.equal(track.scrollLeft, 0)
  find('#nextHero').click()
  assert.equal(track.scrollLeft, 300)
  const last = heroes.length - 1
  pages[last]!.click()
  assert.equal(track.scrollLeft, 300 * last)
  // Browsers can scroll to a new snap point before delivering the resize.
  track.clientWidth = 320
  track.scrollWidth = 320 + 210 * (heroes.length - 1)
  track.scrollLeft = 210 * last
  track.onscroll!()
  track.resize!()
  assert.equal(track.scrollLeft, 210 * last)
  assert.equal(pages[last]!.getAttribute('aria-current'), 'true')
  assert.equal(track.children[0]!.tabIndex, -1)
  assert.equal(track.children[last]!.tabIndex, 0)
  assert(find('#map').hidden)
  track.children[last]!.click()
  assert(!find('#map').hidden)
  assert(find('#status').innerHTML.includes(heroes[last]!.name))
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

test('Anyuta’s whip shows a single heal at contact, only if HP was recovered', (t) => {
  seedRandom(t, 9)
  const { find, advance, flushTimers, hasFrame } = boot()
  const index = heroes.findIndex((hero) => hero.key === 'anyuta')
  const portrait = find('#portraits').children[index]!
  assert.match(portrait.innerHTML, /Плётка/)
  assert.match(portrait.innerHTML, /Крадёт до\s2\sHP при ударе/)
  portrait.click()
  find('#paths').children.find((room) => !room.disabled && room.classes.has('elite'))!.click()
  const fighter = find('#fighter')
  const line = fighter.querySelector('.whip-line')
  const heals = () => find('.field').children.filter((child) => child.textContent === '+2 ♥').length
  assert.equal(find('#who').textContent, 'Анюта')
  assert.equal(find('#life').textContent, '35 / 35')
  find('#hand').children[0]!.click()
  assert.equal(fighter.dataset.motion, 'whip')
  assert(!fighter.classes.has('stealing'))
  advance(950)
  assert.equal(heals(), 0)
  find('#end').click()
  flushTimers()
  assert.equal(find('#life').textContent, '25 / 35')

  find('#hand').children[0]!.click()
  assert(fighter.classes.has('inFlight') && fighter.classes.has('stealing'))
  const coil = line.getAttribute('d')
  assert(coil)
  advance(300)
  assert.notEqual(line.getAttribute('d'), coil)
  assert.equal(heals(), 0)
  advance(450)
  assert.equal(heals(), 1)
  assert.equal(find('#life').textContent, '27 / 35')
  advance(640)
  assert(Number(fighter.querySelector('.whip-heart').getAttribute('opacity')) > 0)
  advance(950)
  assert(!fighter.classes.has('inFlight'))
  assert(!hasFrame())
  assert.equal(heals(), 1)

  // Playing a shield before the next lash lands still resolves its heal once.
  find('#hand').children[0]!.click()
  advance(100)
  find('#hand').children[0]!.click()
  assert.equal(heals(), 2)
  assert.equal(find('#life').textContent, '29 / 35')
  assert.equal(fighter.dataset.motion, 'guard')
  assert(!fighter.classes.has('stealing'))
  assert(!hasFrame())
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

function startPolina({ find }: ReturnType<typeof boot>) {
  const index = heroes.findIndex((hero) => hero.key === 'polina')
  const portrait = find('#portraits').children[index]!
  assert.match(portrait.innerHTML, /Сова/)
  portrait.click()
  find('#paths').children.find((room) => !room.disabled && room.classes.has('elite'))!.click()
  assert.equal(find('#who').textContent, 'Полина')
  assert.equal(find('#life').textContent, '35 / 35')
  assert.equal(find('#power').textContent, '4')
  assert.equal(find('#energyMax').textContent, '/4')
  assert.equal(find('#battleArtifacts').children[0]!.dataset.motion, 'boost')
}

test('Polina’s owl flaps, hits once, returns and resolves a second attack on interruption', () => {
  const game = boot()
  const { find, advance, hasFrame } = game
  startPolina(game)
  const fighter = find('#fighter')
  const hits = () => find('.field').children.filter((child) => child.classes.has('impact')).length
  find('#hand').children[0]!.click()
  assert(fighter.classes.has('inFlight'))
  const wing = fighter.querySelector('.owl-near')
  const owl = fighter.querySelector('.owl-flight')
  advance(90)
  const raised = wing.getAttribute('transform')
  const launch = owl.getAttribute('transform')
  advance(270)
  assert.notEqual(wing.getAttribute('transform'), raised)
  assert.notEqual(owl.getAttribute('transform'), launch)
  assert.equal(hits(), 0)
  advance(600)
  assert.equal(hits(), 1)
  advance(950)
  assert(fighter.classes.has('inFlight'))
  advance(1300)
  assert(!fighter.classes.has('inFlight'))
  assert(!hasFrame())
  assert.equal(hits(), 1)
  find('#hand').children[2]!.click()
  advance(150)
  find('#hand').children[0]!.click()
  assert.equal(fighter.dataset.motion, 'guard')
  assert(!fighter.classes.has('inFlight'))
  assert(!hasFrame())
  assert.equal(hits(), 2)
})

test('with reduced motion Polina hits immediately and the owl stays perched', () => {
  const game = boot(true)
  const { find, hasFrame, flushTimers } = game
  startPolina(game)
  find('#hand').children[0]!.click()
  assert(!hasFrame())
  assert(!find('#fighter').classes.has('inFlight'))
  assert.equal(find('#plant').dataset.motion, 'hurt')
  find('#end').click()
  flushTimers()
  assert.equal(find('#power').textContent, '3')
  assert.equal(find('#energyMax').textContent, '/3')
})

function beatFirstElite({ find, flushTimers }: ReturnType<typeof boot>) {
  const tanya = heroes.findIndex((hero) => hero.key === 'tanya')
  find('#portraits').children[tanya]!.click()
  find('#paths').children.find((room) => !room.disabled && room.classes.has('elite'))!.click()
  assert.match(find('#round').textContent, /1\/13$/)
  for (const sequence of [[0, 2, 0], [0, 0, 1], [1]]) {
    for (const index of sequence) find('#hand').children[index]!.click()
    if (!find('#end').disabled) {
      find('#end').click()
      assert(find('#end').disabled)
    }
    flushTimers()
  }
  assert(find('dialog').classes.has('reward'))
  assert.equal(find('#accept').textContent, 'Не брать карту')
  assert(!find('#accept').hidden)
}

test('both reward dialogs allow continuing without adding a card', (t) => {
  // The Forest Fang guards a hideout containing a rare card.
  seedRandom(t, 9)
  const game = boot()
  const { find } = game
  beatFirstElite(game)
  find('#accept').click()
  assert.equal(find('#mapArtifacts').children.filter((slot) => slot.classes.has('relic')).length, 2)
  assert.equal(find('#step').textContent, 'Этап 2 из 13 · Выберите путь')
  find('#paths').children.find((room) => !room.disabled && room.classes.has('secret'))!.click()
  assert.equal(find('#cancel').textContent, 'Не брать карту')
  assert(!find('#cancel').hidden)
  find('#cancel').click()
  assert.equal(find('#step').textContent, 'Этап 3 из 13 · Выберите путь')
  find('#collection').click()
  assert.equal(find('#dialogTitle').textContent, 'Ваша колода · 10')
  assert(find('#cancel').hidden)
  find('dialog').close()
  find('#paths').children.find((room) => !room.disabled)!.click()
  assert.match(find('#round').textContent, /3\/13$/)
})

test('reward and rare cards keep their artwork when added to the deck', (t) => {
  seedRandom(t, 9)
  const game = boot()
  const { find } = game
  beatFirstElite(game)
  const option = find('#options').children[2]!.children[0]!
  assert(option.classes.has('newCard'))
  option.click()
  find('#paths').children.find((room) => !room.disabled && room.classes.has('secret'))!.click()
  assert(find('dialog').classes.has('treasure'))
  const loot = find('#lootArt').children[0]!
  assert(loot.classes.has('rareCard'))
  assert.equal(find('#accept').textContent, 'Взять карту')
  find('#accept').click()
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
