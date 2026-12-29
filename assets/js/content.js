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

function enemy(place, name, plant, hue, hp, hits) {
  return { place, name, plant, hue, hp, hits }
}
// Base stats at the first stage. Later encounters get stronger.
const districts = [
  enemy('Розовый сад', 'Кусачая роза', 0, 0, 42, [7, 9, 6]),
  enemy('У пруда', 'Росянка', 1, 270, 44, [6, 8, 10]),
  enemy('Шиповая аллея', 'Терновник', 2, 50, 39, [8, 6, 9]),
  enemy('Старый рынок', 'Мухоловка', 3, 120, 40, [7, 8, 9]),
  enemy('Лунный сквер', 'Ночная пасть', 4, 300, 41, [7, 10, 6]),
  enemy('Пасека', 'Медоедка', 1, 38, 38, [8, 7, 10]),
  enemy('Тихий ручей', 'Водяной зев', 0, 185, 43, [6, 9, 8]),
  enemy('Мельница', 'Хмелевой вьюн', 3, 90, 40, [7, 9, 7]),
  enemy('Ивовая роща', 'Плакучая лоза', 2, 132, 41, [6, 10, 8]),
  enemy('Маковый луг', 'Дикий мак', 4, 340, 39, [8, 8, 7]),
]
const elites = [
  enemy('Чёрный бор', 'Лесной клык', 2, 105, 54, [10, 8, 12]),
  enemy('Каменный мост', 'Страж моста', 3, 200, 56, [8, 11, 12]),
  enemy('Башня роз', 'Князь шипов', 4, 320, 52, [9, 12, 9]),
  enemy('Янтарный сад', 'Златоцвет', 1, 34, 55, [9, 10, 11]),
  enemy('Старый форт', 'Багровая пасть', 0, 355, 53, [10, 9, 12]),
]
const hideouts = ['Тайник садовника', 'Потайной грот', 'Лунный погреб', 'Кладовая фей']
const finalBoss = { ...enemy('Оранжерея', 'Алый зев', 5, 0, 80, [10, 14, 9, 18]), kind: 'boss' }
