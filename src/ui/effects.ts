import { $ } from './dom.ts'

type Target = 'hero' | 'enemy'

export interface Flight {
  size: number
  contact: number
  duration: number
  prepare(svg: SVGSVGElement, targetX: number, targetY: number): (time: number) => void
}

// Both projectiles travel in the hero's SVG coordinates, even outside the sprite.
export function animateFlight(fighter: HTMLElement, enemy: HTMLElement, flight: Flight, onHit: () => void) {
  const svg = $<SVGSVGElement>('svg', fighter)
  const box = svg.getBoundingClientRect()
  const plant = enemy.getBoundingClientRect()
  const scale = flight.size / box.width
  const targetX = (plant.left + plant.width * 0.37 - box.left) * scale
  const targetY = (plant.top + plant.height * 0.4 - box.top) * scale
  const draw = flight.prepare(svg, targetX, targetY)
  const start = performance.now()
  let frameId = 0
  let pending = true

  // Playing another card or ending the turn resolves a pending hit exactly once.
  function hit() {
    if (!pending) return
    pending = false
    onHit()
  }

  function stop() {
    cancelAnimationFrame(frameId)
    if (!svg.isConnected) return
    fighter.classList.remove('inFlight')
    hit()
  }

  function frame(now: number) {
    const time = Math.max(0, now - start)
    if (time >= flight.duration || !svg.isConnected) return stop()
    draw(time)
    if (time >= flight.contact) hit()
    frameId = requestAnimationFrame(frame)
  }

  fighter.classList.add('inFlight')
  frame(start)
  return stop
}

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
