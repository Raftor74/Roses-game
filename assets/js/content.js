const MAX_HP = 32
const ENERGY_PER_TURN = 3
const HAND_SIZE = 5
const BATTLES_PER_RUN = 3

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

const districts = [
  {
    x: 29,
    y: 83,
    place: 'Розовый сад',
    name: 'Кусачая роза',
    hp: 42,
    hits: [8, 10, 7],
    heal: 4,
    next: [2, 3],
    hue: 0,
  },
  {
    x: 71,
    y: 83,
    place: 'У пруда',
    name: 'Росянка',
    hp: 52,
    hits: [6, 8, 12],
    heal: 7,
    next: [3, 4],
    hue: 270,
  },
  {
    x: 17,
    y: 50,
    place: 'Шиповая аллея',
    name: 'Терновник',
    hp: 58,
    hits: [12, 8, 11],
    heal: 7,
    next: [5],
    hue: 50,
  },
  {
    x: 50,
    y: 50,
    place: 'Старый рынок',
    name: 'Мухоловка',
    hp: 66,
    hits: [8, 10, 14],
    heal: 10,
    next: [5],
    hue: 120,
  },
  {
    x: 83,
    y: 50,
    place: 'Лунный сквер',
    name: 'Ночная пасть',
    hp: 56,
    hits: [11, 13, 7],
    heal: 6,
    next: [5],
    hue: 300,
  },
  {
    x: 50,
    y: 17,
    place: 'Оранжерея',
    name: 'Алый зев',
    hp: 80,
    hits: [10, 14, 9, 18],
    heal: 0,
    next: [],
    hue: 0,
  },
]
