import { treasures, type Artifact } from '../game/content.ts'
import type { Journey, Loot } from '../game/journey.ts'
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
  if (item.type === 'lifesteal') return `Крадёт до\u00a0${item.bonus}\u00a0HP при ударе`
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
  const hint = item.type === 'lifesteal'
    ? 'Герой восстанавливает HP за счёт урона, прошедшего через блок врага. Урон карты остаётся прежним.'
    : 'Бонусы складываются и действуют до конца похода. Усиленные значения на картах выделены зелёным.'
  show(
    'Артефакты',
    `<div class="artifactList">
      ${artifactLine(item, true)}${others.map((other) => artifactLine(other)).join('')}
     </div>
     ${hint}`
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
    // The starting item has its own slot alongside the six unique treasures.
    for (let i = items.length; i < 1 + treasures.length; i++) {
      const slot = document.createElement('span')
      slot.className = 'emptyRelic'
      slot.setAttribute('aria-hidden', 'true')
      tray.append(slot)
    }
  }
}

export function showTreasure(place: string, loot: Loot, run: Journey, map: () => void) {
  if ('artifact' in loot) {
    map()
    const item = loot.artifact
    show(place, `
      <div class="lootType">Новый артефакт</div>
      <div id="lootArt">${relicIcon(item)}</div>
      <strong>${item.name}</strong><div>${effect(item)}</div>
      <small>Артефакт уже действует.</small>`, { label: 'К карте', view: 'treasure' })
  } else {
    const description = describeCard(loot.card, run.artifacts)
    show(place, `
      <div class="lootType">Редкая карта</div>
      <div id="lootArt"></div>
      <strong>${loot.card.name}</strong><div>${description.text}</div>
      <small>Карту можно будет вытянуть со второго хода.</small>`, {
      view: 'treasure', required: true, label: 'Взять карту',
      action: () => { if (run.takeReward(loot.card)) map() },
      cancel: { label: 'Не брать карту', action: () => { if (run.skipReward()) map() } },
    })
    $('#lootArt').append(cardButton(loot.card, description, true))
  }
}
