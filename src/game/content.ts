export const ENERGY_PER_TURN = 3
export const HAND_SIZE = 5
export const DEFAULT_MAX_HP = 32
export const ROOMS_BEFORE_BOSS = 12
export const STAGES = ROOMS_BEFORE_BOSS + 1

export const cardTypes = ['attack', 'defense', 'heal'] as const
export type CardType = (typeof cardTypes)[number]
export const startingArtifactTypes = [...cardTypes, 'energy', 'lifesteal'] as const
export const heroAnimations = ['basic', 'tanya', 'igor', 'polina', 'anyuta'] as const

export interface Effect {
  readonly type: CardType
  readonly value: number
}

export interface Card extends Effect {
  readonly name: string
  readonly cost: number
  readonly extra?: Effect
}

export interface StartingArtifact {
  readonly name: string
  readonly icon: string
  readonly type: (typeof startingArtifactTypes)[number]
  readonly bonus: number
}

export interface Hero {
  readonly key: string
  readonly order: number
  readonly name: string
  readonly maxHp: number
  readonly color: string
  readonly portraitOffset: number
  readonly animation: (typeof heroAnimations)[number]
  readonly portrait: string
  readonly sprite: string
  readonly startingArtifact: StartingArtifact
}

// Each list follows the tile order in its illustration.
const rose: Card = { name: 'Шип розы', type: 'attack', value: 8, cost: 1 }
const leaf: Card = { name: 'Лист-щит', type: 'defense', value: 7, cost: 1 }
const daisy: Card = { name: 'Ромашка', type: 'heal', value: 5, cost: 1 }
export const starter: readonly Card[] = [rose, leaf, daisy, rose, leaf, rose, rose, rose, leaf, daisy]

export const rewardCards: readonly Card[] = [
  { name: 'Иглы', type: 'attack', value: 4, cost: 0 },
  { name: 'Солнцепёк', type: 'attack', value: 21, cost: 2 },
  { name: 'Плеть', type: 'attack', value: 7, cost: 1, extra: { type: 'heal', value: 3 } },
  { name: 'Корни', type: 'defense', value: 17, cost: 2 },
  { name: 'Папоротник', type: 'defense', value: 4, cost: 0 },
  { name: 'Иней', type: 'defense', value: 7, cost: 1, extra: { type: 'attack', value: 5 } },
  { name: 'Эликсир', type: 'heal', value: 10, cost: 1 },
  { name: 'Мёд', type: 'heal', value: 4, cost: 0 },
  { name: 'Лотос', type: 'heal', value: 6, cost: 1, extra: { type: 'defense', value: 5 } },
]

export const rareCards: readonly Card[] = [
  { name: 'Всполох', type: 'attack', value: 31, cost: 3, extra: { type: 'defense', value: 5 } },
  { name: 'Тернии', type: 'defense', value: 16, cost: 3, extra: { type: 'attack', value: 19 } },
  { name: 'Рассвет', type: 'heal', value: 14, cost: 3, extra: { type: 'attack', value: 14 } },
]

export const cards: readonly Card[] = [rose, leaf, daisy, ...rewardCards, ...rareCards]

export const treasures = [
  { name: 'Алый шип', type: 'attack', bonus: 1 },
  { name: 'Дубовый щит', type: 'defense', bonus: 1 },
  { name: 'Лунная роса', type: 'heal', bonus: 2 },
  { name: 'Солнечный янтарь', type: 'energy', bonus: 1 },
  { name: 'Скарабей', type: 'armor', bonus: 6 },
  { name: 'Хрустальная лилия', type: 'costly', bonus: 4 },
] as const

export type Treasure = (typeof treasures)[number]
export type Artifact = StartingArtifact | Treasure

export const roomTypes = {
  fight: { label: 'Бой', reward: 'Карта на выбор' },
  elite: { label: 'Мини-босс', reward: 'Артефакт и карта на выбор' },
  secret: { label: 'Секретная комната', reward: 'Без боя · Артефакт или карта за 3 энергии' },
  boss: { label: 'Босс', reward: 'Финальный бой' },
}

type Tactic = 'hunter' | 'warden' | 'duelist' | 'bloom' | 'boss'

function enemy<Skin extends string>(
  kind: 'fight' | 'elite' | 'boss',
  place: string,
  name: string,
  skin: Skin,
  tactic: Tactic,
  hp: number,
  power: number,
  heal = 0
) {
  return { kind, place, name, skin, tactic, hp, power, heal }
}

// Base stats at the first stage. Later encounters get stronger.
export const districts = [
  enemy('fight', 'Розовый сад', 'Кусачая роза', 'rose', 'hunter', 42, 7),
  enemy('fight', 'У пруда', 'Росянка', 'dew', 'bloom', 44, 6, 5),
  enemy('fight', 'Шиповая аллея', 'Терновник', 'briar', 'warden', 39, 8),
  enemy('fight', 'Старый рынок', 'Мухоловка', 'trap', 'hunter', 40, 7),
  enemy('fight', 'Лунный сквер', 'Ночная пасть', 'moon', 'duelist', 41, 7),
  enemy('fight', 'Пасека', 'Медоедка', 'honey', 'bloom', 38, 8, 6),
  enemy('fight', 'Тихий ручей', 'Водяной зев', 'river', 'duelist', 43, 6),
  enemy('fight', 'Мельница', 'Хмелевой вьюн', 'hop', 'warden', 40, 7),
  enemy('fight', 'Ивовая роща', 'Плакучая лоза', 'willow', 'bloom', 41, 6, 7),
  enemy('fight', 'Маковый луг', 'Дикий мак', 'poppy', 'hunter', 39, 8),
]

// Each return of a familiar enemy takes place in a different part of town.
export const otherDistricts = {
  rose: ['Арка роз', 'Дворец роз', 'Зимний сад'],
  dew: ['Родник', 'Озеро росы', 'Затон'],
  briar: ['Колючий ров', 'Чащоба', 'Заросший вал'],
  trap: ['Базарная площадь', 'Крытый двор', 'Лавка трав'],
  moon: ['Площадь звёзд', 'Обсерватория', 'Сад затмений'],
  honey: ['Медовый двор', 'Липовая аллея', 'Цветущий холм'],
  river: ['У переправы', 'Пристань', 'Водопад'],
  hop: ['Старая корчма', 'Виноградник', 'Пивоварня'],
  willow: ['Ивовый остров', 'Зелёный берег', 'Тенистый мыс'],
  poppy: ['Алое поле', 'Долина грёз', 'Багряный склон'],
} as const

export const elites = [
  enemy('elite', 'Чёрный бор', 'Лесной клык', 'fang', 'hunter', 54, 10),
  enemy('elite', 'Каменный мост', 'Страж моста', 'warden', 'warden', 56, 8),
  enemy('elite', 'Башня роз', 'Князь шипов', 'prince', 'duelist', 52, 9),
  enemy('elite', 'Янтарный сад', 'Златоцвет', 'amber', 'bloom', 55, 9, 8),
  enemy('elite', 'Старый форт', 'Багровая пасть', 'maw', 'hunter', 53, 10),
]
export const hideouts = ['Тайник садовника', 'Потайной грот', 'Лунный погреб', 'Кладовая фей']
export const finalBoss = enemy('boss', 'Оранжерея', 'Алый зев', 'sovereign', 'boss', 300, 10, 7)

export const roster = [...districts, ...elites, finalBoss]
export type Enemy = (typeof roster)[number]
