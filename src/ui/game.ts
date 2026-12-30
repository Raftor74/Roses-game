import { Battle } from '../game/battle.ts'
import { ENERGY_PER_TURN, HAND_SIZE, STAGES, roomTypes, type Hero, type Treasure } from '../game/content.ts'
import { Journey } from '../game/journey.ts'
import { cardMotion, heroArt } from './actors.ts'
import { artifactLine, effect, relicIcon, showArtifacts, showTreasure } from './artifacts.ts'
import { cardButton, describeCard, showDeck } from './cards.ts'
import { $, button, icon, screen, show } from './dom.ts'
import { motion, popup, showHit } from './effects.ts'
import { enemyArt, enemyModels } from './enemies.ts'
import { enemyTurn, inspectEnemy, openBestiary, renderEnemy } from './enemy-ui.ts'
import { showMap } from './map.ts'
import { quarterbackPass } from './pass.ts'

function choose() {
  screen('#choose')
}

function restart() {
  show('Сменить героя?', 'Весь маршрут начнётся заново.', {
    label: 'Сменить героя', action: choose, cancel: true,
  })
}

function startJourney(hero: Hero) {
  const run = new Journey(hero)
  $('#back').onclick = () => (run.path.length ? restart() : choose())

  function map() {
    showMap(run, (site) => {
      const visit = run.enter(site)
      if (!visit) return
      if (visit instanceof Battle) {
        beginBattle(run, visit, map)
      } else {
        map()
        showTreasure(site.place, visit, run.artifacts)
      }
    })
  }
  map()
}

function portrait(hero: Hero) {
  const element = document.createElement('button')
  const item = hero.startingArtifact
  element.className = 'portrait'
  element.style.setProperty('--color', hero.color)
  element.style.setProperty('--offset', hero.portraitOffset + '%')
  element.innerHTML = `
    <span class="picture"><img src="${hero.portrait}" alt=""></span>
    <strong>${hero.name}</strong>
    <span class="health">${icon('heart')} ${hero.maxHp} HP</span>
    <b>${relicIcon(item)} ${item.name}</b>
    <span class="bonus">${effect(item)}</span>`
  element.onclick = () => startJourney(hero)
  return element
}

export function start(heroes: readonly Hero[]) {
  $('#portraits').replaceChildren(...heroes.map(portrait))
  $('#bestiary').onclick = openBestiary
  $('#restartGame').onclick = restart
  document.addEventListener('keydown', (event) => {
    if ($('main').hidden || $('dialog').open) return
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.code === 'Space' && !(event.target instanceof Element && event.target.closest('button'))) {
      event.preventDefault()
      button('#end').click()
    }
    if (/^[1-5]$/.test(event.key)) {
      document.querySelectorAll<HTMLButtonElement>('#hand button')[Number(event.key) - 1]?.click()
    }
  })
  choose()
}

function rules(maxHp: number) {
  show(
    'Как играть',
    `
<p>Доберитесь до оранжереи и победите Алого зева. После боя здоровье не восстанавливается. Лечитесь картами в бою до ${maxHp} HP.</p>
<p>Над врагом виден его следующий ход. Он может атаковать, ставить блок, лечиться и сочетать действия. Нажмите на намерение, чтобы узнать тактику и урон с учётом вашей защиты.</p>
<p>Щит рядом со здоровьем показывает действующий блок. Он поглощает урон до конца хода соперника. Цена карты указана рядом с молнией. Бесплатные карты можно играть без энергии.</p>
<p>За победу выберите карту, за мини-босса вы также получите артефакт. Нажмите на артефакт, чтобы увидеть его бонус. Значения на картах уже учитывают все усиления.</p>
<p>Завершите ход, чтобы враг выполнил намеченные действия. Вся рука уйдёт в сброс. Вы получите ${HAND_SIZE} карт и ${ENERGY_PER_TURN} энергии. Когда колода опустеет, сброс перемешается.</p>
<p>Клавиши 1–5 играют карты слева направо. Пробел завершает ход.</p>`
  )
}

function reward(run: Journey, artifact: Treasure | undefined, map: () => void) {
  show(
    artifact ? 'Мини-босс побеждён!' : 'Район спасён!',
    `<div class="rewardHp">${icon('heart')} ${run.hp} / ${run.hero.maxHp} HP</div>
     ${artifact ? '<div class="lootType">Получен артефакт</div>' + artifactLine(artifact, true) : ''}
     <b>Выберите карту в колоду</b>
     <div id="options"></div>
     Новая карта придёт в начале следующего боя.`,
    { view: 'reward', required: true }
  )
  for (const card of run.rewards) {
    const description = describeCard(card, run.artifacts)
    const button = cardButton(card, description)
    const slot = document.createElement('div')
    const label = document.createElement('small')
    label.textContent = description.text
    button.onclick = () => {
      if (!run.takeReward(card)) return
      $('dialog').close()
      map()
    }
    slot.append(button, label)
    $('#options').append(slot)
  }
  $('#options button').focus()
}

function bar(selector: string, value: number, max: number) {
  const el = $(selector)
  el.style.setProperty('--fill', (100 * value) / max + '%')
  el.textContent = value + ' / ' + max
}

function renderBattle(game: Battle, play: (index: number) => void) {
  bar('#life', game.hp, game.maxHp)
  bar('#foe', game.enemy, game.site.hp)
  $('#armor').innerHTML = game.block ? icon('shield') + game.block : ''
  renderEnemy(game)
  $('#power').textContent = String(game.energy)
  $('#energyMax').textContent = '/' + game.maxEnergy
  $('#deck b').textContent = String(game.deck.length)
  $('#discard b').textContent = String(game.discard.length)
  $('#turn').textContent = (game.busy ? 'Ход врага' : 'Ваш ход') + ' · ' + game.turn
  const controls = 'nav button, .pile, #end, #battleArtifacts button'
  for (const el of document.querySelectorAll<HTMLButtonElement>(controls)) {
    el.disabled = game.busy || game.over
  }
  $('#hand').replaceChildren(
    ...game.hand.map((card, i) => {
      const button = cardButton(card, describeCard(card, game.artifacts))
      const offset = i - (game.hand.length - 1) / 2
      button.style.setProperty('--angle', offset * 3 + 'deg')
      button.style.setProperty('--lift', offset ** 2 + '%')
      button.disabled = !game.canPlay(i)
      if (game.energy < card.cost) button.title = 'Не хватает энергии'
      else if (button.disabled && !game.busy && !game.over) button.title = 'Здоровье уже полное'
      button.onclick = () => play(i)
      return button
    })
  )
}

function beginBattle(run: Journey, game: Battle, map: () => void) {
  for (const id of ['#fighter', '#plant']) $(id).dataset.motion = ''
  for (const el of document.querySelectorAll('.popup')) el.remove()
  const { hero } = run
  const { site } = game
  $('#who').textContent = hero.name
  showArtifacts('#battleArtifacts', game.artifacts)
  $('#monster').textContent = site.name
  $('#rank').innerHTML = icon('room-' + site.kind) + ' ' + roomTypes[site.kind].label
  $('#round').textContent = site.place + ' · ' + run.path.length + '/' + STAGES
  $('#fighter').className = 'actor hero is-' + hero.animation
  $('#fighter').innerHTML = heroArt(hero)
  $('#plant').className = 'actor enemy ' + site.kind + ' is-' + site.skin
  $('#plant').innerHTML = enemyArt(site)
  $('#plant').style.setProperty('--accent', enemyModels[site.skin].color)
  $('#intent').dataset.label = ''

  let stopPass: (() => void) | undefined

  function interruptPass() {
    stopPass?.()
    stopPass = undefined
  }

  $('#rules').onclick = () => rules(game.maxHp)
  $('#intent').onclick = () => inspectEnemy(game)
  $('#deck').onclick = () => showDeck('Колода', game.deck, game.artifacts)
  $('#discard').onclick = () => showDeck('Сброс', game.discard, game.artifacts)
  $('#end').onclick = () => {
    interruptPass()
    enemyTurn(game, render)
  }

  function render() {
    renderBattle(game, play)
    if (game.over) result(run, game, map)
  }

  function play(i: number) {
    const { hp, enemy, block, enemyBlock } = game
    const played = game.play(i)
    if (!played) return
    for (const item of played.boosts) motion('#battleArtifacts-' + game.artifacts.indexOf(item), 'boost')
    interruptPass()
    const action = cardMotion(hero.animation, played.card)
    motion('#fighter', action)
    const damage = enemy - game.enemy
    const defeated = !game.enemy
    const absorbed = enemyBlock - game.enemyBlock
    if (
      action === 'pass' &&
      typeof requestAnimationFrame === 'function' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      stopPass = quarterbackPass($('#fighter'), $('#plant'), () => showHit(damage, defeated, absorbed))
    } else if (damage || absorbed) {
      showHit(damage, defeated, absorbed)
    }
    const gains = []
    if (game.block > block) gains.push('+' + (game.block - block) + ' блок')
    if (game.hp > hp) gains.push('+' + (game.hp - hp) + ' ♥')
    if (gains.length) popup('hero', gains.join(' · '), '#aeffdf')
    render()
  }

  screen('main')
  render()
}

function result(run: Journey, game: Battle, map: () => void) {
  const artifact = run.complete(game)
  const won = game.hp > 0
  const pass = $('#fighter').dataset.motion === 'pass'
  if (won) $('#fighter').classList.add('victory')
  const delay = won ? (pass ? 1450 : 1150) : 550
  setTimeout(() => {
    if (run.rewards.length) return reward(run, artifact, map)
    const message = won
      ? 'Алый зев побеждён. Город в безопасности.'
      : `Вас остановил хищник «${game.site.name}».`
    const path = run.path.map((site) => site.place).join(' → ')
    show(won ? 'Розенвальд спасён!' : 'Поражение', `${message}<p>${path}</p>`, {
      label: 'К выбору героя', action: choose, required: true,
    })
  }, delay)
}
