const MAX_HP = 32
const ENERGY_PER_TURN = 3
const HAND_SIZE = 5

const kinds = [
  { type: 'attack', effect: 'урона', icon: 'sword' },
  { type: 'defense', effect: 'блока', icon: 'shield' },
  { type: 'heal', effect: 'лечения', icon: 'heal' },
]
function card(name, kind, value, cost = 1, extra = null) {
  return { name, kind, value, cost, extra, ...kinds[kind] }
}
const cards = [
  card('Шип розы', 0, 8),
  card('Лист-щит', 1, 7),
  card('Ромашка', 2, 5),
  card('Иглы', 0, 4, 0),
  card('Солнцепёк', 0, 21, 2),
  card('Плеть', 0, 7, 1, { kind: 2, value: 3 }),
  card('Корни', 1, 17, 2),
  card('Папоротник', 1, 4, 0),
  card('Иней', 1, 7, 1, { kind: 0, value: 5 }),
  card('Эликсир', 2, 10),
  card('Мёд', 2, 4, 0),
  card('Лотос', 2, 6, 1, { kind: 1, value: 5 }),
]
const starter = [0, 1, 2, 0, 1, 0, 0, 0, 1, 2]

const rareCards = [
  card('Всполох', 0, 31, 3, { kind: 1, value: 5 }),
  card('Тернии', 1, 16, 3, { kind: 0, value: 19 }),
  card('Рассвет', 2, 14, 3, { kind: 0, value: 14 }),
]
const rareIds = rareCards.map((_, i) => cards.length + i)
cards.push(...rareCards)

// The first two rows of treasures.png, in reading order.
const treasures = [
  { name: 'Алый шип', type: 'attack', bonus: 1 },
  { name: 'Дубовый щит', type: 'defense', bonus: 1 },
  { name: 'Лунная роса', type: 'heal', bonus: 2 },
  { name: 'Солнечный янтарь', type: 'energy', bonus: 1 },
  { name: 'Скарабей', type: 'armor', bonus: 6 },
  { name: 'Хрустальная лилия', type: 'costly', bonus: 4 },
].map((item, tile) => ({ ...item, tile }))

const roomTypes = {
  fight: { label: 'Бой', reward: 'Карта на выбор' },
  elite: { label: 'Мини-босс', reward: 'Артефакт и карта на выбор' },
  secret: { label: 'Секретная комната', reward: 'Без боя · Артефакт или карта за 3 энергии' },
  boss: { label: 'Босс', reward: 'Финальный бой' },
}

function enemy(place, name, skin, tactic, hp, power, heal = 0) {
  return { place, name, skin, tactic, hp, power, heal }
}
// Base stats at the first stage. Later encounters get stronger.
const districts = [
  enemy('Розовый сад', 'Кусачая роза', 'rose', 'hunter', 42, 7),
  enemy('У пруда', 'Росянка', 'dew', 'bloom', 44, 6, 5),
  enemy('Шиповая аллея', 'Терновник', 'briar', 'warden', 39, 8),
  enemy('Старый рынок', 'Мухоловка', 'trap', 'hunter', 40, 7),
  enemy('Лунный сквер', 'Ночная пасть', 'moon', 'duelist', 41, 7),
  enemy('Пасека', 'Медоедка', 'honey', 'bloom', 38, 8, 6),
  enemy('Тихий ручей', 'Водяной зев', 'river', 'duelist', 43, 6),
  enemy('Мельница', 'Хмелевой вьюн', 'hop', 'warden', 40, 7),
  enemy('Ивовая роща', 'Плакучая лоза', 'willow', 'bloom', 41, 6, 7),
  enemy('Маковый луг', 'Дикий мак', 'poppy', 'hunter', 39, 8),
]
const elites = [
  enemy('Чёрный бор', 'Лесной клык', 'fang', 'hunter', 54, 10),
  enemy('Каменный мост', 'Страж моста', 'warden', 'warden', 56, 8),
  enemy('Башня роз', 'Князь шипов', 'prince', 'duelist', 52, 9),
  enemy('Янтарный сад', 'Златоцвет', 'amber', 'bloom', 55, 9, 8),
  enemy('Старый форт', 'Багровая пасть', 'maw', 'hunter', 53, 10),
]
const hideouts = ['Тайник садовника', 'Потайной грот', 'Лунный погреб', 'Кладовая фей']
const finalBoss = { ...enemy('Оранжерея', 'Алый зев', 'sovereign', 'boss', 300, 10, 7), kind: 'boss' }
