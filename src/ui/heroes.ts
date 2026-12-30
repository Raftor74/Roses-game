import type { Hero } from '../game/content.ts'
import { effect, relicIcon } from './artifacts.ts'
import { $, icon } from './dom.ts'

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
  return element
}

export function setupHeroPicker(heroes: readonly Hero[], startJourney: (hero: Hero) => void) {
  const track = $('#portraits')
  const portraits = heroes.map(portrait)
  const pages = heroes.map((hero, index) => {
    const page = document.createElement('button')
    page.setAttribute('aria-label', `Показать героя · ${hero.name} · ${index + 1} из ${heroes.length}`)
    page.onclick = () => moveTo(index)
    return page
  })
  track.replaceChildren(...portraits)
  $('#heroPages').replaceChildren(...pages)
  let current = 0
  let step = 0

  function mark(index: number) {
    current = index
    for (const [i, portrait] of portraits.entries()) {
      portrait.tabIndex = step > 0 && i !== index ? -1 : 0
      portrait.dataset.active = String(i === index)
      pages[i]!.setAttribute('aria-current', String(i === index))
    }
  }

  function moveTo(index: number) {
    mark((index + heroes.length) % heroes.length)
    track.scrollTo({
      left: current * step,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  for (const [i, portrait] of portraits.entries()) {
    portrait.onclick = () => {
      if (step && i !== current) return moveTo(i)
      current = i
      startJourney(heroes[i]!)
    }
  }
  $('#prevHero').onclick = () => moveTo(current - 1)
  $('#nextHero').onclick = () => moveTo(current + 1)
  $('#heroPicker').onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (!step || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
    event.preventDefault()
    const focused = event.target === portraits[current]
    moveTo(current + (event.key === 'ArrowLeft' ? -1 : 1))
    if (focused) portraits[current]!.focus({ preventScroll: true })
  }

  // With equal-width, centered cards the first and last stops span the entire scroll range.
  function spacing() {
    return heroes.length > 1 ? (track.scrollWidth - track.clientWidth) / (heroes.length - 1) : 0
  }

  track.onscroll = () => {
    // Rotation can trigger a scroll before ResizeObserver has measured the new layout.
    if (!step || step !== spacing()) return
    const index = Math.round(track.scrollLeft / step)
    if (portraits[index] && index !== current && Math.abs(track.scrollLeft - index * step) <= 1) mark(index)
  }
  new ResizeObserver(() => {
    if (!track.clientWidth) return
    step = spacing()
    mark(current)
    track.scrollLeft = current * step
  }).observe(track)
}
