const $ = (selector) => document.querySelector(selector)
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const modal = $('dialog')
let game, run
function screen(selector) {
  for (const id of ['#choose', '#map', 'main']) $(id).hidden = id !== selector
}
heroes.forEach((hero, i) => {
  const button = document.createElement('button')
  const item = hero.startingArtifact
  button.className = 'portrait'
  button.style.setProperty('--color', hero.color)
  button.style.setProperty('--offset', hero.portraitOffset + '%')
  button.innerHTML = `
    <span class="picture"><img src="${hero.portrait}" alt=""></span>
    <strong>${hero.name}</strong>
    <span class="health">${icon('heart')} ${hero.maxHp} HP</span>
    <b>${relicIcon(item)} ${item.name}</b>
    <span class="bonus">${effect(item)}</span>`
  button.onclick = () => {
    run = new Journey(i)
    map()
  }
  $('#portraits').append(button)
})
function choose() {
  run = game = null
  screen('#choose')
}

function begin(i) {
  const visit = run.enter(i)
  if (!visit) return
  const site = run.sites[i]
  if (site.kind === 'secret') {
    map()
    showTreasure(site, visit)
    return
  }
  game = visit
  for (const id of ['#fighter', '#plant']) $(id).dataset.motion = ''
  for (const el of document.querySelectorAll('.popup')) el.remove()
  const hero = run.hero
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
  screen('main')
  render()
}
$('#guide').onclick = showGuide
$('#bestiary').onclick = openBestiary
$('#back').onclick = () => (run.path.length ? restart() : choose())
function restart() {
  show('Сменить героя?', 'Весь маршрут начнётся заново.', 'Сменить героя', choose, true)
}

function show(title, html, label = 'Понятно', action = null, cancel = false) {
  modal.classList.remove('reward', 'treasure', 'deckView', 'bestiary')
  $('#accept').hidden = false
  $('dialog h2').textContent = title
  $('#info').innerHTML = html
  $('#accept').textContent = label
  $('#cancel').hidden = !cancel
  $('#accept').onclick = action
  modal.showModal()
}
modal.oncancel = (e) => {
  if (game?.over) e.preventDefault()
}
$('#rules').onclick = () =>
  show(
    'Как играть',
    `
<p>Доберитесь до оранжереи и победите Алого зева. После боя здоровье не восстанавливается. Лечитесь картами в бою до ${run.hero.maxHp} HP.</p>
<p>Над врагом виден его следующий ход. Он может атаковать, ставить блок, лечиться и сочетать действия. Нажмите на намерение, чтобы узнать тактику и урон с учётом вашей защиты.</p>
<p>Щит рядом со здоровьем показывает действующий блок. Он поглощает урон до конца хода соперника. Цена карты указана рядом с молнией. Бесплатные карты можно играть без энергии.</p>
<p>За победу выберите карту, за мини-босса вы также получите артефакт. Нажмите на артефакт, чтобы увидеть его бонус. Значения на картах уже учитывают все усиления.</p>
<p>Завершите ход, чтобы враг выполнил намеченные действия. Вся рука уйдёт в сброс. Вы получите ${HAND_SIZE} карт и ${ENERGY_PER_TURN} энергии. Когда колода опустеет, сброс перемешается.</p>
<p>Клавиши 1–5 играют карты слева направо. Пробел завершает ход.</p>`
  )
$('#restartGame').onclick = restart
function describeCard(id, artifacts) {
  const { effects, boosts } = resolveCard(id, artifacts)
  const text = effects.map(({ kind, value }) => value + ' ' + kinds[kind].effect).join(' + ')
  const symbols = effects
    .map(({ kind, value }) => '<span>' + icon(kinds[kind].icon) + value + '</span>')
    .join('')
  return { text, symbols, boosts }
}

function cardButton(id, description, preview = false) {
  const c = cards[id]
  const button = document.createElement(preview ? 'div' : 'button')
  if (preview) button.setAttribute('role', 'img')
  button.className = 'card type' + c.kind
  button.title = c.name + ' · ' + description.text
  const summary = c.extra ? description.symbols : icon(c.icon) + description.text
  button.innerHTML = `
    <span class="cost">${icon('bolt')}${c.cost}</span>
    <span class="art"></span>
    <strong>${c.name}</strong>
    <span class="effect">${summary}</span>`
  if (rareIds.includes(id)) {
    button.classList.add('rareCard')
    button.style.setProperty('--x', [0.5, 50, 99.5][rareIds.indexOf(id)] + '%')
  } else if (id >= 3) {
    button.classList.add('newCard')
    button.style.setProperty('--x', ((id - 3) % 3) * 50 + '%')
    button.style.setProperty('--y', Math.floor((id - 3) / 3) * 50 + '%')
  }
  if (description.boosts.length) {
    button.classList.add('boosted')
    for (const item of description.boosts) button.title += ` · ${item.name} +${item.bonus}`
  }
  button.setAttribute('aria-label', button.title + ' · Энергия ' + c.cost)
  return button
}

function showDeck(title, ids) {
  if (!ids.length) return show(title, 'Пока пусто', 'Закрыть')
  const counts = new Map()
  for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1)

  show(`${title} · ${ids.length}`, '', 'Закрыть')
  modal.classList.add('deckView')
  const grid = $('#info')
  for (const [id, count] of [...counts].sort(([a], [b]) => a - b)) {
    const preview = cardButton(id, describeCard(id, run.artifacts), true)
    if (count > 1) {
      const badge = document.createElement('span')
      badge.className = 'copies'
      badge.textContent = '×' + count
      preview.append(badge)
      preview.setAttribute('aria-label', preview.getAttribute('aria-label') + ' · Количество ' + count)
    }
    grid.append(preview)
  }
  grid.scrollTop = 0
}
$('#collection').onclick = () => showDeck('Ваша колода', run.deck)
for (const pile of ['deck', 'discard']) {
  $('#' + pile).onclick = () => showDeck(pile === 'deck' ? 'Колода' : 'Сброс', game[pile])
}

function reward(artifact) {
  show(
    artifact ? 'Мини-босс побеждён!' : 'Район спасён!',
    `<div class="rewardHp">${icon('heart')} ${run.hp} / ${run.hero.maxHp} HP</div>
     ${artifact ? '<div class="lootType">Получен артефакт</div>' + artifactLine(artifact, true) : ''}
     <b>Выберите карту в колоду</b>
     <div id="options"></div>
     Новая карта придёт в начале следующего боя.`
  )
  $('#accept').hidden = true
  modal.classList.add('reward')
  for (const id of run.rewards) {
    const description = describeCard(id, run.artifacts)
    const button = cardButton(id, description)
    const slot = document.createElement('div')
    const label = document.createElement('small')
    label.textContent = description.text
    button.onclick = () => {
      if (!run.takeReward(id)) return
      modal.close()
      map()
    }
    slot.append(button, label)
    $('#options').append(slot)
  }
  $('#options button').focus()
}

function bar(selector, value, max) {
  const el = $(selector)
  el.style.setProperty('--fill', (100 * value) / max + '%')
  el.textContent = value + ' / ' + max
}

function render() {
  bar('#life', game.hp, run.hero.maxHp)
  bar('#foe', game.enemy, game.site.hp)
  $('#armor').innerHTML = game.block ? icon('shield') + game.block : ''
  renderEnemy()
  $('#power').textContent = game.energy
  $('#energyMax').textContent = '/' + game.maxEnergy
  $('#deck b').textContent = game.deck.length
  $('#discard b').textContent = game.discard.length
  $('#turn').textContent = (game.busy ? 'Ход врага' : 'Ваш ход') + ' · ' + game.turn
  for (const el of document.querySelectorAll('nav button,.pile,#end,#battleArtifacts button'))
    el.disabled = game.busy || game.over
  $('#hand').replaceChildren(
    ...game.hand.map((id, i) => {
      const card = cards[id]
      const button = cardButton(id, describeCard(id, game.artifacts))
      button.style.setProperty('--angle', (i - (game.hand.length - 1) / 2) * 3 + 'deg')
      button.style.setProperty('--lift', Math.pow(i - (game.hand.length - 1) / 2, 2) + '%')
      button.disabled = !game.canPlay(i)
      if (game.energy < card.cost) button.title = 'Не хватает энергии'
      else if (button.disabled && !game.busy && !game.over) button.title = 'Здоровье уже полное'
      button.onclick = () => play(i)
      return button
    })
  )
}

function popup(target, text, color) {
  const el = document.createElement('b')
  el.className = 'popup ' + target
  el.style.color = color
  el.textContent = text
  $('.field').append(el)
  setTimeout(() => el.remove(), 850)
}

function result() {
  const artifact = run.complete(game)
  const salute = game.hp > 0
  const pass = $('#fighter').dataset.motion === 'pass'
  if (salute) $('#fighter').classList.add('victory')
  setTimeout(
    () => {
      if (run.rewards.length) return reward(artifact)
      show(
        game.hp ? 'Розенвальд спасён!' : 'Поражение',
        (game.hp ? 'Алый зев побеждён. Город в безопасности.' : 'Вас остановил хищник «' + game.site.name + '».') +
          '<p>' +
          run.path.map((i) => run.sites[i].place).join(' → ') +
          '</p>',
        'К выбору героя',
        choose
      )
    },
    salute ? (pass ? 1450 : 1150) : 550
  )
}

function impact(target) {
  const slash = document.createElement('span')
  slash.className = 'impact ' + target
  $('.field').append(slash)
  setTimeout(() => slash.remove(), 850)
}

function motion(selector, name) {
  const actor = $(selector)
  actor.stopPass?.()
  actor.dataset.motion = ''
  actor.getBoundingClientRect() // Restart the animation on both HTML and SVG elements.
  actor.dataset.motion = name
}

function showHit(damage, defeated, absorbed) {
  motion('#plant', defeated ? 'fallen' : damage ? 'hurt' : 'guard')
  if (damage) impact('enemy')
  const shield = absorbed ? 'Блок −' + absorbed : ''
  const wound = damage ? '−' + damage + (absorbed ? ' HP' : '') : ''
  popup('enemy', [shield, wound].filter(Boolean).join(' · '), damage ? '#ffb396' : '#a9efff')
}

function play(i) {
  const { hp, enemy, block, enemyBlock } = game
  const played = game.play(i)
  if (!played) return
  for (const item of played.boosts) motion('#battleArtifacts-' + game.artifacts.indexOf(item), 'boost')
  const action = cardMotion(run.hero.animation, cards[played.id])
  motion('#fighter', action)
  const damage = enemy - game.enemy
  const defeated = !game.enemy
  const absorbed = enemyBlock - game.enemyBlock
  if (
    action === 'pass' &&
    typeof requestAnimationFrame === 'function' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    quarterbackPass($('#fighter'), $('#plant'), () => showHit(damage, defeated, absorbed))
  } else if (damage || absorbed) {
    showHit(damage, defeated, absorbed)
  }
  const gains = []
  if (game.block > block) gains.push('+' + (game.block - block) + ' блок')
  if (game.hp > hp) gains.push('+' + (game.hp - hp) + ' ♥')
  if (gains.length) popup('hero', gains.join(' · '), '#aeffdf')
  render()
  if (game.over) result()
}
$('#intent').onclick = inspectEnemy
$('#end').onclick = enemyTurn
document.addEventListener('keydown', (e) => {
  if (!game || modal.open || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Space' && !e.target.closest('button')) {
    e.preventDefault()
    $('#end').click()
  }
  if (/^[1-5]$/.test(e.key)) play(Number(e.key) - 1)
})
choose()
