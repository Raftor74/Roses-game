import { resolveCard } from '../game/battle.ts'
import { cards, cardTypes, rareCards, rewardCards, type Artifact, type Card } from '../game/content.ts'
import { $, icon, show } from './dom.ts'

const kinds = {
  attack: { effect: 'урона', icon: 'sword' },
  defense: { effect: 'блока', icon: 'shield' },
  heal: { effect: 'лечения', icon: 'heal' },
}

export function describeCard(card: Card, artifacts: readonly Artifact[]) {
  const { effects, boosts } = resolveCard(card, artifacts)
  const text = effects.map(({ type, value }) => value + ' ' + kinds[type].effect).join(' + ')
  const symbols = effects
    .map(({ type, value }) => '<span>' + icon(kinds[type].icon) + value + '</span>')
    .join('')
  return { text, symbols, boosts }
}

type Description = ReturnType<typeof describeCard>

export function cardButton(card: Card, description: Description): HTMLButtonElement
export function cardButton(card: Card, description: Description, preview: true): HTMLDivElement
export function cardButton(card: Card, description: Description, preview = false) {
  const element = document.createElement(preview ? 'div' : 'button')
  if (preview) element.setAttribute('role', 'img')
  element.className = 'card type' + cardTypes.indexOf(card.type)
  element.title = card.name + ' · ' + description.text
  const summary = card.extra ? description.symbols : icon(kinds[card.type].icon) + description.text
  element.innerHTML = `
    <span class="cost">${icon('bolt')}${card.cost}</span>
    <span class="art"></span>
    <strong>${card.name}</strong>
    <span class="effect">${summary}</span>`
  const rare = rareCards.indexOf(card)
  const reward = rewardCards.indexOf(card)
  if (rare >= 0) {
    element.classList.add('rareCard')
    element.style.setProperty('--x', [0.5, 50, 99.5][rare] + '%')
  } else if (reward >= 0) {
    element.classList.add('newCard')
    element.style.setProperty('--x', (reward % 3) * 50 + '%')
    element.style.setProperty('--y', Math.floor(reward / 3) * 50 + '%')
  }
  if (description.boosts.length) {
    element.classList.add('boosted')
    for (const item of description.boosts) element.title += ` · ${item.name} +${item.bonus}`
  }
  element.setAttribute('aria-label', element.title + ' · Энергия ' + card.cost)
  return element
}

export function showDeck(title: string, deck: readonly Card[], artifacts: readonly Artifact[]) {
  if (!deck.length) return show(title, 'Пока пусто', { label: 'Закрыть' })
  const counts = new Map<Card, number>()
  for (const card of deck) counts.set(card, (counts.get(card) ?? 0) + 1)

  show(`${title} · ${deck.length}`, '', { label: 'Закрыть', view: 'deckView' })
  const grid = $('#info')
  for (const card of cards) {
    const count = counts.get(card)
    if (!count) continue
    const preview = cardButton(card, describeCard(card, artifacts), true)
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
