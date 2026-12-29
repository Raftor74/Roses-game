const STAGES = 5

function pick(items) {
  return items[Math.floor(Math.random() * items.length)]
}

// Keep a choice of nearby routes at every fork and connect every room from below.
function connectRows(from, to) {
  for (const room of from) {
    const choices = to
      .filter((target) => room.kind !== 'secret' || target.kind !== 'secret')
      .map((target) => ({ id: target.id, distance: Math.abs(target.x - room.x) + Math.random() * 14 }))
      .sort((a, b) => a.distance - b.distance)
    room.next = choices.slice(0, 2).map((choice) => choice.id)
  }
  for (const target of to) {
    if (from.some((room) => room.next.includes(target.id))) continue
    const sources = from.filter((room) => room.kind !== 'secret' || target.kind !== 'secret')
    const nearest = sources.sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0]
    nearest.next.push(target.id)
  }
}

function generateRoute() {
  const ordinary = shuffle([...districts])
  const minibosses = shuffle([...elites])
  const secrets = shuffle([...hideouts])
  const widths = [3, ...shuffle([3, 4, pick([3, 4])]), 1]
  const secretStages = shuffle([1, 2, 3]).slice(0, 2)
  const sites = []
  let previous = []
  for (const [stage, width] of widths.entries()) {
    const rooms = []
    if (stage === STAGES - 1) {
      rooms.push(finalBoss)
    } else {
      rooms.push({ ...minibosses.pop(), kind: 'elite' })
      if (secretStages.includes(stage)) rooms.push({ place: secrets.pop(), kind: 'secret' })
      while (rooms.length < width) rooms.push({ ...ordinary.pop(), kind: 'fight' })
      for (const room of rooms) {
        if (room.kind === 'secret') continue
        room.hp += stage * 5
        room.hits = room.hits.map((hit) => hit + stage)
      }
    }
    // Keep room for the name plates even in a four-column row on a phone.
    const spread = width === 4 ? 2 : 4
    const row = shuffle(rooms).map((room, column) => ({
      ...room,
      id: sites.length + column,
      stage,
      x: width === 1 ? 50 : ((column + 0.5) * 100) / width + (Math.random() - 0.5) * spread,
      y: 87 - stage * 19 + (width === 1 ? 0 : Math.random() - 0.5),
      next: [],
    }))
    if (previous.length) connectRows(previous, row)
    sites.push(...row)
    previous = row
  }
  return sites
}

function rewardChoices(deck) {
  return kinds.map(({ type }) => {
    const pool = cards.flatMap((card, id) =>
      card.type === type && !starter.includes(id) && !rareIds.includes(id) ? [id] : []
    )
    const unowned = pool.filter((id) => !deck.includes(id))
    return pick(unowned.length ? unowned : pool)
  })
}

class Journey {
  constructor(hero) {
    this.hero = heroes[hero]
    this.artifacts = [this.hero.startingArtifact]
    this.hp = this.hero.maxHp
    this.deck = [...starter]
    this.rewards = []
    this.path = []
    this.sites = generateRoute()
    this.available = this.sites.filter((site) => site.stage === 0).map((site) => site.id)
    this.active = null
  }

  gainArtifact() {
    const owned = new Set(this.artifacts.map((item) => item.name))
    const item = pick(treasures.filter((candidate) => !owned.has(candidate.name)))
    this.artifacts.push(item)
    return item
  }

  enter(index) {
    if (this.active || this.rewards.length || !this.available.includes(index)) return
    const site = this.sites[index]
    this.path.push(index)
    if (site.kind === 'secret') {
      this.available = site.next
      if (Math.random() < 0.5) return { artifact: this.gainArtifact() }
      const card = pick(rareIds.filter((id) => !this.deck.includes(id)))
      this.deck.push(card)
      return { card }
    }
    this.available = []
    this.active = new Battle(this.artifacts, site, this.hp, this.deck, this.hero.maxHp)
    return this.active
  }

  complete(battle) {
    if (!battle.over || battle !== this.active) return
    this.active = null
    this.hp = battle.hp
    this.available = this.hp ? battle.site.next : []
    if (!this.available.length) return
    this.rewards = rewardChoices(this.deck)
    if (battle.site.kind === 'elite') return this.gainArtifact()
  }

  takeReward(id) {
    if (!this.rewards.includes(id)) return false
    this.deck.push(id)
    this.rewards = []
    return true
  }
}
