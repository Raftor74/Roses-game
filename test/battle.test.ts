import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Battle, resolveCard } from '../src/game/battle.ts'
import {
  HAND_SIZE, finalBoss, rareCards, rewardCards, starter, treasures, type Artifact,
} from '../src/game/content.ts'
import { loadHeroes } from '../tools/characters.ts'
import { card, seedRandom } from './helpers.ts'

const rose = card('Шип розы')
const leaf = card('Лист-щит')
const daisy = card('Ромашка')

test('new cards stay in the shuffled draw pile until after the opening hand', (t) => {
  seedRandom(t)
  for (const reward of [...rewardCards, ...rareCards]) {
    const deck = [...starter, reward]
    const battle = new Battle({ deck })
    assert.deepEqual(battle.hand, starter.slice(0, HAND_SIZE))
    assert(battle.deck.includes(reward))
    assert.equal(battle.deck.length, deck.length - HAND_SIZE)
    battle.nextTurn()
    if (!battle.hand.includes(reward)) battle.nextTurn()
    assert(battle.hand.includes(reward))
    assert.deepEqual(deck, [...starter, reward])
  }
})

test('a fight respects energy, health limits, discard recycling and defeat', () => {
  const battle = new Battle()
  assert.equal(finalBoss.hp, 300)
  assert.equal(battle.play(2), undefined)
  assert.equal(battle.energy, 3)
  battle.play(0)
  battle.play(0)
  battle.play(1)
  battle.play(1)
  assert.equal(battle.enemy, finalBoss.hp - 16)
  assert.equal(battle.block, 7)
  assert.equal(battle.energy, 0)
  battle.nextTurn()
  assert.equal(battle.hp, 29)
  assert.equal(battle.block, 0)
  battle.play(battle.hand.indexOf(daisy))
  assert.equal(battle.hp, 32)
  battle.nextTurn()
  assert.equal(battle.discard.length, 0)
  assert.equal(battle.deck.length, 5)
  while (!battle.over) battle.nextTurn()
  assert.equal(battle.hp, 0)
  assert(!battle.canPlay(0))
})

test('10,000 short encounters preserve all cards and the starter deck balance', (t) => {
  seedRandom(t)
  // Keep the 80 HP reference fight independent of the campaign boss.
  const site = { ...finalBoss, hp: 80 }
  const expected = starter.map((card) => card.name).sort()
  let wins = 0
  for (let i = 0; i < 10_000; i++) {
    const battle = new Battle({ site })
    while (!battle.over && battle.turn < 20) {
      while (battle.energy && !battle.over) {
        const choice = [rose, leaf, daisy]
          .map((card) => battle.hand.indexOf(card))
          .find((index) => battle.canPlay(index))
        if (choice === undefined) break
        battle.play(choice)
      }
      const all = [...battle.hand, ...battle.deck, ...battle.discard]
      assert.deepEqual(all.map((card) => card.name).sort(), expected)
      battle.nextTurn()
    }
    assert(battle.over)
    if (!battle.enemy) wins++
  }
  assert(wins > 8000)
})

test('busy and finished battles do not accept cards, block expires after one turn', () => {
  const battle = new Battle()
  battle.busy = true
  battle.play(0)
  assert.equal(battle.energy, 3)
  battle.busy = false
  battle.play(1)
  battle.play(3)
  battle.nextTurn()
  assert.equal(battle.hp, 32)
  assert.equal(battle.block, 0)
  battle.enemy = 8
  battle.play(battle.hand.indexOf(rose))
  assert.equal(battle.enemy, 0)
  assert(!battle.canPlay(0))
  assert.equal(battle.nextTurn(), undefined)
  assert.equal(battle.turn, 2)
})

test('artifacts stack on the primary effect and opening bonuses expire', () => {
  const extra: Artifact = { type: 'attack', bonus: 1, name: 'Секатор', icon: 'icon.png' }
  const artifacts = [...treasures, extra]
  const amount = (name: string) => resolveCard(card(name), artifacts).effects[0].value
  assert.equal(amount('Шип розы'), 10)
  assert.equal(amount('Лист-щит'), 8)
  assert.equal(amount('Ромашка'), 7)
  assert.equal(amount('Солнцепёк'), 27)
  const battle = new Battle({ artifacts })
  assert.equal(battle.energy, 4)
  assert.equal(battle.block, 6)
  battle.hand = [card('Всполох')]
  battle.play(0)
  assert.equal(battle.enemy, battle.site.hp - 37)
  assert.equal(battle.block, 11)
  battle.nextTurn()
  assert.equal(battle.energy, 3)
  assert.equal(battle.block, 0)
})

test('the whip steals only HP lost after block and never increases damage or overheals', () => {
  const hero = loadHeroes().find((hero) => hero.key === 'anyuta')
  assert(hero)
  assert.equal(hero.name, 'Анюта')
  assert.equal(hero.maxHp, 35)
  assert.equal(hero.startingArtifact.name, 'Плётка')
  const artifacts = [hero.startingArtifact]
  for (const [hp, enemy, block, damage, stolen] of [
    [35, 40, 0, 8, 0],
    [34, 40, 0, 8, 1],
    [20, 40, 0, 8, 2],
    [20, 40, 5, 3, 2],
    [20, 40, 7, 1, 1],
    [20, 40, 10, 0, 0],
    [20, 1, 0, 1, 1],
  ] as const) {
    const battle = new Battle({ hp, maxHp: hero.maxHp, artifacts })
    battle.enemy = enemy
    battle.enemyBlock = block
    const played = battle.play(0)
    assert.equal(played?.stolen, stolen)
    assert.equal(played?.boosts.includes(hero.startingArtifact), stolen > 0)
    assert.equal(battle.hp, hp + stolen)
    assert.equal(battle.enemy, enemy - damage)
    assert.equal(battle.enemyBlock, Math.max(0, block - 8))
    assert.equal(battle.energy, 2)
  }
})

test('lifesteal triggers for each hit, independently of healing and other card effects', () => {
  const whip = loadHeroes().find((hero) => hero.key === 'anyuta')!.startingArtifact
  const battle = new Battle({ hp: 10, maxHp: 35, artifacts: [whip] })
  battle.hand = [card('Иглы'), card('Плеть'), card('Иней'), card('Папоротник'), daisy]
  assert.equal(battle.play(0)?.stolen, 2)
  assert.equal(battle.play(0)?.stolen, 2)
  assert.equal(battle.hp, 17) // Two hits plus the card's own 3 HP.
  assert.equal(battle.play(0)?.stolen, 2)
  assert.equal(battle.hp, 19)
  assert.equal(battle.block, 7)
  assert.equal(battle.play(0)?.stolen, 0)
  assert.equal(battle.play(0)?.stolen, 0)
  assert.equal(battle.hp, 24)
  assert.equal(battle.enemy, finalBoss.hp - 4 - 7 - 5)
})

test('every reward and rare card consumes its exact cost and boosts only the right effect', () => {
  for (const { startingArtifact: item } of loadHeroes()) {
    for (const card of [...rewardCards, ...rareCards]) {
      const battle = new Battle({ artifacts: [item], hp: 15, maxHp: 1000 })
      battle.hand = [card]
      battle.energy = card.cost - 1
      battle.enemy = 1000
      assert(!battle.canPlay(0))
      battle.energy = card.cost
      assert(battle.canPlay(0))
      battle.play(0)
      const expected = { attack: 0, defense: 0, heal: 0 }
      expected[card.type] = Math.min(
        card.type === 'heal' ? 985 : card.type === 'attack' ? 1000 : Infinity,
        card.value + (item.type === card.type ? item.bonus : 0)
      )
      if (card.extra) expected[card.extra.type] = card.extra.value
      if (item.type === 'lifesteal' && expected.attack > 0) expected.heal += item.bonus
      assert.deepEqual(
        { attack: 1000 - battle.enemy, defense: battle.block, heal: battle.hp - 15 },
        expected,
        card.name
      )
      assert.equal(battle.energy, 0)
      assert.equal(battle.discard[0], card)
    }
  }
})
