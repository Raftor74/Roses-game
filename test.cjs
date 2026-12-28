const assert = require('node:assert/strict')
let seed = 2026
const math = Object.create(Math)
math.random = () => {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
const fs = require('node:fs')
const vm = require('node:vm')
const { build } = require('./tools/characters.cjs')
const catalog = build(true)
const context = vm.createContext({ Math: math })
for (const filename of [
  'assets/js/characters.js',
  'assets/js/content.js',
  'assets/js/battle.js',
  'assets/js/actors.js',
]) {
  vm.runInContext(fs.readFileSync(__dirname + '/' + filename, 'utf8'), context, { filename })
}
const { Battle, Journey, cards } = vm.runInContext('({Battle, Journey, cards})', context)

let b = new Battle()
b.play(2)
assert.equal(b.energy, 3)
b.play(0)
b.play(0)
b.play(1)
b.play(1)
assert.equal(b.enemy, 64)
assert.equal(b.block, 7)
assert.equal(b.energy, 0)
b.nextTurn()
assert.equal(b.hp, 29)
assert.equal(b.block, 0)
b.play(b.hand.indexOf(2))
assert.equal(b.hp, 32)
b.nextTurn()
assert.equal(b.discard.length, 0)
assert.equal(b.deck.length, 5)
while (!b.over) b.nextTurn()
assert.equal(b.hp, 0)
assert.equal(b.canPlay(0), false)
let wins = 0
for (let i = 0; i < 10000; i++) {
  b = new Battle()
  while (!b.over && b.turn < 20) {
    while (b.energy && !b.over) {
      const choice = [0, 1, 2].map((id) => b.hand.indexOf(id)).find((j) => b.canPlay(j))
      if (choice === undefined) break
      b.play(choice)
    }
    assert.equal([...b.hand, ...b.deck, ...b.discard].sort().join(''), '0000011122')
    b.nextTurn()
  }
  assert(b.over)
  if (!b.enemy) wins++
}
console.log('Aggressive strategy wins:', wins, '/ 10000')
assert(wins > 8000)
b = new Battle()
b.busy = true
b.play(0)
assert.equal(b.energy, 3)
b.busy = false
b.play(1)
b.play(3)
b.nextTurn()
assert.equal(b.hp, 32)
assert.equal(b.block, 0)
b.enemy = 8
b.play(b.hand.indexOf(0))
assert.equal(b.enemy, 0)
assert.equal(b.canPlay(0), false)
b.nextTurn()
assert.equal(b.turn, 2)
console.log('Battle checks passed')
for (const [hero, definition] of catalog.entries()) {
  const trial = new Journey(hero)
  assert.equal(trial.enter(5), undefined)
  const first = trial.enter(0)
  first.play(0)
  first.play(0)
  first.play(1)
  const bonus = (type) =>
    definition.startingArtifact.type === type ? definition.startingArtifact.bonus : 0
  assert.equal(first.enemy, Math.max(0, 42 - 2 * (8 + bonus('attack'))))
  assert.equal(first.block, first.enemy === 0 && 8 + bonus('attack') >= 42 ? 0 : 7 + bonus('defense'))
  assert.equal(first.amount(2), 5 + bonus('heal'))
  assert.equal(first.maxHp, definition.maxHp)
  assert(vm.runInContext(`heroArt(heroes[${hero}])`, context).includes(definition.sprite))
  for (const path of [
    [0, 2, 5],
    [0, 3, 5],
    [1, 3, 5],
    [1, 4, 5],
  ]) {
    let won = 0
    for (let i = 0; i < 500; i++) {
      const trip = new Journey(hero)
      for (const index of path) {
        const fight = trip.enter(index)
        assert.equal(fight.hp, trip.hp)
        assert.equal(fight.hand.length + fight.deck.length, trip.deck.length)
        if (index > 1) assert(fight.hand.includes(trip.deck.at(-1)))
        assert.equal(trip.enter(index), undefined)
        while (!fight.over && fight.turn < 20) {
          while (!fight.over) {
            const card = fight.hand
              .map((_, j) => j)
              .filter((j) => fight.canPlay(j))
              .sort((a, b) => cards[fight.hand[a]].kind - cards[fight.hand[b]].kind)[0]
            if (card === undefined) break
            fight.play(card)
          }
          fight.nextTurn()
        }
        assert(fight.over)
        trip.complete(fight)
        if (!fight.hp) break
        if (index !== 5) {
          assert.equal(trip.rewards.length, 3)
          assert.equal(trip.enter(trip.available[0]), undefined)
          const choice = trip.rewards[i % 3]
          assert(!trip.deck.includes(choice))
          assert(trip.takeReward(choice))
          assert(!trip.takeReward(choice))
          assert.equal(trip.deck.length, 10 + trip.path.length)
        } else assert.equal(trip.rewards.length, 0)
        assert.equal(trip.hp, Math.min(definition.maxHp, fight.hp + fight.site.heal))
      }
      assert.equal(trip.available.length, 0)
      if (trip.hp) won++
    }
    console.log(hero, path, won, '/ 500')
    if (definition.maxHp >= 32) assert(won > 0)
  }
}

// Swapping the item must move the bonus independently of the character.
for (const [hero, definition] of catalog.entries()) {
  const trip = new Journey(hero)
  trip.artifact = { type: 'heal', bonus: 3 }
  const battle = trip.enter(0)
  assert.equal(battle.amount(0), 8)
  assert.equal(battle.amount(1), 7)
  assert.equal(battle.amount(2), 8)
  const none = new Journey(hero)
  none.artifact = null
  const basic = none.enter(0)
  assert.equal(basic.amount(0), 8)
  assert.equal(basic.amount(1), 7)
}
console.log('Artifact checks passed')
for (const [hero, definition] of catalog.entries()) {
  const item = new Journey(hero).artifact
  for (let id = 3; id < cards.length; id++) {
    const c = cards[id]
    const fight = new Battle(item)
    fight.hand = [id]
    fight.energy = c.cost - 1
    fight.maxHp = 1000
    fight.enemy = 1000
    fight.hp = 15
    assert(!fight.canPlay(0))
    fight.energy = c.cost
    assert(fight.canPlay(0))
    fight.play(0)
    const expected = [0, 0, 0]
    expected[c.kind] = Math.min(
      c.kind === 2 ? 985 : c.kind === 0 ? 1000 : Infinity,
      c.value + (item.type === c.type ? item.bonus : 0)
    )
    if (c.extra) expected[c.extra.kind] = c.extra.value
    assert.deepEqual([1000 - fight.enemy, fight.block, fight.hp - 15], expected)
    assert.equal(fight.energy, 0)
    assert.equal(fight.discard[0], id)
  }
}
console.log('Reward cards passed')

// Check paths resolved by the browser and the generated catalog.
const path = require('node:path')
const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8')
const page = read('index.html')
const resources = new Set()
function checkResource(url, base = 'index.html') {
  const file = path.posix.join(path.posix.dirname(base), decodeURIComponent(url))
  assert(file.startsWith('assets/'), 'Resource outside assets: ' + file)
  assert(fs.statSync(path.join(__dirname, file)).isFile(), file)
  resources.add(file)
}
for (const [, file] of page.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  checkResource(file)
  if (file.endsWith('.css')) {
    for (const [, url] of read(file).matchAll(/url\(["']?([^)"']+)["']?\)/g)) checkResource(url, file)
  }
}
// Exercise the actual selection markup. Relative image URLs must resolve from
// index.html, not from assets/css/ where journey.css lives.
const portraits = []
context.document = {
  querySelector: (selector) =>
    selector === '#portraits' ? { append: (button) => portraits.push(button) } : {},
  createElement: () => ({ style: { setProperty() {} } }),
  addEventListener() {},
}
vm.runInContext(read('assets/js/game.js'), context)
assert.equal(portraits.length, catalog.length)
for (const [index, hero] of catalog.entries()) {
  const sources = [...portraits[index].innerHTML.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(
    (m) => m[1]
  )
  assert.deepEqual(sources, [hero.portrait, hero.startingArtifact.icon])
  for (const url of sources) checkResource(url)
  checkResource(hero.sprite)
}
function checkFolder(folder) {
  for (const entry of fs.readdirSync(path.join(__dirname, folder), { withFileTypes: true })) {
    const file = folder + '/' + entry.name
    if (entry.isDirectory()) checkFolder(file)
    else if (/\.(png|jpe?g|webp)$/i.test(file))
      assert(resources.has(file), 'Unreferenced asset: ' + file)
  }
}
checkFolder('assets')
console.log('Resource checks passed')

// Advance the pass without real timers, including a card played during the throw.
let nextFrame
const passContext = vm.createContext({
  performance: { now: () => 0 },
  requestAnimationFrame: (callback) => {
    nextFrame = callback
    return 1
  },
  cancelAnimationFrame: () => {
    nextFrame = null
  },
})
vm.runInContext(read('assets/js/pass.js'), passContext)
const avatar = vm.runInContext("footballPlayer('battle.png')", context)
const joints = new Map()
const svg = {
  isConnected: true,
  getBoundingClientRect: () => ({ width: 300, left: 70, top: 125 }),
  querySelector(selector) {
    assert(avatar.includes('class="' + selector.slice(1) + '"'))
    const joint = {
      setAttribute(name, value) {
        this[name] = value
      },
    }
    joints.set(selector, joint)
    return joint
  },
}
const fighter = { querySelector: () => svg, classList: { add() {}, remove() {} } }
const enemy = { getBoundingClientRect: () => ({ width: 305, height: 280, left: 720, top: 145 }) }
let hits = 0
passContext.quarterbackPass(fighter, enemy, () => hits++)
const sleeve = joints.get('.qb-shoulder')
const readySleeve = sleeve.transform
nextFrame(300)
const raisedSleeve = sleeve.transform
assert.notEqual(raisedSleeve, readySleeve)
assert(!raisedSleeve.includes('scale('))
assert.equal(joints.get('.qb-ball').opacity, 1)
nextFrame(500)
assert.notEqual(sleeve.transform, raisedSleeve)
assert.equal(joints.get('.qb-ball').opacity, 0)
assert.equal(joints.get('.qb-flight').opacity, 1)
assert.equal(hits, 0)
nextFrame(810)
assert.equal(hits, 1)
nextFrame(840)
assert.equal(sleeve.transform, readySleeve)
nextFrame(950)
assert.equal(hits, 1)
assert.equal(nextFrame, null)
passContext.quarterbackPass(fighter, enemy, () => hits++)
nextFrame(180)
fighter.stopPass()
assert.equal(hits, 2)
assert.equal(nextFrame, null)
console.log('Pass animation checks passed')
