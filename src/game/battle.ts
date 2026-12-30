import {
  DEFAULT_MAX_HP, ENERGY_PER_TURN, HAND_SIZE, finalBoss, starter,
  type Artifact, type Card, type Effect, type Enemy,
} from './content.ts'
import { shuffle } from './random.ts'
import { planEnemyMove, type Intent } from './tactics.ts'

function totalBonus(items: readonly Artifact[]): number {
  return items.reduce((sum, item) => sum + item.bonus, 0)
}

// Both the interface and combat apply bonuses to the primary effect only.
export function resolveCard(card: Card, artifacts: readonly Artifact[]) {
  const boosts = artifacts.filter(
    (item) => item.type === card.type || (item.type === 'costly' && card.cost >= 2)
  )
  const effects: [Effect, ...Effect[]] = [{ type: card.type, value: card.value + totalBonus(boosts) }]
  if (card.extra) effects.push(card.extra)
  return { effects, boosts }
}

interface BattleOptions {
  artifacts?: readonly Artifact[]
  site?: Enemy
  hp?: number
  maxHp?: number
  deck?: readonly Card[]
}

export class Battle {
  readonly maxHp: number
  readonly artifacts: readonly Artifact[]
  readonly site: Enemy
  hp: number
  enemy: number
  turn = 1
  enemyBlock = 0
  pressure = 0
  healsLeft: number
  intent: Intent
  energy: number
  block: number
  hand: Card[]
  deck: Card[]
  discard: Card[] = []
  busy = false

  constructor({
    artifacts = [],
    site = finalBoss,
    maxHp = DEFAULT_MAX_HP,
    hp = maxHp,
    deck = starter,
  }: BattleOptions = {}) {
    this.maxHp = maxHp
    this.artifacts = [...artifacts]
    this.site = site
    this.hp = hp
    this.enemy = site.hp
    this.healsLeft = site.heal ? (site.kind === 'elite' ? 2 : 1) : 0
    this.intent = planEnemyMove(this)
    this.energy = this.maxEnergy
    this.block = totalBonus(artifacts.filter((item) => item.type === 'armor'))
    this.hand = deck.slice(0, HAND_SIZE)
    this.deck = deck.slice(HAND_SIZE)
    // Let the player try the newest reward immediately.
    if (deck.length > starter.length) {
      const newest = this.deck.pop()
      if (newest) this.deck.push(...this.hand.splice(2, 1, newest))
    }
    shuffle(this.deck)
  }

  get maxEnergy() {
    if (this.turn > 1) return ENERGY_PER_TURN
    return ENERGY_PER_TURN + totalBonus(this.artifacts.filter((item) => item.type === 'energy'))
  }

  get over() {
    return this.enemy === 0 || this.hp === 0
  }

  private playableCard(index: number): Card | undefined {
    const card = this.hand[index]
    if (!card || this.busy || this.over || this.energy < card.cost) return
    if (card.type === 'heal' && !card.extra && this.hp === this.maxHp) return
    return card
  }

  canPlay(index: number): boolean {
    return this.playableCard(index) !== undefined
  }

  play(index: number) {
    const card = this.playableCard(index)
    if (!card) return
    this.hand.splice(index, 1)
    this.discard.push(card)
    this.energy -= card.cost
    const { effects, boosts } = resolveCard(card, this.artifacts)
    for (const effect of effects) this.apply(effect)
    return { card, boosts }
  }

  apply({ type, value }: Effect) {
    switch (type) {
      case 'attack': {
        const absorbed = Math.min(value, this.enemyBlock)
        this.pressure += value
        this.enemyBlock -= absorbed
        this.enemy = Math.max(0, this.enemy - (value - absorbed))
        break
      }
      case 'defense':
        this.block += value
        break
      case 'heal':
        this.hp = Math.min(this.maxHp, this.hp + value)
        break
    }
  }

  nextTurn() {
    if (this.over) return
    const { attack, block, heal } = this.intent
    const damage = Math.min(this.hp, Math.max(0, attack - this.block))
    const restored = Math.min(Math.max(0, this.site.hp - this.enemy), heal)
    this.hp -= damage
    this.enemy += restored
    if (restored) this.healsLeft--
    // A guard only protects the next hand, including secondary hits from cards.
    this.block = 0
    this.enemyBlock = block
    this.busy = false
    const outcome = { damage, block, restored }
    if (this.over) return outcome
    this.turn++
    this.intent = planEnemyMove(this, this.intent, attack > 0 && !damage)
    this.pressure = 0
    this.energy = this.maxEnergy
    this.discard.push(...this.hand)
    this.hand = []
    while (this.hand.length < HAND_SIZE) {
      if (!this.deck.length) this.deck = shuffle(this.discard.splice(0))
      const card = this.deck.pop()
      if (!card) break
      this.hand.push(card)
    }
    return outcome
  }
}
