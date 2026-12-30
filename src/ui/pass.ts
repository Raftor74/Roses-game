import { $ } from './dom.ts'

// Quarterback motion in the source illustration's 682.667-unit coordinate system.
// Time, elbow x/y, forearm direction, wrist rotation, torso lean, lead arm.
const passKeys = [
  [0, 217, 287, 66, 0, 0, 0],
  [110, 211, 281, 11, -25, -2, -15],
  [205, 182, 232, -61, -77, -4, -26],
  [295, 182, 180, -99, -103, -5, -12],
  [350, 235, 137, -122, -114, -1, -8],
  [395, 298, 135, -88, -81, 4, -12],
  [445, 332, 134, -38, -55, 7, -25],
  [505, 341, 209, 11, 14, 7, -43],
  [590, 316, 258, 49, 46, 6, -55],
  [720, 245, 285, 51, 16, 2, -20],
  [840, 217, 287, 66, 0, 0, 0],
] as const
const releaseMs = 445
const contactMs = 795
const passDuration = 915
const rad = Math.PI / 180

function passPose(time: number) {
  const end = passKeys.findIndex((key) => key[0] >= time)
  const b = passKeys[end] ?? passKeys.at(-1)!
  const a = passKeys[end - 1] ?? b
  const t = end > 0 ? (time - a[0]) / (b[0] - a[0]) : 1
  const between = (i: 1 | 2 | 3 | 4 | 5 | 6) => a[i] + (b[i] - a[i]) * t
  const x = between(1)
  const y = between(2)
  const angle = between(3)
  const wrist = between(4)
  const lean = between(5)
  const lead = between(6)
  const wx = x + 57 * Math.cos(angle * rad)
  const wy = y + 57 * Math.sin(angle * rad)
  // The sleeve and the upper arm share a shoulder socket and elbow direction.
  // Keep the padded jersey rigid. Only the exposed arm changes projected length.
  const lift = Math.min(1, Math.max(0, (285 - y) / 140))
  const sx = 249 + lift * (x - 217) * 0.19
  const sy = 196 - 16 * lift
  const dx = x - sx
  const dy = y - sy
  const direction = Math.atan2(dy, dx) / rad
  const rest = Math.atan2(91, -32) / rad
  const stretch = Math.hypot(dx, dy) / Math.hypot(32, 91)
  const shoulder = `translate(${sx} ${sy}) rotate(${direction - rest}) translate(-249 -196)`
  const upper = `translate(${sx} ${sy}) rotate(${direction}) scale(${stretch} 1) rotate(${-rest}) translate(-249 -196)`
  const forearm = `translate(${x} ${y}) rotate(${angle - 66}) translate(-217 -287)`
  const glove = `translate(${wx} ${wy}) rotate(${wrist}) translate(-240 -339)`
  return {
    shoulder,
    upper,
    forearm,
    glove,
    elbow: `translate(${x} ${y})`,
    torso: `rotate(${lean} 322 359)`,
    lead: `rotate(${lead} 435 288)`,
    ball: time < releaseMs ? 1 : Math.max(0, (time - 840) / (passDuration - 840)),
  }
}

function passFlight(t: number, targetX: number, targetY: number) {
  // The hand opens above the shoulder. The ball follows a parabola, nose along the tangent.
  const dx = targetX - 416
  const dy = targetY - 66
  const rise = 55
  const angle = Math.atan2(dy - 4 * rise * (1 - 2 * t), dx) / rad
  return {
    x: 416 + dx * t,
    y: 66 + dy * t - 4 * rise * t * (1 - t),
    angle,
    spin: 2 * Math.PI * 4.5 * t,
  }
}

const joints = ['shoulder', 'upper', 'elbow', 'forearm', 'glove', 'torso', 'lead'] as const

export function quarterbackPass(fighter: HTMLElement, enemy: HTMLElement, onHit: () => void) {
  const svg = $<SVGSVGElement>('svg', fighter)
  const fieldBox = svg.getBoundingClientRect()
  const plant = enemy.getBoundingClientRect()
  const scale = 682.667 / fieldBox.width
  const targetX = (plant.left + plant.width * 0.37 - fieldBox.left) * scale
  const targetY = (plant.top + plant.height * 0.4 - fieldBox.top) * scale
  const part = (name: string) => $<SVGElement>('.qb-' + name, svg)
  const nodes = joints.map((name) => ({ name, element: part(name) }))
  const ball = part('ball')
  const flight = part('flight')
  const laces = part('laces')
  const seam = part('seam')
  const start = performance.now()
  let frameId = 0
  let pending = true

  // A new card can interrupt the animation. Resolve its pending hit exactly once.
  function hit() {
    if (!pending) return
    pending = false
    onHit()
  }

  function stop() {
    cancelAnimationFrame(frameId)
    fighter.classList.remove('passing')
    if (svg.isConnected) hit()
  }

  function frame(now: number) {
    const time = Math.max(0, now - start)
    if (time >= passDuration || !svg.isConnected) return stop()
    const pose = passPose(time)
    for (const { name, element } of nodes) element.setAttribute('transform', pose[name])
    ball.setAttribute('opacity', String(pose.ball))
    if (time >= contactMs) hit()
    const flying = time >= releaseMs && time < contactMs
    flight.setAttribute('opacity', flying ? '1' : '0')
    if (flying) {
      const p = passFlight((time - releaseMs) / (contactMs - releaseMs), targetX, targetY)
      flight.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.angle}) translate(-50 -32)`)
      laces.setAttribute('transform', `translate(0 ${24 * Math.sin(p.spin)})`)
      laces.setAttribute('opacity', String(Math.max(0, Math.cos(p.spin))))
      seam.setAttribute('d', `M5 32 Q50 ${32 + 49 * Math.sin(p.spin)} 95 32`)
    }
    frameId = requestAnimationFrame(frame)
  }

  fighter.classList.add('passing')
  frame(start)
  return stop
}
