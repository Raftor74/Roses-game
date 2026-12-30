import type { Battle } from '../game/battle.ts'
import { roomTypes, roster } from '../game/content.ts'
import { $, icon, show } from './dom.ts'
import { impact, motion, popup } from './effects.ts'
import { enemyArt, enemyModels, enemySprite, type Point } from './enemies.ts'

const habits = {
  hunter: 'Чередует быстрые и сильные удары. При низком здоровье на серию атак отвечает ударом с блоком.',
  warden: 'Обычно начинает с удара под защитой. Под натиском может уйти в оборону, затем бьёт в полную силу.',
  duelist: 'На серию ударов отвечает атакой с блоком. Если вы уходите в глухую защиту, готовит сильный удар.',
  bloom: 'При 65% здоровья и ниже лечится и атакует. Если осталась треть здоровья или меньше, лечится под защитой.',
  boss: 'Атакует когтями и выдыхает пламя. Один раз за бой может вылечиться. Под натиском сочетает удар с блоком.',
}

const moves = [
  { type: 'attack', icon: 'sword', label: 'Атака' },
  { type: 'block', icon: 'shield', label: 'Блок' },
  { type: 'heal', icon: 'heal', label: 'Лечение' },
] as const

export function openBestiary() {
  let page = 0
  show('Бестиарий', `
    <div class="specimenView">
      <button id="prevEnemy" aria-label="Предыдущий враг">${icon('arrow')}</button>
      <div id="specimen"></div>
      <button id="nextEnemy" aria-label="Следующий враг">${icon('arrow')}</button>
    </div>
    <div id="entry" aria-live="polite" aria-atomic="true"></div>`, { label: 'К карте', view: 'bestiary' })
  function browse(step: number) {
    page = (page + step + roster.length) % roster.length
    const site = roster[page]!
    const { kind } = site
    $('#specimen').className = 'is-' + site.skin
    $('#specimen').innerHTML = enemyArt(site, 'sample')
    $('#entry').innerHTML = `
      <div class="lootType">${kind === 'fight' ? 'Обычный враг' : roomTypes[kind].label} · ${page + 1} / ${roster.length}</div>
      <h3>${site.name}</h3>
      <div class="habitat">${icon('pin')} ${site.place}</div>
      <p>${habits[site.tactic]}</p>
      ${site.heal ? '<strong>' + icon('heal') + ' ' + site.heal + ' HP за лечение</strong>' : ''}`
  }
  $('#prevEnemy').onclick = () => browse(-1)
  $('#nextEnemy').onclick = () => browse(1)
  $('dialog').onkeydown = (event) => {
    if (event.key === 'ArrowLeft') browse(-1)
    if (event.key === 'ArrowRight') browse(1)
  }
  browse(0)
}

export function renderEnemy(game: Battle) {
  const { intent, enemyBlock, site } = game
  const armor = $('#foeArmor')
  armor.innerHTML = enemyBlock ? icon('shield') + enemyBlock : ''
  armor.title = 'Действующий блок врага · ' + enemyBlock
  armor.setAttribute('aria-label', armor.title)
  $('#plant').classList.toggle('shielded', enemyBlock > 0)
  const button = $<HTMLButtonElement>('#intent')
  button.hidden = game.over
  button.disabled = game.over || game.busy
  const effects = moves.filter(({ type }) => intent[type])
  const label = effects.map(({ type, label }) => label + ' ' + intent[type]).join(' · ')
  if (button.dataset.label === label) return
  button.dataset.label = label
  button.dataset.main = effects[0]?.type ?? ''
  button.title = 'Намерение · ' + label + ' — узнать тактику'
  button.setAttribute('aria-label', site.name + ' · ' + button.title)
  button.innerHTML = effects.map(({ type, icon: symbol, label }) =>
    `<span class="move-${type}">${icon(symbol)}<span>${label}</span><b>${intent[type]}</b></span>`
  ).join('')
}

export function inspectEnemy(game: Battle) {
  const { site, intent, enemyBlock, block } = game
  const lines = []
  if (intent.attack) {
    const damage = Math.max(0, intent.attack - block)
    lines.push(icon('sword') + (damage ? `После вашего блока пройдёт ${damage} урона.` : 'Вы полностью блокируете удар.'))
  }
  if (intent.block) lines.push(icon('shield') + `На ваш следующий ход получит ${intent.block} блока.`)
  if (intent.heal) lines.push(icon('heal') + `Восстановит ${intent.heal} здоровья.`)
  if (enemyBlock) lines.push(icon('shield') + `Сейчас щит поглотит ${enemyBlock} урона. В конце вашего хода остаток блока исчезнет.`)
  show(site.name, `
    <div class="foeDetails">
      <img src="${enemySprite(site)}" alt="">
      <div>${habits[site.tactic]}${site.heal ? '<br>Осталось лечений · ' + game.healsLeft : ''}</div>
    </div>
    <div class="lootType">Ближайший ход</div>
    <div class="forecast">${lines.map((text) => '<div>' + text + '</div>').join('')}</div>
  `, { label: 'К бою' })
}

const enemyContact = 460

// Use the actors' stationary layout boxes, even when a card animation is being interrupted.
function shootSeed(mouth: Point, color: string, fire: boolean) {
  const from = $('#plant')
  const to = $('#fighter')
  const x = from.offsetLeft + from.offsetWidth * (mouth[0] / 500 - 0.5)
  const y = from.offsetTop + from.offsetHeight * mouth[1] / 500
  const dx = to.offsetLeft - x
  const dy = to.offsetTop + to.offsetHeight * 0.42 - y
  const seed = document.createElement('span')
  seed.className = fire ? 'seed fire' : 'seed'
  seed.style.color = color
  seed.style.left = x + 'px'
  seed.style.top = y + 'px'
  $('.field').append(seed)
  const flight = seed.animate([
    { transform: 'scale(0)' },
    { transform: 'scale(1)', offset: 0.36 },
    { transform: `translate(${dx / 2}px, ${dy / 2 - to.offsetHeight * 0.18}px)`, offset: 0.68 },
    { transform: `translate(${dx}px, ${dy}px)` },
  ], { duration: enemyContact })
  flight.onfinish = () => seed.remove()
}

function blossom() {
  motion('#plant .aura', 'bloom')
  const petals = document.createElement('span')
  petals.className = 'blossom'
  petals.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 9; i++) {
    const leaf = document.createElement('i')
    leaf.style.left = 5 + i * 11 + '%'
    leaf.style.animationDelay = (i * 73) % 310 + 'ms'
    petals.append(leaf)
  }
  $('#plant').append(petals)
  setTimeout(() => petals.remove(), 1050)
}

export function enemyTurn(game: Battle, render: () => void) {
  if (game.busy || game.over) return
  game.busy = true
  render()
  const { attack, heal } = game.intent
  const model = enemyModels[game.site.skin]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  $('#plant').classList.remove('shielded')
  $('#intent').classList.add('attacking')
  const fiery = game.site.kind === 'boss' && attack > game.site.power
  const action = fiery ? 'spit' : model.action
  motion('#plant', attack ? action : heal ? 'restore' : 'guard')
  if (attack && action === 'spit' && !reduced && model.mouth) {
    shootSeed(model.mouth, model.color, fiery)
  }

  setTimeout(() => {
    const outcome = game.nextTurn()
    if (!outcome) return
    const { damage, block, restored } = outcome
    if (attack) {
      if (damage) impact('hero')
      motion('#fighter', !game.hp ? 'fallen' : damage ? 'hurt' : 'guard')
      popup('hero', damage ? '−' + damage : 'Блок!', '#ffdfb8')
    }
    const gains = []
    if (block) gains.push('Блок +' + block)
    if (restored) {
      if (!reduced) blossom()
      gains.push('+' + restored + ' ♥')
    }
    if (gains.length) popup('enemy', gains.join(' · '), restored ? '#bcffae' : '#a9efff')
    $('#intent').classList.remove('attacking')
    render()
  }, reduced ? 0 : enemyContact)
}
