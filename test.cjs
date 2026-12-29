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
  'assets/js/tactics.js',
  'assets/js/battle.js',
  'assets/js/journey.js',
  'assets/js/actors.js',
  'assets/js/enemies.js',
]) {
  vm.runInContext(fs.readFileSync(__dirname + '/' + filename, 'utf8'), context, { filename })
}
const { Battle, Journey, cards, STAGES, treasures, rareIds } = vm.runInContext(
  '({ Battle, Journey, cards, STAGES, treasures, rareIds })',
  context
)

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
const layouts = new Set()
for (let i = 0; i < 250; i++) {
  const { available, sites } = new Journey(0)
  assert.equal(available.length, 3)
  assert.equal(new Set(sites.map((site) => site.place)).size, sites.length)
  assert.equal(sites.filter((site) => site.kind === 'secret').length, 2)
  assert.equal(sites.filter((site) => site.kind === 'boss').length, 1)
  const reachable = new Set(available)
  for (const site of sites) {
    assert(reachable.has(site.id))
    assert.equal(site.next.length === 0, site.kind === 'boss')
    assert(site.stage >= STAGES - 2 || site.next.length >= 2)
    assert.equal(site.next.length, new Set(site.next).size)
    assert(site.x > 0 && site.x < 100 && site.y > 0 && site.y < 100)
    for (const id of site.next) {
      assert.equal(sites[id].stage, site.stage + 1)
      assert(site.kind !== 'secret' || sites[id].kind !== 'secret')
      reachable.add(id)
    }
  }
  assert.equal(sites.at(-1).stage, STAGES - 1)
  layouts.add(sites.map((room) => room.kind + room.next.join(',')).join('|'))
}
assert(layouts.size > 100)
console.log('Route generation passed')

const found = new Set()
for (const [hero, definition] of catalog.entries()) {
  const trial = new Journey(hero)
  assert.equal(trial.hp, definition.maxHp)
  assert.equal(trial.enter(trial.sites.length - 1), undefined)
  const first = trial.enter(trial.available[0])
  assert.equal(first.hp, definition.maxHp)
  assert.equal(first.canPlay(2), false)
  first.play(0)
  first.play(0)
  first.play(1)
  const bonus = (type) =>
    definition.startingArtifact.type === type ? definition.startingArtifact.bonus : 0
  assert.equal(first.enemy, Math.max(0, first.site.hp - 2 * (8 + bonus('attack'))))
  assert.equal(first.block, 8 + bonus('attack') >= first.site.hp ? 0 : 7 + bonus('defense'))
  assert.equal(first.amount(2), 5 + bonus('heal'))
  assert.equal(first.maxHp, definition.maxHp)
  first.hp--
  first.apply(2, first.amount(2))
  assert.equal(first.hp, definition.maxHp)
  assert(vm.runInContext(`heroArt(heroes[${hero}])`, context).includes(definition.sprite))

  let won = 0
  for (let i = 0; i < 1000; i++) {
    const trip = new Journey(hero)
    while (trip.available.length) {
      const index = trip.available[Math.floor(math.random() * trip.available.length)]
      const site = trip.sites[index]
      const before = trip.hp
      const deckSize = trip.deck.length
      const items = trip.artifacts.length
      const fight = trip.enter(index)
      assert.equal(trip.enter(index), undefined)
      if (site.kind === 'secret') {
        assert.equal(trip.active, null)
        assert.equal(trip.hp, before)
        assert.equal(trip.rewards.length, 0)
        if (fight.artifact) {
          assert.equal(trip.artifacts.at(-1), fight.artifact)
          assert.equal(trip.deck.length, deckSize)
          found.add(fight.artifact)
        } else {
          assert(rareIds.includes(fight.card))
          assert.equal(cards[fight.card].cost, 3)
          assert.equal(trip.deck.at(-1), fight.card)
          assert.equal(trip.artifacts.length, items)
          found.add(fight.card)
        }
        continue
      }
      assert.equal(fight.hp, before)
      assert.equal(fight.hand.length + fight.deck.length, deckSize)
      if (deckSize > 10) assert(fight.hand.includes(trip.deck.at(-1)))
      assert.equal(trip.enter(site.next[0]), undefined)
      while (!fight.over && fight.turn < 30) {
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
      const reward = trip.complete(fight)
      assert.equal(trip.hp, fight.hp)
      assert.equal(trip.complete(fight), undefined)
      if (!fight.hp || site.kind === 'boss') {
        assert.equal(trip.artifacts.length, items)
        assert.equal(trip.available.length, 0)
        assert.equal(trip.rewards.length, 0)
        break
      }
      if (site.kind === 'elite') {
        assert.equal(trip.artifacts.at(-1), reward)
        assert.equal(trip.artifacts.length, items + 1)
      } else assert.equal(trip.artifacts.length, items)
      assert.equal(trip.rewards.length, 3)
      assert(trip.rewards.every((id, kind) => cards[id].kind === kind && !rareIds.includes(id)))
      assert.equal(trip.enter(trip.available[0]), undefined)
      assert(!trip.takeReward(rareIds[0]))
      const choice = trip.rewards[i % 3]
      assert(trip.takeReward(choice))
      assert(!trip.takeReward(choice))
      assert.equal(trip.deck.length, deckSize + 1)
    }
    assert.equal(new Set(trip.artifacts.map((item) => item.name)).size, trip.artifacts.length)
    if (trip.hp) {
      assert.equal(trip.path.length, STAGES)
      assert.equal(trip.sites[trip.path.at(-1)].kind, 'boss')
      won++
    }
  }
  console.log(definition.name, won, '/ 1000 journeys won')
  if (definition.maxHp >= 32) assert(won > 0)
}
assert.equal(found.size, treasures.length + rareIds.length)

// Check stacked effects, both opening bonuses and an independent fresh run.
const boosted = new Battle([...treasures, { type: 'attack', bonus: 1 }])
assert.equal(boosted.amount(0), 10)
assert.equal(boosted.amount(1), 8)
assert.equal(boosted.amount(2), 7)
assert.equal(boosted.amount(4), 27)
assert.equal(boosted.energy, 4)
assert.equal(boosted.block, 6)
boosted.hand = [rareIds[0]]
boosted.play(0)
assert.equal(boosted.enemy, boosted.site.hp - 37)
assert.equal(boosted.block, 11)
boosted.nextTurn()
assert.equal(boosted.energy, 3)
assert.equal(boosted.block, 0)
assert.equal(new Journey(0).artifacts.length, 1)

// Swapping the item must move the bonus independently of the character.
for (const [hero, definition] of catalog.entries()) {
  const trip = new Journey(hero)
  trip.artifacts = [{ type: 'heal', bonus: 3 }]
  const battle = trip.enter(0)
  assert.equal(battle.amount(0), 8)
  assert.equal(battle.amount(1), 7)
  assert.equal(battle.amount(2), 8)
  const none = new Journey(hero)
  none.artifacts = []
  const basic = none.enter(0)
  assert.equal(basic.amount(0), 8)
  assert.equal(basic.amount(1), 7)
}
console.log('Artifact checks passed')
for (const [hero, definition] of catalog.entries()) {
  const item = new Journey(hero).artifacts[0]
  for (let id = 3; id < cards.length; id++) {
    const c = cards[id]
    const fight = new Battle([item])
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

// An enemy chooses before the hand is dealt and never revises a visible plan.
const roster = vm.runInContext(
  `[...districts.map(site => ({...site, kind: 'fight'})),
    ...elites.map(site => ({...site, kind: 'elite'})), finalBoss]`,
  context
)
const versus = (skin, hp = 32) => new Battle([], roster.find(site => site.skin === skin), hp)
const bramble = versus('briar')
const opening = bramble.intent
assert(opening.attack && opening.block && !opening.heal)
bramble.play(0)
bramble.play(0)
assert.equal(bramble.intent, opening)
assert.equal(bramble.enemy, bramble.site.hp - 8)
bramble.nextTurn()
assert.equal(bramble.hp, 32)
assert.equal(bramble.enemyBlock, opening.block)
bramble.hand = [3, 8, 0]
bramble.play(0) // Needles cost zero. A fully absorbed hit must still consume armor.
assert.equal(bramble.enemyBlock, opening.block - 4)
assert.equal(bramble.enemy, bramble.site.hp - 8)
bramble.play(0) // The secondary hit on Frost also goes through the shield.
assert.equal(bramble.enemyBlock, 0)
assert.equal(bramble.enemy, bramble.site.hp - 8 - (9 - opening.block))
assert.equal(bramble.block, 7)
bramble.play(0)
bramble.nextTurn()
assert.equal(bramble.intent.attack, 0)
assert(bramble.intent.block > opening.block)
const safe = bramble.hp
bramble.nextTurn()
assert.equal(bramble.hp, safe)
assert(bramble.enemyBlock > 0)
bramble.nextTurn()
assert.equal(bramble.enemyBlock, 0)

const cautious = versus('moon')
const parrying = versus('moon')
const attacking = versus('moon')
for (const fight of [cautious, parrying, attacking]) {
  fight.apply(0, fight === attacking ? 16 : 8)
  if (fight === parrying) fight.apply(1, fight.attack)
  fight.nextTurn()
}
assert(parrying.attack > cautious.attack)
assert(attacking.intent.block && attacking.attack < cautious.attack)
assert.equal(versus('rose', 9).attack, 10)

const dew = versus('dew')
dew.apply(0, 17)
dew.nextTurn()
assert(dew.attack && dew.intent.heal)
const heal = dew.intent.heal
const injured = dew.enemy
dew.nextTurn()
assert.equal(dew.enemy, injured + heal)
assert.equal(dew.healsLeft, 0)
assert.equal(versus('dew').healsLeft, 1)
dew.apply(0, 23)
dew.nextTurn()
assert(!dew.intent.heal)
const dying = versus('willow')
dying.apply(0, dying.enemy - 1)
dying.nextTurn()
assert(dying.intent.heal && dying.intent.block && !dying.attack)
dying.play(dying.hand.indexOf(0))
assert.equal(dying.nextTurn(), undefined)
assert.equal(dying.enemy, 0)
assert.equal(dying.healsLeft, 1)

for (const site of roster) {
  const duel = new Battle([], site, 1000)
  const uses = duel.healsLeft
  let healed = 0
  for (let turn = 0; turn < 12; turn++) {
    const intent = duel.intent
    assert(intent.attack || intent.block || intent.heal)
    if (intent.heal) {
      assert.equal(intent.heal, site.heal)
      assert(duel.healsLeft > 0)
      assert(duel.enemy + intent.heal <= site.hp)
    }
    if (turn === 0) duel.apply(0, Math.ceil(site.hp / 2))
    const before = duel.hp
    const outcome = duel.nextTurn()
    assert.equal(before - duel.hp, intent.attack)
    assert.equal(duel.enemyBlock, intent.block)
    assert.equal(outcome.restored, intent.heal)
    if (intent.heal) {
      healed++
      assert(!duel.intent.heal)
    }
    if (intent.block) assert(!duel.intent.block)
    assert(duel.enemy <= site.hp)
    assert(duel.healsLeft >= 0)
  }
  assert.equal(healed, uses)
}
console.log('Enemy tactics and shield checks passed')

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
function testElement(id, tag) {
  const classes = new Set()
  return {
    id,
    tag,
    children: [],
    classList: {
      add(name) { classes.add(name) },
      remove(...names) { for (const name of names) classes.delete(name) },
      contains(name) { return classes.has(name) },
    },
    style: { setProperty(name, value) { this[name] = value } },
    get innerHTML() { return this.html },
    set innerHTML(html) {
      this.html = html
      this.replaceChildren()
    },
    getAttribute(name) { return this[name] },
    setAttribute(name, value) { this[name] = value },
    append(child) { this.children.push(child) },
    replaceChildren() { this.children = [] },
    showModal() { this.open = true },
    close() { this.open = false },
  }
}
const elements = new Map()
function querySelector(selector) {
  if (!elements.has(selector)) elements.set(selector, testElement(selector.slice(1)))
  return elements.get(selector)
}
context.document = {
  querySelector,
  createElement: (tag) => testElement(undefined, tag),
  addEventListener() {},
}
for (const name of ['artifacts', 'map', 'enemy-ui', 'game']) {
  vm.runInContext(read(`assets/js/${name}.js`), context, { filename: name + '.js' })
}
const portraits = querySelector('#portraits').children
assert.equal(portraits.length, catalog.length)
for (const [index, hero] of catalog.entries()) {
  assert(portraits[index].innerHTML.includes(`${hero.maxHp} HP`))
  const sources = [...portraits[index].innerHTML.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(
    (m) => m[1]
  )
  assert.deepEqual(sources, [hero.portrait, hero.startingArtifact.icon])
  for (const url of sources) checkResource(url)
  checkResource(hero.sprite)
}
portraits[0].onclick()
const mapRun = vm.runInContext('run', context)
const paths = querySelector('#paths')
assert.equal(paths.children.length, mapRun.sites.length)
assert.equal(paths.children.filter((button) => !button.disabled).length, 3)
assert.equal(querySelector('#mapArtifacts').children.length, STAGES)
for (const site of mapRun.sites) {
  const node = paths.children[site.id]
  assert.equal(node.disabled, !mapRun.available.includes(site.id))
  assert(node['aria-label'].includes(site.place))
  assert(node.innerHTML.includes(`href="#room-${site.kind}"`))
  assert(page.includes(`id="room-${site.kind}"`))
  if (site.next.length) assert(paths.innerHTML.includes(`data-from="${site.id}"`))
}
console.log('Map controls passed')

// The collection and both battle piles use the same illustrations as the hand.
const dialog = querySelector('dialog')
const info = querySelector('#info')
querySelector('#bestiary').onclick()
assert(dialog.open && dialog.classList.contains('bestiary'))
for (const site of roster) {
  assert(querySelector('#entry').innerHTML.includes(site.name))
  assert(querySelector('#specimen').innerHTML.includes(context.enemySprite(site)))
  querySelector('#nextEnemy').onclick()
}
assert(querySelector('#entry').innerHTML.includes(roster[0].name))
querySelector('#prevEnemy').onclick()
assert(querySelector('#entry').innerHTML.includes(roster.at(-1).name))
assert.equal(mapRun.path.length, 0)
dialog.close()
console.log('Bestiary checks passed')

mapRun.deck.push(3, rareIds[0])
const beforePreview = [...mapRun.deck]
querySelector('#collection').onclick()
assert(dialog.open && dialog.classList.contains('deckView'))
assert.equal(querySelector('dialog h2').textContent, 'Ваша колода · ' + beforePreview.length)
assert.deepEqual([...mapRun.deck], beforePreview)
assert.deepEqual(
  info.children.map((card) => card.children[0]?.textContent),
  ['×5', '×3', '×2', undefined, undefined]
)
for (const [index, id] of [0, 1, 2, 3, rareIds[0]].entries()) {
  const preview = info.children[index]
  const handCard = context.cardButton(id, context.describeCard(id, mapRun.artifacts))
  assert.equal(preview.tag, 'div')
  assert.equal(preview.onclick, undefined)
  assert(preview.innerHTML.startsWith(handCard.innerHTML))
  assert(preview.innerHTML.includes('class="art"'))
  assert.equal(preview.style['--x'], handCard.style['--x'])
  assert.equal(preview.style['--y'], handCard.style['--y'])
  assert.equal(preview.classList.contains('boosted'), handCard.classList.contains('boosted'))
}
assert(info.children[3].classList.contains('newCard'))
assert(info.children[4].classList.contains('rareCard'))
dialog.close()
const pileFight = vm.runInContext('game = run.enter(run.available[0])', context)
querySelector('#deck').onclick()
assert.equal(info.children.length, new Set(pileFight.deck).size)
dialog.close()
querySelector('#discard').onclick()
assert.equal(info.innerHTML, 'Пока пусто')
assert(!dialog.classList.contains('deckView'))
dialog.close()
pileFight.play(0)
querySelector('#discard').onclick()
assert.equal(info.children.length, 1)
assert(info.children[0].title.includes(cards[pileFight.discard[0]].name))
dialog.close()
console.log('Deck previews passed')

assert.equal(new Set(roster.map((site) => site.skin)).size, roster.length)
for (const site of roster) {
  const source = context.enemySprite(site)
  checkResource(source)
  const sprite = fs.readFileSync(path.join(__dirname, source))
  assert.equal(sprite.readUInt32BE(16), sprite.readUInt32BE(20))
  assert.equal(sprite[25], 6, 'Expected RGBA enemy art for ' + site.name)
  const model = context.enemyArt(site)
  assert(model.includes('href="' + source + '"'))
  assert(model.includes('class="beast-head"'))
  for (const [, ref] of model.matchAll(/(?:href="#|url\(#)([^")]+)/g)) {
    assert(model.includes('id="' + ref + '"'), ref)
  }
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
