import { Battle } from './battle.ts'
import {
  ROOMS_BEFORE_BOSS, STAGES, cardTypes, districts, elites, finalBoss, hideouts, otherDistricts,
  rareCards, rewardCards, starter, treasures,
  type Artifact, type Card, type Enemy, type Hero, type Treasure,
} from './content.ts'
import { pick, shuffle } from './random.ts'

type Room = Enemy | { kind: 'secret'; place: string }

export type Site = Room & {
  id: number
  stage: number
  x: number
  y: number
  next: Site[]
}

export type Loot = { artifact: Treasure } | { card: Card }

function canConnect(from: Site, to: Site) {
  return from.kind !== 'secret' || to.kind !== 'secret'
}

// Keep a choice of nearby routes at every fork and connect every room from below.
function connectRows(from: Site[], to: Site[]) {
  for (const room of from) {
    const choices = to
      .filter((target) => canConnect(room, target))
      .map((target) => ({ target, distance: Math.abs(target.x - room.x) + Math.random() * 14 }))
      .sort((a, b) => a.distance - b.distance)
    room.next = choices.slice(0, 2).map((choice) => choice.target)
  }
  for (const target of to) {
    if (from.some((room) => room.next.includes(target))) continue
    const sources = from.filter((room) => canConnect(room, target))
    const [nearest] = sources.sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))
    if (!nearest) throw new Error('Unreachable room: ' + target.place)
    nearest.next.push(target)
  }
}

function takeRoom<T>(pool: T[]): T {
  const room = pool.pop()
  if (room === undefined) throw new RangeError('The route needs more rooms of this type')
  return room
}

function generateRoute(): Site[] {
  const ordinary = shuffle([...districts])
  const minibosses = shuffle([...elites])
  const secrets = shuffle([...hideouts])
  // Four elite encounters and one hideout per half can award all six treasures.
  const tierSize = 3
  const candidates = Array.from({ length: ROOMS_BEFORE_BOSS }, (_, stage) => stage)
    .filter((stage) => stage % tierSize !== 0)
  const middle = candidates.length / 2
  const secretStages = [pick(candidates.slice(0, middle)), pick(candidates.slice(middle))]
  const sites: Site[] = []
  let encounter = 0
  let previous: Site[] = []
  for (let stage = 0; stage < STAGES; stage++) {
    const tier = Math.floor(stage / tierSize)
    const rooms: Room[] = []
    if (stage === ROOMS_BEFORE_BOSS) {
      rooms.push(finalBoss)
    } else {
      if (stage % tierSize === 0) rooms.push(takeRoom(minibosses))
      if (secretStages.includes(stage)) rooms.push({ place: takeRoom(secrets), kind: 'secret' })
      const width = stage && rooms.length ? pick([3, 4]) : 3
      while (rooms.length < width) {
        const enemy = ordinary[encounter++ % ordinary.length]!
        const place = otherDistricts[enemy.skin][tier - 1] ?? enemy.place
        rooms.push({ ...enemy, place })
      }
    }
    // Keep room for name plates even in a four-column row on a phone.
    const width = rooms.length
    const spread = width === 4 ? 2 : 4
    const row = shuffle(rooms).map((room, column): Site => {
      if (room.kind === 'fight' || room.kind === 'elite') {
        room = { ...room, hp: room.hp + tier * 5, power: room.power + tier }
      }
      return {
        ...room,
        id: sites.length + column,
        stage,
        x: width === 1 ? 50 : ((column + 0.5) * 100) / width + (Math.random() - 0.5) * spread,
        y: 100 - ((stage + 0.5) * 100) / STAGES,
        next: [],
      }
    })
    if (previous.length) connectRows(previous, row)
    sites.push(...row)
    previous = row
  }
  return sites
}

function rewardChoices(deck: readonly Card[]) {
  return cardTypes.map((type) => {
    const pool = rewardCards.filter((card) => card.type === type)
    const unowned = pool.filter((card) => !deck.includes(card))
    return pick(unowned.length ? unowned : pool)
  })
}

export class Journey {
  readonly hero: Hero
  readonly artifacts: Artifact[]
  hp: number
  readonly deck = [...starter]
  rewards: Card[] = []
  readonly path: Site[] = []
  readonly sites = generateRoute()
  available = this.sites.filter((site) => site.stage === 0)
  active: Battle | null = null

  constructor(hero: Hero) {
    this.hero = hero
    this.artifacts = [hero.startingArtifact]
    this.hp = hero.maxHp
  }

  private gainArtifact(): Treasure | undefined {
    const owned = new Set(this.artifacts.map((item) => item.name))
    const remaining = treasures.filter((candidate) => !owned.has(candidate.name))
    if (!remaining.length) return
    const item = pick(remaining)
    this.artifacts.push(item)
    return item
  }

  enter(site: Site): Battle | Loot | undefined {
    if (this.active || this.rewards.length || !this.available.includes(site)) return
    this.path.push(site)
    if (site.kind === 'secret') {
      this.available = site.next
      const artifact = Math.random() < 0.5 ? this.gainArtifact() : undefined
      if (artifact) return { artifact }
      const card = pick(rareCards.filter((candidate) => !this.deck.includes(candidate)))
      this.rewards = [card]
      return { card }
    }
    this.available = []
    this.active = new Battle({
      artifacts: this.artifacts,
      site,
      hp: this.hp,
      deck: this.deck,
      maxHp: this.hero.maxHp,
    })
    return this.active
  }

  complete(battle: Battle): Treasure | undefined {
    const site = this.path.at(-1)
    if (!site || !battle.over || battle !== this.active) return
    this.active = null
    this.hp = battle.hp
    this.available = this.hp ? site.next : []
    if (!this.available.length) return
    this.rewards = rewardChoices(this.deck)
    return site.kind === 'elite' ? this.gainArtifact() : undefined
  }

  takeReward(card: Card): boolean {
    if (!this.rewards.includes(card)) return false
    this.deck.push(card)
    this.rewards = []
    return true
  }

  skipReward(): boolean {
    if (!this.rewards.length) return false
    this.rewards = []
    return true
  }
}
