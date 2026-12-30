import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Battle } from '../src/game/battle.ts'
import { roster, type Enemy } from '../src/game/content.ts'
import { card } from './helpers.ts'

function versus(skin: Enemy['skin'], hp = 32) {
  const site = roster.find((enemy) => enemy.skin === skin)
  assert(site)
  return new Battle({ site, hp })
}

test('intent is fixed before the deal and enemy armor absorbs primary and secondary hits', () => {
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
  bramble.hand = [card('Иглы'), card('Иней'), card('Шип розы')]
  bramble.play(0)
  assert.equal(bramble.enemyBlock, opening.block - 4)
  assert.equal(bramble.enemy, bramble.site.hp - 8)
  bramble.play(0)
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
})

test('enemies react to heavy pressure, parries and an opportunity to finish the fight', () => {
  const cautious = versus('moon')
  const parrying = versus('moon')
  const attacking = versus('moon')
  for (const fight of [cautious, parrying, attacking]) {
    fight.apply({ type: 'attack', value: fight === attacking ? 16 : 8 })
    if (fight === parrying) fight.apply({ type: 'defense', value: fight.intent.attack })
    fight.nextTurn()
  }
  assert(parrying.intent.attack > cautious.intent.attack)
  assert(attacking.intent.block && attacking.intent.attack < cautious.intent.attack)
  assert.equal(versus('rose', 9).intent.attack, 10)
})

test('healing is limited per fight and never revives a defeated enemy', () => {
  const dew = versus('dew')
  dew.apply({ type: 'attack', value: 17 })
  dew.nextTurn()
  assert(dew.intent.attack && dew.intent.heal)
  const heal = dew.intent.heal
  const injured = dew.enemy
  dew.nextTurn()
  assert.equal(dew.enemy, injured + heal)
  assert.equal(dew.healsLeft, 0)
  assert.equal(versus('dew').healsLeft, 1)
  dew.apply({ type: 'attack', value: 23 })
  dew.nextTurn()
  assert(!dew.intent.heal)

  const dying = versus('willow')
  dying.apply({ type: 'attack', value: dying.enemy - 1 })
  dying.nextTurn()
  assert(dying.intent.heal && dying.intent.block && !dying.intent.attack)
  dying.play(dying.hand.indexOf(card('Шип розы')))
  assert.equal(dying.nextTurn(), undefined)
  assert.equal(dying.enemy, 0)
  assert.equal(dying.healsLeft, 1)
})

test('all enemies carry out their intent and respect healing and block limits', () => {
  for (const site of roster) {
    const duel = new Battle({ site, maxHp: 1000 })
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
      if (turn === 0) duel.apply({ type: 'attack', value: Math.ceil(site.hp / 2) })
      const before = duel.hp
      const outcome = duel.nextTurn()
      assert.equal(before - duel.hp, intent.attack)
      assert.equal(duel.enemyBlock, intent.block)
      assert.equal(outcome?.restored, intent.heal)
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
})
