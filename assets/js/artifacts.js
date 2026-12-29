function relicIcon(item) {
  if (item.icon) return `<img alt="" class="relicIcon" src="${item.icon}">`
  const x = [0.5, 50, 99.5][item.tile % 3]
  const y = item.tile < 3 ? 0.5 : 44.4
  return `<span class="relicIcon found" style="--x:${x}%;--y:${y}%" aria-hidden="true"></span>`
}

function effect(item) {
  const effects = {
    attack: 'к урону каждой карты атаки',
    defense: 'к блоку каждой карты защиты',
    heal: 'к лечению каждой карты лечения',
    energy: 'к энергии в первый ход боя',
    armor: 'к блоку в первый ход боя',
    costly: 'к основному эффекту карт за 2 и 3 энергии',
  }
  return `+${item.bonus} ${effects[item.type]}`
}

function artifactLine(item, selected = false) {
  return `<div class="artifactLine${selected ? ' selected' : ''}">
    ${relicIcon(item)}
    <div><strong>${item.name}</strong><span>${effect(item)}</span></div>
  </div>`
}

function inspectArtifact(item) {
  const others = run.artifacts.filter((other) => other !== item)
  show(
    'Артефакты',
    `<div class="artifactList">
      ${artifactLine(item, true)}${others.map((other) => artifactLine(other)).join('')}
     </div>
     Бонусы складываются и действуют до конца похода. Усиленные значения на картах выделены зелёным.`
  )
}

function showArtifacts(selector, items) {
  const tray = $(selector)
  tray.replaceChildren()
  for (const [index, item] of items.entries()) {
    const button = document.createElement('button')
    button.className = 'relic'
    button.id = tray.id + '-' + index
    button.innerHTML = relicIcon(item)
    button.title = item.name + ' · ' + effect(item)
    button.setAttribute('aria-label', button.title)
    button.onclick = () => inspectArtifact(item)
    if (selector === '#battleArtifacts' && ['energy', 'armor'].includes(item.type)) {
      button.dataset.motion = 'boost'
    }
    tray.append(button)
  }
  if (selector === '#mapArtifacts') {
    // At most one extra artifact per stage before the final boss.
    for (let i = items.length; i < STAGES; i++) {
      const slot = document.createElement('span')
      slot.className = 'emptyRelic'
      slot.setAttribute('aria-hidden', 'true')
      tray.append(slot)
    }
  }
}

function showTreasure(site, loot) {
  const item = loot.artifact
  const card = item ? null : describeCard(loot.card, run.artifacts)
  const intro = item ? 'Новый артефакт' : 'Редкая карта'
  const art = item ? relicIcon(item) : ''
  const name = item ? item.name : cards[loot.card].name
  const text = item ? effect(item) : card.text
  const note = item ? 'Артефакт уже действует.' : 'Карта добавлена в колоду и придёт в начале следующего боя.'
  show(
    site.place,
    `<div class="lootType">${intro}</div>
     <div id="lootArt">${art}</div>
     <strong>${name}</strong><div>${text}</div>
     <small>${note}</small>`,
    'К карте'
  )
  modal.classList.add('treasure')
  if (card) $('#lootArt').append(cardButton(loot.card, card, true))
}
