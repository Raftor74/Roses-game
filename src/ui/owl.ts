import { $ } from './dom.ts'
import type { Flight } from './effects.ts'

// The original sprite shows the owl with folded wings. Both open wings share
// these feathers, with independent projections at the shoulder and wrist.
export const owlWings = `
  <linearGradient id="plumage" x2=".2" y2="1">
    <stop stop-color="#fffdf3"/><stop offset=".54" stop-color="#eed9bd"/>
    <stop offset="1" stop-color="#a88a70"/>
  </linearGradient>
  <linearGradient id="coverts" x2=".8" y2=".6">
    <stop stop-color="#92776a"/><stop offset=".4" stop-color="#e4bc88"/>
    <stop offset=".84" stop-color="#fff8e4"/><stop offset="1" stop-color="#ead3b2"/>
  </linearGradient>
  <g id="owlPrimaries" fill="url(#plumage)" stroke="#594037" stroke-linejoin="round" stroke-width="2.6">
    <path d="M22 14Q23-79-27-134Q-36-137-26-92Q-50-136-59-132Q-64-125-49-91
      Q-85-135-88-118Q-89-110-70-81Q-112-115-112-97L-90-65Q-137-96-128-74
      L-104-46Q-150-70-140-51L-110-21Q-156-41-143-21Q-118 6-84 23L-62 36Z"/>
    <path d="M-26-92Q-5-48-6-21M-49-91Q-25-49-21-19M-70-81L-38-16M-90-65L-52-13
      M-104-46L-65-5M-110-21L-78 3" fill="none" stroke="#997e69" stroke-width="2"/>
    <path d="M-15-76L6-65-12-60M-39-69L-17-55-33-57M-64-63L-40-48-54-49M-80-48L-57-37-70-36
      M-98-33L-74-26-87-23M-104-12L-85-12-92-7" fill="#806e69" stroke="none"/>
  </g>
  <g id="owlWing" fill="url(#coverts)" stroke="#604639" stroke-width="2.5" stroke-linejoin="round">
    <path d="M-10 15C-48 12-84-15-105-48Q-107-55-86-52Q-119-85-87-74
      Q-104-104-70-92Q-83-124-48-103Q-64-139-22-112Q-28-140 6-104L21-82Q42-27 10 5Z"/>
    <path d="M7 6Q-30 6-54-18L-35-16Q-85-48-48-41Q-85-73-41-60
      Q-66-93-28-76Q-35-105-7-84Q12-71 21-45" stroke="#a8805d" stroke-width="2"/>
    <path d="M-79-82l16 6-4-10M-59-97l15 7-6-12M-89-63l17 4-6-9M-34-57l13 8-4-10M-41-36l18 5-7-9"
      fill="#77645b" stroke="none"/>
    <path d="M3-88Q24-55 16-30M-31-68L-13-52M-60-29L-47-21" fill="none" stroke="#fff9dc" stroke-width="4"/>
  </g>
  <g id="owlFoot" stroke="#382622" stroke-width="3" stroke-linecap="round">
    <path d="M-20 8Q-21 56 34 61L43 44 14 29 10 6" fill="#f3debf"/>
    <path d="M31 46L60 42Q81 39 77 57Q71 46 58 52L46 58Q78 55 70 76Q68 65 54 68L29 61" fill="#d0a076"/>
  </g>`

export const owlStrike: Flight = {
  size: 1024,
  contact: 590,
  duration: 1220,
  prepare: prepareOwl,
}

function prepareOwl(svg: SVGSVGElement, targetX: number, targetY: number) {
  const part = (name: string) => $<SVGElement>('.owl-' + name, svg)
  const bird = part('flight')
  const body = part('body')
  const head = part('head')
  const claws = part('talons')
  const near = part('near')
  const nearTip = part('near-tip')
  const far = part('far')
  const farTip = part('far-tip')
  const { contact, duration } = owlStrike

  return (time: number) => {
    // Two arcs share their endpoints, the return path passes below the dive.
    const turn = contact + 55
    const back = time > turn
    const t = back ? (duration - time) / (duration - turn) : Math.min(time / contact, 1)
    const u = 1 - t
    const x = 444 + (targetX - 68 - 444) * t * t * (3 - 2 * t)
    const y = 175 * u ** 3 - 860 * t * u * u + (back ? 690 : 360) * t * t * u + (targetY - 55) * t ** 3
    const lift = Math.min(1, t * 5)
    const strike = Math.max(0, 1 - Math.max(contact - time, time - turn, 0) / 115)
    const direction = back && t > 0.1 ? -1 : 1
    const pitch = lift * ((back ? 47 : 54 + 20 * t) * (1 - strike) + 10 * strike)
    const size = 1 + 0.23 * lift
    bird.setAttribute('transform', `translate(${x} ${y}) scale(${direction * size} ${size})`)
    body.setAttribute('transform', `rotate(${pitch})`)
    head.setAttribute('transform', `rotate(${-pitch * 0.85} 461 132)`)
    claws.setAttribute('transform', `scale(${Math.max(strike, 1 - lift)})`)

    // The tips trail each downstroke. Project the two spans in opposite
    // directions and keep the primaries attached to the wrist at every angle.
    const phase = (time - 52) * 2 * Math.PI / 365
    const flap = (0.18 + 0.82 * Math.cos(phase)) * (1 - strike) + strike
    const tip = (0.12 + 0.88 * Math.cos(phase - 0.58)) * (1 - strike) + strike
    const spread = Math.min(1, t * 11)
    function wing(arm: SVGElement, feathers: SVGElement, side: number) {
      const pivot = -14 * side
      const sweep = 0.08 + side * (0.46 - 0.19 * flap ** 2)
      const root = `translate(${pivot} -8) scale(${spread})`
      arm.setAttribute('transform', `${root} matrix(1 0 ${sweep} ${flap} 0 0)`)
      feathers.setAttribute('transform', `${root} matrix(1 0 ${sweep} ${tip} ${-82 * sweep} ${-82 * flap})`)
    }
    wing(near, nearTip, 1)
    wing(far, farTip, -1)
  }
}
