import { $ } from './dom.ts'
import type { Flight } from './effects.ts'

export const whipStrike: Flight = {
  size: 1024,
  contact: 430,
  duration: 920,
  prepare: prepareWhip,
}

function ease(time: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// Resting offsets from the handle. The last fifth hangs loose below the coils.
const segments = 72
const braid = Array.from({ length: segments }, (_, index) => {
  const s = (index + 1) / segments
  const coil = Math.min(1, s / 0.8)
  const tail = Math.max(0, (s - 0.8) / 0.2)
  const phase = -2.08 + coil * (4 * Math.PI + 2.08)
  const side = index % 2 ? 1 : -1
  return {
    s,
    coilX: 31 + (63 - 15 * coil) * Math.cos(phase) - 25 * ease(tail, 0, 0.8) + 5 * tail,
    coilY: 66 + (76 - 16 * coil) * Math.sin(phase) + 145 * tail,
    bend: Math.sin(Math.PI * s * 0.72),
    thorn: (index + 1) % 5 === 0 ? 2.4 * side : 0,
  }
})

function prepareWhip(svg: SVGSVGElement, targetX: number, targetY: number) {
  const part = (name: string) => $<SVGElement>('.whip-' + name, svg)
  const joints = [
    { el: part('torso'), x: 510, y: 460 },
    { el: part('upper'), x: 595, y: 359 },
    { el: part('sleeve'), x: 620, y: 433 },
    { el: part('grip'), x: 697, y: 450 },
  ]
  const lash = part('line')
  const thorns = part('thorns')
  const tip = part('tip')
  const heart = part('heart')
  const { contact, duration } = whipStrike

  return (time: number) => {
    const windup = ease(time, 0, 170)
    const flick = ease(time, 165, 365)
    const follow = ease(time, 385, 565)
    const settle = 1 - ease(time, 565, duration)
    const angles = [
      -4 * windup + 10 * flick - 3 * follow,
      -12 * windup - 36 * flick + 30 * follow,
      -49 * windup + 87 * flick - 18 * follow,
      32 * windup + 19 * flick + 7 * follow,
    ]
    // Apply the same nested joint rotations to the end of the handle.
    let x = 755
    let y = 420
    for (let i = joints.length - 1; i >= 0; i--) {
      const joint = joints[i]!
      const angle = angles[i]! * settle
      joint.el.setAttribute('transform', `rotate(${angle} ${joint.x} ${joint.y})`)
      const rad = angle * Math.PI / 180
      const dx = x - joint.x
      const dy = y - joint.y
      x = joint.x + dx * Math.cos(rad) - dy * Math.sin(rad)
      y = joint.y + dx * Math.sin(rad) + dy * Math.cos(rad)
    }

    // A loop travels down the braid. The tip follows the wrist with a delay,
    // straightens at contact, then drops below the hand on the return stroke.
    let path = `M${x} ${y}`
    let spikes = ''
    let lastX = x
    let lastY = y
    for (const { s, coilX, coilY, bend, thorn } of braid) {
      const cast = ease(time, 115 + s * 130, contact - (1 - s) * 100)
      const retract = ease(time, 550 - s * 55, duration - 25 - s * 40)
      const reach = cast - retract
      const wave = 4 * reach * (1 - reach) * bend
      const px = x + s * reach * (targetX - x) + (1 - reach) * coilX
      const py = y + s * reach * (targetY - y) + (1 - reach) * coilY + (time < contact ? -292 : 182) * wave
      path += `L${px.toFixed(1)} ${py.toFixed(1)}`
      // Short thorns alternate sides and remain perpendicular to the moving braid.
      if (thorn) {
        const angle = Math.atan2(py - lastY, px - lastX)
        const dx = 6 * Math.cos(angle)
        const dy = 6 * Math.sin(angle)
        spikes += `M${px - dx} ${py - dy}L${px - thorn * dy} ${py + thorn * dx}L${px + dx} ${py + dy}Z`
      }
      if (s === 1) {
        const angle = Math.atan2(py - lastY, px - lastX) * 180 / Math.PI
        tip.setAttribute('transform', `translate(${px} ${py}) rotate(${angle})`)
      }
      lastX = px
      lastY = py
    }
    lash.setAttribute('d', path)
    thorns.setAttribute('d', spikes)

    const drain = ease(time, contact, duration - 70)
    const arc = Math.sin(Math.PI * drain)
    const hx = targetX + (530 - targetX) * drain
    const hy = targetY + (360 - targetY) * drain - 120 * arc
    heart.setAttribute('transform', `translate(${hx} ${hy})`)
    heart.setAttribute('opacity', String(Math.min(1, arc * 4)))
  }
}
