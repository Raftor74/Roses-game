import { Battle } from '../game/battle.ts'
import { ENERGY_PER_TURN, HAND_SIZE, STAGES, roomTypes, type Hero, type Treasure } from '../game/content.ts'
import { Journey } from '../game/journey.ts'
import { cardMotion, heroArt } from './actors.ts'
import { artifactLine, showArtifacts, showTreasure } from './artifacts.ts'
import { cardButton, describeCard, showDeck } from './cards.ts'
import { $, button, icon, screen, show } from './dom.ts'
import { animateFlight, motion, popup, showHit, type Flight } from './effects.ts'
import { enemyArt, enemyModels } from './enemies.ts'
import { enemyTurn, inspectEnemy, openBestiary, renderEnemy } from './enemy-ui.ts'
import { setupHeroPicker } from './heroes.ts'
import { setupMap, showMap } from './map.ts'
import { owlStrike } from './owl.ts'
import { quarterbackPass } from './pass.ts'
import { whipStrike } from './whip.ts'

const flights: Partial<Record<ReturnType<typeof cardMotion>, Flight>> = {
  pass: quarterbackPass,
  swoop: owlStrike,
  whip: whipStrike,
}

function choose() {
  screen('#choose')
}

function restart() {
  show('Сменить героя?', 'Весь маршрут начнётся заново.', {
    label: 'Сменить героя', action: choose, cancel: { label: 'Назад' },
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
        showTreasure(site.place, visit, run, map)
      }
    })
  }
  map()
}

export function start(heroes: readonly Hero[]) {
  setupMap()
  setupHeroPicker(heroes, startJourney)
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
<p>После победы возьмите одну карту или нажмите «Не брать карту». Новые карты можно вытянуть со второго хода. Артефакт за мини-босса останется у вас при любом выборе.</p>
<p>Завершите ход, чтобы враг выполнил намеченные действия. Вся рука уйдёт в сброс. Вы получите ${HAND_SIZE} карт и ${ENERGY_PER_TURN} энергии. Когда колода опустеет, сброс перемешается.</p>
<p>Клавиши 1–5 играют карты слева направо. Пробел завершает ход.</p>`
  )
}

function reward(run: Journey, artifact: Treasure | undefined, map: () => void) {
  show(
    run.path.at(-1)?.kind === 'elite' ? 'Мини-босс побеждён!' : 'Район спасён!',
    `<div class="rewardHp">${icon('heart')} ${run.hp} / ${run.hero.maxHp} HP</div>
     ${artifact ? '<div class="lootType">Получен артефакт</div>' + artifactLine(artifact, true) : ''}
     <b>Выберите карту в колоду</b>
     <div id="options"></div>
     <small>Новые карты можно вытянуть со второго хода.</small>`,
    {
      view: 'reward', required: true, label: 'Не брать карту',
      action: () => { if (run.skipReward()) map() },
    }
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

  let stopFlight: (() => void) | undefined

  function interruptFlight() {
    stopFlight?.()
    stopFlight = undefined
  }

  $('#rules').onclick = () => rules(game.maxHp)
  $('#intent').onclick = () => inspectEnemy(game)
  $('#deck').onclick = () => showDeck('Колода', game.deck, game.artifacts)
  $('#discard').onclick = () => showDeck('Сброс', game.discard, game.artifacts)
  $('#end').onclick = () => {
    interruptFlight()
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
    interruptFlight()
    const action = cardMotion(hero.animation, played.card)
    const flight = flights[action]
    $('#fighter').classList.toggle('stealing', played.stolen > 0)
    motion('#fighter', action)
    const damage = enemy - game.enemy
    const defeated = !game.enemy
    const absorbed = enemyBlock - game.enemyBlock
    const gains: string[] = []
    if (game.block > block) gains.push('+' + (game.block - block) + ' блок')
    if (game.hp > hp) gains.push('+' + (game.hp - hp) + ' ♥')
    const showGains = () => {
      for (const item of played.boosts) motion('#battleArtifacts-' + game.artifacts.indexOf(item), 'boost')
      if (gains.length) popup('hero', gains.join(' · '), '#aeffdf')
    }
    if (!played.stolen) showGains()
    const onHit = () => {
      if (damage || absorbed) showHit(damage, defeated, absorbed)
      if (played.stolen) showGains()
    }
    if (
      flight &&
      typeof requestAnimationFrame === 'function' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      stopFlight = animateFlight($('#fighter'), $('#plant'), flight, onHit)
    } else {
      onHit()
    }
    render()
  }

  screen('main')
  render()
}

function result(run: Journey, game: Battle, map: () => void) {
  const artifact = run.complete(game)
  const won = game.hp > 0
  const inFlight = $('#fighter').classList.contains('inFlight')
  if (won) $('#fighter').classList.add('victory')
  const delay = won ? (inFlight ? 1450 : 1150) : 550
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
