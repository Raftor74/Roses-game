import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Battle, resolveCard } from '../src/game/battle.ts'
import {
  HAND_SIZE, STAGES, cardTypes, rareCards, starter, treasures, type Card, type CardType, type Treasure,
} from '../src/game/content.ts'
import { Journey } from '../src/game/journey.ts'
import { pick } from '../src/game/random.ts'
import { loadHeroes } from '../tools/characters.ts'
import { card, seedRandom } from './helpers.ts'

const heroes = loadHeroes()

test('all paths cross twelve rooms before the boss, with no unreachable rooms', (t) => {
  seedRandom(t)
  assert.equal(STAGES, 13)
  const layouts = new Set<string>()
  for (let i = 0; i < 250; i++) {
    const { available, sites } = new Journey(heroes[0]!)
    assert.equal(available.length, 3)
    assert.equal(new Set(sites.map((site) => site.place)).size, sites.length)
    assert.equal(sites.filter((site) => site.kind === 'secret').length, 2)
    assert.equal(sites.filter((site) => site.kind === 'elite').length, 4)
    assert.equal(sites.filter((site) => site.kind === 'boss').length, 1)
    assert.equal(sites.at(-1)?.kind, 'boss')
    assert.equal(sites.at(-1)?.stage, 12)
    const reachable = new Set(available)
    for (const site of sites) {
      assert(reachable.has(site))
      assert.equal(site.next.length === 0, site.kind === 'boss')
      assert(site.stage >= STAGES - 2 || site.next.length >= 2)
      assert.equal(site.next.length, new Set(site.next).size)
      assert(site.x > 0 && site.x < 100 && site.y > 0 && site.y < 100)
      for (const target of site.next) {
        assert.equal(target.stage, site.stage + 1)
        assert(target.y < site.y)
        assert(site.kind !== 'secret' || target.kind !== 'secret')
        reachable.add(target)
      }
    }
    layouts.add(sites.map((room) => room.kind + room.next.map((s) => s.id).join(',')).join('|'))
  }
  assert(layouts.size > 100)
})

test('skipping an elite reward keeps the artifact and unlocks only the next fork', () => {
  const run = new Journey(heroes[0]!)
  const site = run.available.find((room) => room.kind === 'elite')!
  assert(!run.skipReward())
  const fight = run.enter(site)
  assert(fight instanceof Battle)
  assert(!run.skipReward())
  fight.enemy = 0
  const artifact = run.complete(fight)
  assert(artifact)
  const offer = run.rewards[0]!
  assert.equal(run.enter(site.next[0]!), undefined)
  assert(run.skipReward())
  assert(!run.skipReward())
  assert(!run.takeReward(offer))
  assert.deepEqual(run.deck, starter)
  assert.equal(run.artifacts.at(-1), artifact)
  assert.equal(run.enter(site), undefined)
  assert(run.enter(site.next[0]!))
})

test('Polina’s owl grants one extra energy on the first turn of each fight and stacks with amber', () => {
  const polina = heroes.find((hero) => hero.key === 'polina')
  assert(polina)
  const run = new Journey(polina)
  assert.equal(run.hp, 35)
  assert.equal(run.artifacts[0]?.name, 'Сова')
  const first = run.enter(run.available.find((room) => room.kind === 'fight')!)
  assert(first instanceof Battle)
  assert.equal(first.maxHp, 35)
  assert.equal(first.maxEnergy, 4)
  assert.equal(first.energy, 4)
  for (const index of [0, 0, 1, 1]) assert(first.play(index))
  assert.equal(first.energy, 0)
  first.nextTurn()
  assert.equal(first.energy, 3)
  assert.equal(first.maxEnergy, 3)
  first.enemy = 0
  run.complete(first)
  assert(run.skipReward())
  run.artifacts.push(treasures.find((item) => item.type === 'energy')!)
  const next = run.enter(run.available.find((room) => room.kind !== 'secret')!)
  assert(next instanceof Battle)
  assert.equal(next.energy, 5)
  next.nextTurn()
  assert.equal(next.energy, 3)
})

test('Anyuta keeps the HP stolen on the winning hit in the next fight', () => {
  const run = new Journey(heroes.find((hero) => hero.key === 'anyuta')!)
  const first = run.enter(run.available.find((room) => room.kind === 'fight')!)
  assert(first instanceof Battle)
  first.hp = 26
  first.enemy = 2
  assert.equal(first.play(0)?.stolen, 2)
  run.complete(first)
  assert.equal(run.hp, 28)
  assert(run.skipReward())
  const next = run.enter(run.available.find((room) => room.kind !== 'secret')!)
  assert(next instanceof Battle)
  assert.equal(next.hp, 28)
  assert.equal(next.play(0)?.stolen, 2)
  assert.equal(next.hp, 30)
})

test('each hero starts with the right health and item, bonuses follow the item', () => {
  for (const hero of heroes) {
    const run = new Journey(hero)
    assert.equal(run.hp, hero.maxHp)
    assert.equal(run.enter(run.sites.at(-1)!), undefined)
    const first = run.enter(run.available[0]!)
    assert(first instanceof Battle)
    assert.equal(first.hp, hero.maxHp)
    assert.equal(first.maxHp, hero.maxHp)
    assert(!first.canPlay(2))
    first.play(0)
    first.play(0)
    first.play(1)
    const bonus = (type: CardType) =>
      hero.startingArtifact.type === type ? hero.startingArtifact.bonus : 0
    const attack = 8 + bonus('attack')
    assert.equal(first.enemy, Math.max(0, first.site.hp - 2 * attack))
    assert.equal(first.block, attack >= first.site.hp ? 0 : 7 + bonus('defense'))
    const healing = resolveCard(card('Ромашка'), first.artifacts).effects[0]
    assert.equal(healing.value, 5 + bonus('heal'))
    first.hp--
    first.apply(healing)
    assert.equal(first.hp, hero.maxHp)

    const other = new Journey(hero)
    other.artifacts.splice(0, 1, { ...hero.startingArtifact, type: 'heal', bonus: 3 })
    const swapped = other.enter(other.available[0]!)
    assert(swapped instanceof Battle)
    const amounts = (fight: Battle) => starter.slice(0, 3)
      .map((card) => resolveCard(card, fight.artifacts).effects[0].value)
    assert.deepEqual(amounts(swapped), [8, 7, 8])
    const none = new Journey(hero)
    none.artifacts.length = 0
    const basic = none.enter(none.available[0]!)
    assert(basic instanceof Battle)
    assert.deepEqual(amounts(basic), [8, 7, 5])
    assert.equal(new Journey(hero).artifacts.length, 1)
  }
})

function finishFight(fight: Battle) {
  while (!fight.over && fight.turn < 100) {
    while (!fight.over) {
      const priorities = cardTypes.map((type) =>
        fight.hand.findIndex((card, index) => card.type === type && fight.canPlay(index))
      )
      const index = priorities.find((choice) => choice >= 0)
      if (index === undefined) break
      fight.play(index)
    }
    fight.nextTurn()
  }
  assert(fight.over)
}

test('complete 1,000 journeys per hero with persistent health, loot and reward choices', (t) => {
  seedRandom(t)
  const found = new Set<Treasure | Card>()
  for (const hero of heroes) {
    let wins = 0
    for (let i = 0; i < 1000; i++) {
      const run = new Journey(hero)
      while (run.available.length) {
        const site = pick(run.available)
        const hp = run.hp
        const deckSize = run.deck.length
        const items = run.artifacts.length
        const visit = run.enter(site)
        assert(visit)
        assert.equal(run.enter(site), undefined)
        if (!(visit instanceof Battle)) {
          assert.equal(site.kind, 'secret')
          assert.equal(run.active, null)
          assert.equal(run.hp, hp)
          if ('artifact' in visit) {
            assert.equal(run.rewards.length, 0)
            assert.equal(run.artifacts.at(-1), visit.artifact)
            assert.equal(run.deck.length, deckSize)
            found.add(visit.artifact)
          } else {
            assert(rareCards.includes(visit.card))
            assert.equal(visit.card.cost, 3)
            assert.equal(run.deck.length, deckSize)
            assert.deepEqual(run.rewards, [visit.card])
            assert.equal(run.enter(run.available[0]!), undefined)
            if (i % 2 === 0) {
              assert(run.takeReward(visit.card))
              assert.equal(run.deck.at(-1), visit.card)
            } else {
              assert(run.skipReward())
              assert.equal(run.deck.length, deckSize)
            }
            assert(!run.takeReward(visit.card))
            assert.equal(run.artifacts.length, items)
            found.add(visit.card)
          }
          continue
        }

        assert.equal(visit.hp, hp)
        assert.equal(visit.hand.length + visit.deck.length, deckSize)
        assert.deepEqual(visit.hand, starter.slice(0, HAND_SIZE))
        if (site.next[0]) assert.equal(run.enter(site.next[0]), undefined)
        assert.equal(run.complete(visit), undefined)
        assert.equal(run.active, visit)
        finishFight(visit)
        const reward = run.complete(visit)
        assert.equal(run.hp, visit.hp)
        assert.equal(run.complete(visit), undefined)
        if (!visit.hp || site.kind === 'boss') {
          assert.equal(run.artifacts.length, items)
          assert.equal(run.available.length, 0)
          assert.equal(run.rewards.length, 0)
          break
        }
        if (site.kind === 'elite') {
          assert.equal(run.artifacts.at(-1), reward)
          assert.equal(run.artifacts.length, items + 1)
        } else {
          assert.equal(run.artifacts.length, items)
        }
        assert.deepEqual(run.rewards.map((card) => card.type), cardTypes)
        assert(run.rewards.every((card) => !rareCards.includes(card)))
        assert.equal(run.enter(run.available[0]!), undefined)
        assert(!run.takeReward(rareCards[0]!))
        const choice = run.rewards[i % 3]!
        const skip = (i + site.stage) % 4 === 0
        assert(skip ? run.skipReward() : run.takeReward(choice))
        assert(!run.takeReward(choice))
        assert.equal(run.deck.length, skip ? deckSize : deckSize + 1)
      }
      assert.equal(new Set(run.artifacts.map((item) => item.name)).size, run.artifacts.length)
      if (run.hp) {
        assert.equal(run.path.length, STAGES)
        assert.equal(run.path.at(-1)?.kind, 'boss')
        wins++
      }
    }
    if (hero.maxHp >= 32) assert(wins > 0, hero.name)
  }
  assert.equal(found.size, treasures.length + rareCards.length)
})
