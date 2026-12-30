import { ROOMS_BEFORE_BOSS, STAGES, roomTypes } from '../game/content.ts'
import type { Journey, Site } from '../game/journey.ts'
import { showArtifacts } from './artifacts.ts'
import { showDeck } from './cards.ts'
import { $, icon, screen, show } from './dom.ts'

type Visit = (site: Site) => void

function centerRoute() {
  if ($('#map').hidden) return
  document.querySelector('.room.open')?.scrollIntoView({ block: 'center', inline: 'center' })
}

export function setupMap() {
  $('#paths').style.setProperty('--stages', String(STAGES))
  $('#step').onclick = centerRoute
  new ResizeObserver(centerRoute).observe($('#route'))
}

function reachableRooms(run: Journey) {
  const reachable = new Set(run.available)
  // Rooms are stored in stage order.
  for (const site of run.sites) {
    if (!reachable.has(site)) continue
    for (const target of site.next) reachable.add(target)
  }
  return reachable
}

function routeLines(run: Journey, reachable: ReadonlySet<Site>) {
  // Draw highlighted paths last at crossings.
  const paths: Record<'missed' | 'future' | 'walked' | 'next', string[]> = {
    missed: [], future: [], walked: [], next: [],
  }
  for (const site of run.sites) {
    const visited = run.path.includes(site)
    for (const target of site.next) {
      const middle = (site.y + target.y) / 2
      const d = `M${site.x} ${site.y} C${site.x} ${middle},${target.x} ${middle},${target.x} ${target.y}`
      let state: keyof typeof paths = reachable.has(site) ? 'future' : 'missed'
      if (visited && run.path.includes(target)) state = 'walked'
      if (visited && run.available.includes(target)) state = 'next'
      paths[state].push(`<path d="${d}" data-from="${site.id}"/>`)
    }
  }
  const strokes = Object.entries(paths).map(([state, lines]) =>
    `<g class="${state}">${lines.join('')}</g>`
  )
  return `<svg class="roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <g>${strokes.join('')}</g>
  </svg>`
}

function roomButton(run: Journey, site: Site, reachable: ReadonlySet<Site>, visit: Visit) {
  const { id, kind, place, x, y } = site
  const type = roomTypes[kind]
  const current = run.path.at(-1) === site
  const open = run.available.includes(site)
  const visited = run.path.includes(site)
  let state = reachable.has(site) ? 'future' : 'missed'
  if (visited) state = current ? 'current' : 'walked'
  if (open) state = 'open'
  const node = document.createElement('button')
  node.className = `room ${kind} ${state}`
  node.style.setProperty('--x', x + '%')
  node.style.setProperty('--y', y + '%')
  node.disabled = !open
  const caption = current ? 'Вы здесь' : visited ? 'Пройдено' : type.reward
  const enemy = site.kind === 'secret' ? '' : site.name
  node.title = [place, type.label, enemy, caption].filter(Boolean).join(' · ')
  node.setAttribute('aria-label', node.title)
  if (current) node.setAttribute('aria-current', 'step')
  const art = current ? `<img alt="" src="${run.hero.portrait}">` : icon('room-' + kind)
  node.innerHTML = `<span class="marker">${art}</span>
    ${visited ? '<span class="tick">' + icon('check') + '</span>' : ''}
    ${open ? '<span class="roomName">' + place + '</span>' : ''}`
  if (open) {
    const preview = (active: boolean) => {
      for (const path of document.querySelectorAll(`.roads [data-from="${id}"]`)) {
        path.classList.toggle('preview', active)
      }
    }
    node.onmouseenter = node.onfocus = () => preview(true)
    node.onmouseleave = node.onblur = () => preview(false)
    node.onclick = () => visit(site)
  }
  return node
}

export function showMap(run: Journey, visit: Visit) {
  screen('#map')
  const { hero, hp, sites, path } = run
  $('#status').innerHTML = `<img src="${hero.portrait}" alt="">
    <div><strong>${hero.name}</strong>
      <span class="mapHealth" style="--hp:${100 * hp / hero.maxHp}%">
        ${icon('heart')} ${hp} / ${hero.maxHp}
      </span>
    </div>`
  showArtifacts('#mapArtifacts', run.artifacts)
  $('#collection').innerHTML = `${icon('pile')}<span>Колода</span><b>${run.deck.length}</b>`
  $('#collection').setAttribute('aria-label', 'Колода · ' + run.deck.length)
  $('#collection').onclick = () => showDeck('Ваша колода', run.deck, run.artifacts)
  $('#guide').onclick = showGuide
  const stage = path.length + 1
  const prompt = stage === STAGES ? 'Финальный бой' : 'Выберите путь'
  $('#step').textContent = `Этап ${stage} из ${STAGES} · ${prompt}`
  const paths = $('#paths')
  const reachable = reachableRooms(run)
  paths.innerHTML = routeLines(run, reachable)
  for (const site of sites) paths.append(roomButton(run, site, reachable, visit))
  centerRoute()
  $('#legend').innerHTML = Object.entries(roomTypes)
    .map(([kind, type]) => {
      const label = kind === 'secret' ? 'Тайник' : type.label
      return `<span title="${type.label} · ${type.reward}">${icon('room-' + kind)} ${label}</span>`
    })
    .join('')
}

function showGuide() {
  const entries = Object.entries(roomTypes).map(([kind, type]) =>
    `<div>${icon('room-' + kind)}<div><b>${type.label}</b><br>${type.reward}</div></div>`
  )
  show(
    'Карта похода',
    `Пройдите ${ROOMS_BEFORE_BOSS} комнат до боя с Алым зевом. Золотая тропа ведёт к доступным локациям.
     Прокрутите карту, чтобы увидеть путь. Нажмите на номер этапа, чтобы вернуться к развилке.
     <div class="guideList">${entries.join('')}</div>
     От карты можно отказаться, артефакт останется у вас. Здоровье между боями не восстанавливается.
     Нажмите на артефакт, чтобы узнать его бонус. В бою нажмите на намерение врага, чтобы узнать его тактику.`
  )
}
