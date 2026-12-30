import { Battle } from './battle.ts'
import {
  STAGES, cardTypes, districts, elites, finalBoss, hideouts, rareCards, rewardCards, starter, treasures,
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
  const widths = [3, ...shuffle([3, 4, pick([3, 4])]), 1]
  const secretStages = shuffle([1, 2, 3]).slice(0, 2)
  const sites: Site[] = []
  let previous: Site[] = []
  for (const [stage, width] of widths.entries()) {
    const rooms: Room[] = []
    if (stage === STAGES - 1) {
      rooms.push(finalBoss)
    } else {
      rooms.push(takeRoom(minibosses))
      if (secretStages.includes(stage)) rooms.push({ place: takeRoom(secrets), kind: 'secret' })
      while (rooms.length < width) rooms.push(takeRoom(ordinary))
    }
    // Keep room for name plates even in a four-column row on a phone.
    const spread = width === 4 ? 2 : 4
    const row = shuffle(rooms).map((room, column): Site => {
      if (room.kind === 'fight' || room.kind === 'elite') {
        room = { ...room, hp: room.hp + stage * 5, power: room.power + stage }
      }
      return {
        ...room,
        id: sites.length + column,
        stage,
        x: width === 1 ? 50 : ((column + 0.5) * 100) / width + (Math.random() - 0.5) * spread,
        y: 87 - stage * 19 + (width === 1 ? 0 : Math.random() - 0.5),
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

  private gainArtifact(): Treasure {
    const owned = new Set(this.artifacts.map((item) => item.name))
    const item = pick(treasures.filter((candidate) => !owned.has(candidate.name)))
    this.artifacts.push(item)
    return item
  }

  enter(site: Site): Battle | Loot | undefined {
    if (this.active || this.rewards.length || !this.available.includes(site)) return
    this.path.push(site)
    if (site.kind === 'secret') {
      this.available = site.next
      if (Math.random() < 0.5) return { artifact: this.gainArtifact() }
      const card = pick(rareCards.filter((candidate) => !this.deck.includes(candidate)))
      this.deck.push(card)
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
}
