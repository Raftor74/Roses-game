function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

function totalBonus(items) {
  return items.reduce((sum, item) => sum + item.bonus, 0)
}

// The UI and combat apply all matching artifacts to the primary effect only.
function resolveCard(id, artifacts) {
  const card = cards[id]
  const boosts = artifacts.filter(
    (item) => item.type === card.type || (item.type === 'costly' && card.cost >= 2)
  )
  const effects = [{ kind: card.kind, value: card.value + totalBonus(boosts) }]
  if (card.extra) effects.push(card.extra)
  return { effects, boosts }
}

class Battle {
  constructor(artifacts = [], site = finalBoss, hp = MAX_HP, deck = starter, maxHp = MAX_HP) {
    this.maxHp = maxHp
    this.artifacts = [...artifacts]
    this.site = site
    this.hp = hp
    this.enemy = site.hp
    this.turn = 1
    this.enemyBlock = 0
    this.pressure = 0
    this.healsLeft = site.heal ? (site.kind === 'elite' ? 2 : 1) : 0
    this.intent = planEnemyMove(this)
    this.energy = this.maxEnergy
    this.block = totalBonus(artifacts.filter((item) => item.type === 'armor'))
    this.hand = deck.slice(0, HAND_SIZE)
    this.deck = deck.slice(HAND_SIZE)
    // Let the player try their newest reward immediately.
    if (deck.length > starter.length) {
      const newest = this.deck.pop()
      this.deck.push(this.hand[2])
      this.hand[2] = newest
    }
    shuffle(this.deck)
    this.discard = []
    this.busy = false
  }
  get attack() {
    return this.intent.attack
  }
  get maxEnergy() {
    if (this.turn > 1) return ENERGY_PER_TURN
    return ENERGY_PER_TURN + totalBonus(this.artifacts.filter((item) => item.type === 'energy'))
  }
  amount(id) {
    return resolveCard(id, this.artifacts).effects[0].value
  }
  get over() {
    return !this.enemy || !this.hp
  }
  canPlay(index) {
    const id = this.hand[index]
    const c = cards[id]
    return (
      !this.busy &&
      !this.over &&
      !!c &&
      this.energy >= c.cost &&
      !(c.type === 'heal' && !c.extra && this.hp === this.maxHp)
    )
  }
  play(index) {
    if (!this.canPlay(index)) return
    const [id] = this.hand.splice(index, 1)
    this.discard.push(id)
    this.energy -= cards[id].cost
    const { effects, boosts } = resolveCard(id, this.artifacts)
    for (const { kind, value } of effects) this.apply(kind, value)
    return { id, boosts }
  }
  apply(kind, amount) {
    switch (kinds[kind].type) {
      case 'attack': {
        const absorbed = Math.min(amount, this.enemyBlock)
        this.pressure += amount
        this.enemyBlock -= absorbed
        this.enemy = Math.max(0, this.enemy - (amount - absorbed))
        break
      }
      case 'defense':
        this.block += amount
        break
      case 'heal':
        this.hp = Math.min(this.maxHp, this.hp + amount)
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
    this.intent = planEnemyMove(this, attack > 0 && !damage)
    this.pressure = 0
    this.energy = this.maxEnergy
    this.discard.push(...this.hand)
    this.hand = []
    while (this.hand.length < HAND_SIZE) {
      if (!this.deck.length) this.deck = shuffle(this.discard.splice(0))
      this.hand.push(this.deck.pop())
    }
    return outcome
  }
}
