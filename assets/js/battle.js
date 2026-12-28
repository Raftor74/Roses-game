function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

// Both the UI and combat use these effects. Artifacts boost the primary effect only.
function cardEffects(id, artifact) {
  const card = cards[id]
  const bonus = artifact?.type === card.type ? artifact.bonus : 0
  const effects = [{ kind: card.kind, value: card.value + bonus }]
  if (card.extra) effects.push(card.extra)
  return effects
}

function rewardChoices(deck) {
  const owned = new Set(deck)
  const choices = []
  for (const kind of kinds) {
    const pool = cards.flatMap((card, id) => (card.type === kind.type && !owned.has(id) ? [id] : []))
    if (pool.length) choices.push(shuffle(pool)[0])
  }
  return choices
}

class Journey {
  constructor(hero) {
    this.hero = heroes[hero]
    this.artifact = this.hero.startingArtifact
    this.hp = this.hero.maxHp
    this.deck = [...starter]
    this.rewards = []
    this.path = []
    this.available = [0, 1]
  }
  enter(index) {
    if (this.rewards.length || !this.available.includes(index)) return
    this.available = []
    this.path.push(index)
    this.active = new Battle(this.artifact, districts[index], this.hp, this.deck, this.hero.maxHp)
    return this.active
  }
  complete(battle) {
    if (!battle.over || battle !== this.active) return
    this.active = null
    this.hp = battle.hp ? Math.min(this.hero.maxHp, battle.hp + battle.site.heal) : 0
    this.available = this.hp ? battle.site.next : []
    this.rewards = this.available.length ? rewardChoices(this.deck) : []
  }
  takeReward(id) {
    if (!this.rewards.includes(id)) return false
    this.deck.push(id)
    this.rewards = []
    return true
  }
}

class Battle {
  constructor(artifact = null, site = districts.at(-1), hp = MAX_HP, deck = starter, maxHp = MAX_HP) {
    this.maxHp = maxHp
    this.artifact = artifact
    this.site = site
    this.hp = hp
    this.enemy = site.hp
    this.turn = 1
    this.energy = ENERGY_PER_TURN
    this.block = 0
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
    return this.site.hits[(this.turn - 1) % this.site.hits.length]
  }
  amount(id) {
    return cardEffects(id, this.artifact)[0].value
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
    const effects = cardEffects(id, this.artifact)
    for (const { kind, value } of effects) this.apply(kind, value)
    return { id, boosted: effects[0].value > cards[id].value }
  }
  apply(kind, amount) {
    switch (kinds[kind].type) {
      case 'attack':
        this.enemy = Math.max(0, this.enemy - amount)
        break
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
    this.hp = Math.max(0, this.hp - Math.max(0, this.attack - this.block))
    this.block = 0
    this.busy = false
    if (this.over) return
    this.turn++
    this.energy = ENERGY_PER_TURN
    this.discard.push(...this.hand)
    this.hand = []
    while (this.hand.length < HAND_SIZE) {
      if (!this.deck.length) this.deck = shuffle(this.discard.splice(0))
      this.hand.push(this.deck.pop())
    }
  }
}
