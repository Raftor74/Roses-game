import { $ } from './dom.ts'

type Target = 'hero' | 'enemy'

export function popup(target: Target, text: string, color: string) {
  const el = document.createElement('b')
  el.className = 'popup ' + target
  el.style.color = color
  el.textContent = text
  $('.field').append(el)
  setTimeout(() => el.remove(), 850)
}

export function impact(target: Target) {
  const slash = document.createElement('span')
  slash.className = 'impact ' + target
  $('.field').append(slash)
  setTimeout(() => slash.remove(), 850)
}

export function motion(selector: string, name: string) {
  const actor = $(selector)
  actor.dataset.motion = ''
  actor.getBoundingClientRect() // Restart the animation on both HTML and SVG elements.
  actor.dataset.motion = name
}

export function showHit(damage: number, defeated: boolean, absorbed: number) {
  motion('#plant', defeated ? 'fallen' : damage ? 'hurt' : 'guard')
  if (damage) impact('enemy')
  const shield = absorbed ? 'Блок −' + absorbed : ''
  const wound = damage ? '−' + damage + (absorbed ? ' HP' : '') : ''
  popup('enemy', [shield, wound].filter(Boolean).join(' · '), damage ? '#ffb396' : '#a9efff')
}
