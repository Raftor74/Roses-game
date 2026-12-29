function reachableRooms() {
  const reachable = new Set(run.available)
  // Rooms are stored in stage order.
  for (const site of run.sites) {
    if (!reachable.has(site.id)) continue
    for (const id of site.next) reachable.add(id)
  }
  return reachable
}

function routeLines(reachable) {
  const lines = []
  for (const site of run.sites) {
    const visited = run.path.includes(site.id)
    for (const id of site.next) {
      const target = run.sites[id]
      const middle = (site.y + target.y) / 2
      const d = `M${site.x} ${site.y} C${site.x} ${middle},${target.x} ${middle},${target.x} ${target.y}`
      let state = reachable.has(site.id) ? 'future' : 'missed'
      if (visited && run.path.includes(id)) state = 'walked'
      if (visited && run.available.includes(id)) state = 'next'
      lines.push({ state, from: site.id, d })
    }
  }
  // Draw highlighted paths last at crossings.
  const strokes = ['missed', 'future', 'walked', 'next'].map((state) => {
    const paths = lines
      .filter((line) => line.state === state)
      .map(({ d, from }) => `<path d="${d}" data-from="${from}"/>`)
    return `<g class="${state}">${paths.join('')}</g>`
  })
  return `<svg class="roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <g>${strokes.join('')}</g>
  </svg>`
}

function roomButton(site, reachable) {
  const { id, kind, place, x, y } = site
  const type = roomTypes[kind]
  const current = run.path.at(-1) === id
  const open = run.available.includes(id)
  const visited = run.path.includes(id)
  let state = reachable.has(id) ? 'future' : 'missed'
  if (visited) state = current ? 'current' : 'walked'
  if (open) state = 'open'
  const node = document.createElement('button')
  node.className = `room ${kind} ${state}`
  node.style.setProperty('--x', x + '%')
  node.style.setProperty('--y', y + '%')
  node.disabled = !open
  const caption = current ? 'Вы здесь' : visited ? 'Пройдено' : type.reward
  node.title = [place, type.label, site.name, caption].filter(Boolean).join(' · ')
  node.setAttribute('aria-label', node.title)
  if (current) node.setAttribute('aria-current', 'step')
  const art = current ? `<img alt="" src="${run.hero.portrait}">` : icon('room-' + kind)
  node.innerHTML = `<span class="marker">${art}</span>
    ${visited ? '<span class="tick">' + icon('check') + '</span>' : ''}
    ${open ? '<span class="roomName">' + place + '</span>' : ''}`
  if (open) {
    const preview = (active) => {
      for (const path of document.querySelectorAll(`.roads [data-from="${id}"]`)) {
        path.classList.toggle('preview', active)
      }
    }
    node.onmouseenter = node.onfocus = () => preview(true)
    node.onmouseleave = node.onblur = () => preview(false)
    node.onclick = () => begin(id)
  }
  return node
}

function map() {
  game = null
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
  const stage = path.length + 1
  const prompt = stage === STAGES ? 'Финальный бой' : 'Выберите путь'
  $('#step').textContent = `Этап ${stage} из ${STAGES} · ${prompt}`
  const paths = $('#paths')
  const reachable = reachableRooms()
  paths.innerHTML = routeLines(reachable)
  for (const site of sites) paths.append(roomButton(site, reachable))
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
    `Выберите светящийся значок. Золотая тропа ведёт к доступным локациям.
     <div class="guideList">${entries.join('')}</div>
     Здоровье между боями не восстанавливается. Лечитесь с помощью карт.
     Нажмите на артефакт, чтобы увидеть его бонус. В бестиарии можно изучить тактику врагов.`
  )
}
