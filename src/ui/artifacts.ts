import { STAGES, treasures, type Artifact } from '../game/content.ts'
import type { Loot } from '../game/journey.ts'
import { cardButton, describeCard } from './cards.ts'
import { $, show } from './dom.ts'

export function relicIcon(item: Artifact) {
  if ('icon' in item) return `<img alt="" class="relicIcon" src="${item.icon}">`
  const tile = treasures.indexOf(item)
  const x = [0.5, 50, 99.5][tile % 3]
  const y = tile < 3 ? 0.5 : 44.4
  return `<span class="relicIcon found" style="--x:${x}%;--y:${y}%" aria-hidden="true"></span>`
}

const effects = {
  attack: 'к урону каждой карты атаки',
  defense: 'к блоку каждой карты защиты',
  heal: 'к лечению каждой карты лечения',
  energy: 'к энергии в первый ход боя',
  armor: 'к блоку в первый ход боя',
  costly: 'к основному эффекту карт за 2 и 3 энергии',
}

export function effect(item: Artifact) {
  return `+${item.bonus} ${effects[item.type]}`
}

export function artifactLine(item: Artifact, selected = false) {
  return `<div class="artifactLine${selected ? ' selected' : ''}">
    ${relicIcon(item)}
    <div><strong>${item.name}</strong><span>${effect(item)}</span></div>
  </div>`
}

function inspectArtifact(item: Artifact, items: readonly Artifact[]) {
  const others = items.filter((other) => other !== item)
  show(
    'Артефакты',
    `<div class="artifactList">
      ${artifactLine(item, true)}${others.map((other) => artifactLine(other)).join('')}
     </div>
     Бонусы складываются и действуют до конца похода. Усиленные значения на картах выделены зелёным.`
  )
}

export function showArtifacts(selector: '#mapArtifacts' | '#battleArtifacts', items: readonly Artifact[]) {
  const tray = $(selector)
  tray.replaceChildren()
  for (const [index, item] of items.entries()) {
    const button = document.createElement('button')
    button.className = 'relic'
    button.id = tray.id + '-' + index
    button.innerHTML = relicIcon(item)
    button.title = item.name + ' · ' + effect(item)
    button.setAttribute('aria-label', button.title)
    button.onclick = () => inspectArtifact(item, items)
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

export function showTreasure(place: string, loot: Loot, artifacts: readonly Artifact[]) {
  const options = { label: 'К карте', view: 'treasure' } as const
  if ('artifact' in loot) {
    const item = loot.artifact
    show(place, `
      <div class="lootType">Новый артефакт</div>
      <div id="lootArt">${relicIcon(item)}</div>
      <strong>${item.name}</strong><div>${effect(item)}</div>
      <small>Артефакт уже действует.</small>`, options)
  } else {
    const description = describeCard(loot.card, artifacts)
    show(place, `
      <div class="lootType">Редкая карта</div>
      <div id="lootArt"></div>
      <strong>${loot.card.name}</strong><div>${description.text}</div>
      <small>Карта добавлена в колоду и придёт в начале следующего боя.</small>`, options)
    $('#lootArt').append(cardButton(loot.card, description, true))
  }
}
