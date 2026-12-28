const $ = (selector) => document.querySelector(selector)
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const modal = $('dialog')
let game, run
const relicIcon = (item) => `<img alt="" class="relicIcon" src="${item.icon}">`
function effect(item) {
  const effects = {
    attack: 'к урону каждой карты атаки',
    defense: 'к блоку каждой карты защиты',
    heal: 'к лечению каждой карты лечения',
  }
  return `+${item.bonus} ${effects[item.type]}`
}

function showArtifact(selector, item) {
  const button = $(selector)
  button.innerHTML = relicIcon(item) + ' ' + item.name
  button.title = 'Артефакт «' + item.name + '» · ' + effect(item)
  button.onclick = () =>
    show(
      item.name,
      `<div class="itemIcon">${relicIcon(item)}</div>
       <p>${effect(item)}</p>Артефакт действует весь поход. Бонус уже учтён на картах.`
    )
}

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
    <b>${relicIcon(item)} Артефакт «${item.name}»</b>
    <span>${effect(item)}</span>`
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

function map() {
  game = null
  screen('#map')
  const hero = run.hero
  $('#status').textContent = hero.name + '　♥ ' + run.hp + '/' + run.hero.maxHp
  showArtifact('#mapArtifact', run.artifact)
  $('#collection').innerHTML = icon('pile') + ' Колода · ' + run.deck.length
  $('#step').textContent =
    'Бой ' + (run.path.length + 1) + ' из ' + BATTLES_PER_RUN + '　·　Выберите направление'
  $('#paths').innerHTML =
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>'
  const routes = $('#paths svg')
  districts.forEach((site, i) => {
    const { x, y } = site
    const open = run.available.includes(i),
      done = run.path.includes(i)
    for (const j of site.next) {
      const destination = districts[j]
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', `M${x} ${y} L${destination.x} ${destination.y}`)
      if (done && (run.available.includes(j) || run.path.includes(j))) path.setAttribute('class', 'lit')
      routes.append(path)
    }
    const node = document.createElement('button')
    node.style.left = x + '%'
    node.style.top = y + '%'
    node.disabled = !open
    node.className = done ? 'done' : ''
    const marker = done ? '✓ ' : site.next.length ? '' : '♛ '
    const caption = done ? 'Пройдено' : site.heal ? `После боя +${site.heal} ♥` : 'Финальный бой'
    node.innerHTML = `<strong>${marker}${site.place}</strong><small>${caption}</small>`
    node.onclick = () => begin(i)
    $('#paths').append(node)
  })
}

function begin(i) {
  for (const id of ['#fighter', '#plant']) $(id).dataset.motion = ''
  for (const el of document.querySelectorAll('.popup')) el.remove()
  game = run.enter(i)
  const hero = run.hero
  $('#who').textContent = hero.name
  showArtifact('#battleArtifact', game.artifact)
  $('#monster').textContent = game.site.name
  $('#round').textContent = game.site.place + ' · ' + run.path.length + '/' + BATTLES_PER_RUN
  $('#fighter').className = 'actor hero is-' + hero.animation
  $('#fighter').innerHTML = heroArt(hero)
  $('#plant').innerHTML = plantArt(i)
  $('#plant').style.setProperty('--hue', game.site.hue + 'deg')
  $('#plant').classList.toggle('boss', !game.site.next.length)
  screen('main')
  render()
}
$('#back').onclick = () => (run.path.length ? restart() : choose())
function restart() {
  show('Сменить героя?', 'Весь маршрут начнётся заново.', 'Сменить героя', choose, true)
}

function show(title, html, label = 'Понятно', action = null, cancel = false) {
  modal.classList.remove('reward')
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
<p>Победите трёх хищников. Здоровье сохраняется между боями. Артефакт «${
      game.artifact.name
    }» даёт ${effect(
      game.artifact
    )}. Бонус уже учтён на картах. Число над цветком показывает силу ближайшей атаки.</p>
<p>Цена карты указана рядом с молнией. Бесплатные карты можно сыграть даже без энергии. После первых двух побед выберите одну из трёх новых карт. Шип ранит врага, щит поглощает урон до конца хода, а ромашка лечит до ${
      run.hero.maxHp
    } здоровья.</p>
<p>Завершите ход, чтобы враг атаковал. Вся рука уйдёт в сброс. Вы получите ${HAND_SIZE} карт и ${ENERGY_PER_TURN} энергии. Когда колода опустеет, сброс перемешается.</p>
<p>Клавиши 1–5 играют карты слева направо. Пробел завершает ход.</p>`
  )
$('#restartGame').onclick = restart
function describeCard(id, artifact) {
  const effects = cardEffects(id, artifact)
  const text = effects.map(({ kind, value }) => value + ' ' + kinds[kind].effect).join(' + ')
  const symbols = effects
    .map(({ kind, value }) => '<span>' + icon(kinds[kind].icon) + value + '</span>')
    .join('')
  return { text, symbols, boosted: effects[0].value > cards[id].value }
}

function cardButton(id, description) {
  const c = cards[id]
  const button = document.createElement('button')
  button.className = 'card type' + c.kind
  button.title = c.name + ' · ' + description.text
  button.setAttribute('aria-label', button.title + ' · Энергия ' + c.cost)
  const summary = c.extra ? description.symbols : icon(c.icon) + description.text
  button.innerHTML = `
    <span class="cost">${icon('bolt')}${c.cost}</span>
    <span class="art"></span>
    <strong>${c.name}</strong>
    <span class="effect">${summary}</span>`
  if (id >= 3) {
    button.classList.add('newCard')
    button.style.setProperty('--x', ((id - 3) % 3) * 50 + '%')
    button.style.setProperty('--y', Math.floor((id - 3) / 3) * 50 + '%')
  }
  if (description.boosted) {
    button.classList.add('boosted')
    button.title += ' · ' + game.artifact.name + ' +' + game.artifact.bonus
  }
  return button
}

function showDeck(title, ids) {
  const counts = new Map()
  for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1)
  const rows = [...counts.keys()]
    .sort((a, b) => a - b)
    .map((id) => {
      const { name, cost } = cards[id]
      const { text } = describeCard(id, run.artifact)
      return `<p>${name} × ${counts.get(id)}<br><small>${icon('bolt')}${cost} · ${text}</small></p>`
    })
  show(title, rows.join('') || 'Пока пусто')
}
$('#collection').onclick = () => showDeck('Ваша колода', run.deck)
for (const pile of ['deck', 'discard']) {
  $('#' + pile).onclick = () => showDeck(pile === 'deck' ? 'Колода' : 'Сброс', game[pile])
}

function reward() {
  show(
    'Район спасён!',
    `<p>Здоровье после отдыха ${run.hp}/${run.hero.maxHp}</p>
     <b>Выберите карту в колоду</b>
     <div id="options"></div>
     Новая карта придёт в начале следующего боя.`
  )
  $('#accept').hidden = true
  modal.classList.add('reward')
  for (const id of run.rewards) {
    const description = describeCard(id, game.artifact)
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
  $('#damage').textContent = game.attack
  $('#power').textContent = game.energy
  $('#energyMax').textContent = '/' + ENERGY_PER_TURN
  $('#deck b').textContent = game.deck.length
  $('#discard b').textContent = game.discard.length
  $('#turn').textContent = (game.busy ? 'Ход врага' : 'Ваш ход') + ' · ' + game.turn
  for (const el of document.querySelectorAll('nav button,.pile,#end,#battleArtifact'))
    el.disabled = game.busy || game.over
  $('#hand').replaceChildren(
    ...game.hand.map((id, i) => {
      const card = cards[id]
      const button = cardButton(id, describeCard(id, game.artifact))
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
  run.complete(game)
  const salute = game.hp > 0
  const pass = $('#fighter').dataset.motion === 'pass'
  if (salute) $('#fighter').classList.add('victory')
  setTimeout(
    () => {
      if (run.rewards.length) return reward()
      show(
        game.hp ? 'Розенвальд спасён!' : 'Поражение',
        (game.hp ? 'Все три хищника побеждены.' : 'Вас остановил хищник «' + game.site.name + '».') +
          '<p>' +
          run.path.map((i) => districts[i].place).join(' → ') +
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
  void actor.offsetWidth
  actor.dataset.motion = name
}

function showHit(damage, defeated) {
  motion('#plant', defeated ? 'fallen' : 'hurt')
  impact('enemy')
  popup('enemy', '−' + damage, '#ffb396')
}

function play(i) {
  const { hp, enemy, block } = game
  const played = game.play(i)
  if (!played) return
  if (played.boosted) motion('#battleArtifact', 'boost')
  const action = cardMotion(run.hero.animation, cards[played.id])
  motion('#fighter', action)
  const damage = enemy - game.enemy
  const defeated = !game.enemy
  if (
    action === 'pass' &&
    typeof requestAnimationFrame === 'function' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    quarterbackPass($('#fighter'), $('#plant'), () => showHit(damage, defeated))
  } else if (damage) {
    showHit(damage, defeated)
  }
  const gains = []
  if (game.block > block) gains.push('+' + (game.block - block) + ' блок')
  if (game.hp > hp) gains.push('+' + (game.hp - hp) + ' ♥')
  if (gains.length) popup('hero', gains.join(' · '), '#aeffdf')
  render()
  if (game.over) result()
}
$('#end').onclick = () => {
  if (game.busy || game.over) return
  $('#fighter').stopPass?.()
  motion('#plant', 'bite')
  game.busy = true
  render()
  $('#intent').classList.add('attacking')
  setTimeout(() => {
    const before = game.hp
    game.nextTurn()
    if (game.hp < before) impact('hero')
    motion('#fighter', !game.hp ? 'fallen' : before === game.hp ? 'guard' : 'hurt')
    $('#intent').classList.remove('attacking')
    popup('hero', before === game.hp ? 'Блок!' : '−' + (before - game.hp), '#ffdfb8')
    render()
    if (game.over) result()
  }, 650)
}
document.addEventListener('keydown', (e) => {
  if (!game || modal.open || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Space' && !e.target.closest('button')) {
    e.preventDefault()
    $('#end').click()
  }
  if (/^[1-5]$/.test(e.key)) play(Number(e.key) - 1)
})
choose()
