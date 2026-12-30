import type { Card, Hero } from '../game/content.ts'
import { owlWings } from './owl.ts'

export function cardMotion(hero: Hero['animation'], card: Card) {
  if (hero === 'anyuta' && (card.type === 'attack' || card.extra?.type === 'attack')) return 'whip'
  if (card.type === 'defense') return 'guard'
  if (card.type === 'heal') return 'restore'
  if (hero === 'igor') return card.cost === 2 ? 'rush' : 'pass'
  if (hero === 'polina') return 'swoop'
  return 'slash'
}

// Build the SVG clips once per fighter and reuse the same source image for each limb.
function spriteLayers<T extends string>(prefix: string, paths: Record<T, string>) {
  const clips = Object.entries(paths)
    .map(([id, path]) => `<clipPath id="${prefix}-${id}"><path d="${path}"/></clipPath>`)
    .join('')
  const layer = (id: T) => `<use href="#${prefix}Art" clip-path="url(#${prefix}-${id})"/>`
  return { clips, layer }
}

function footballPlayer(sprite: string) {
  // Distances are in one-third pixels of the 2048px source.
  const parts = {
    shoulder: 'M215 205Q221 169 239 164Q269 171 271 209L266 228Q245 212 223 211Z',
    chest: 'M249 156L265 128H275V20H442V237L461 283 426 307 394 272 382 360 315 370 258 363 261 253 271 230Q278 176 249 156Z',
    upper: 'M196 214L223 207Q254 210 270 232L246 273 231 297 192 290Z',
    sleeve: 'M192 272Q210 253 236 276L241 310 252 327 228 345 193 301Z',
    palm: 'M227 339L243 324 251 329 286 320C295 320 290 329 276 333Q269 339 288 347L308 345Q315 349 296 363L283 367H264L230 353Z',
    legs: 'M254 362L303 360 387 351 401 353L503 679H156L191 450Z',
    shirt:
      'M200 141H269V28H440V229L428 241 443 268 455 280 444 302 421 306 394 272 388 302 383 358 312 370 258 361 255 252 239 279 230 292 211 303 190 288Z',
    block: 'M440 271Q423 273 417 300L426 331H573V244H460Z',
    hand: 'M193 279Q218 259 235 276L240 308Q242 321 251 329L286 320C295 320 290 329 276 333Q269 339 288 347L308 345Q315 349 296 363L283 367H264L230 353 193 301Z',
    ball: 'M239 281Q263 273 289 291Q313 310 310 347L251 350 240 312Z',
  }
  const { clips, layer } = spriteLayers('igor', parts)
  const jersey = `
      <path d="M259 278Q295 280 309 317L314 362 257 361Z" fill="#133b80"/>
      <path d="M258 347Q290 358 315 355L315 363 257 361Z" fill="#11234b"/>
      <path d="M259 290q20 13 34 15l-18-9m-17 32q26 16 48 15l-32-11" fill="#0c2450"/>
      <path d="M261 307l28 12-15 1 32 15" fill="#285398"/>`
  return `<svg viewBox="0 0 682.667 682.667" aria-hidden="true">
    <defs>
      <radialGradient id="pad" cx=".35" cy=".2" r=".8">
        <stop stop-color="#527cc2"/><stop offset=".55" stop-color="#244e98"/><stop offset="1" stop-color="#102246"/>
      </radialGradient>
      <image id="igorArt" width="682.667" height="682.667" href="${sprite}"/>
      ${clips}
    </defs>
    <path d="M259 353L377 347 377 367 257 369Z" fill="#121e36"/>
    ${layer('legs')}
    <g class="i-body">
      ${layer('shirt')}
      ${jersey}
      <g class="i-block">${layer('block')}</g>
      <g class="i-salute"><g class="i-throw">
        <g class="i-ball">${layer('ball')}</g>
        ${layer('hand')}
      </g></g>
    </g>
    <path class="i-wall" fill="#b9eaff" d="M537 143Q711 303 539 478Q638 300 537 143Z"/>
    <g class="qb-pose">
      <g class="qb-torso">
        <path d="M253 156Q271 152 300 179L288 261 261 269Q260 228 237 206Q217 170 253 156Z" fill="url(#pad)" stroke="#101c33" stroke-width="2"/>
        ${layer('chest')}
        ${jersey}
        <g class="qb-lead">${layer('block')}</g>

        <g class="qb-upper">${layer('upper')}</g>
        <g class="qb-shoulder">
          <path d="M222 212C211 181 234 154 257 170Q278 186 267 231Q249 215 222 212Z" fill="url(#pad)" stroke="#101c33" stroke-width="2"/>
          ${layer('shoulder')}
        </g>
        <g class="qb-elbow"><circle r="19" fill="#27242a"/></g>
        <g class="qb-forearm">${layer('sleeve')}</g>
        <g class="qb-glove">
          <circle cx="240" cy="339" r="12" fill="#292527"/>
          <g class="qb-ball">${layer('ball')}</g>
          ${layer('palm')}
        </g>
      </g>
      <g class="qb-flight" opacity="0">
      <defs><radialGradient id="ballLeather" cx=".35" cy=".2" r=".8">
        <stop stop-color="#f8b081"/><stop offset=".62" stop-color="#a04829"/><stop offset="1" stop-color="#632313"/>
      </radialGradient></defs>
      <path d="M2 32Q50-27 98 32Q50 91 2 32Z" fill="url(#ballLeather)" stroke="#341818" stroke-width="4"/>
      <path class="qb-seam" fill="none" d="M6 32Q50 9 94 32" stroke="#542018" stroke-width="2"/>
      <path class="qb-laces" fill="none" d="M34 32H66M38 27v10m8-10v10m8-10v10m8-10v10" stroke="#fff4cc" stroke-width="3"/>
      </g>
    </g>
  </svg>`
}

export function heroArt({ animation, sprite }: Hero) {
  if (animation === 'igor') return footballPlayer(sprite)
  if (animation === 'polina') return owlKeeper(sprite)
  if (animation === 'anyuta') return whipBearer(sprite)
  if (animation === 'basic') return `<img src="${sprite}" class="basicSprite" alt="">`
  return gardener(sprite)
}

// The drawn coils stay in the idle pose. During a strike the handle moves
// with the wrist and the free end of the whip travels in field coordinates.
function whipBearer(sprite: string) {
  const pieces = {
    ready: 'M116 55H887V708H739V1000H116Z',
    skirt: 'M260 732L364 636 399 545 444 450 533 463 579 446 611 511 740 828V1000H260Z',
    torso: 'M115 57H650V375L630 375Q614 353 595 344Q590 390 578 426L597 454 629 478 614 538 579 466 529 486 444 466 396 574 369 642 302 708 234 743H115Z',
    upper: 'M586 325L639 357 663 413 625 469 595 463 573 424Z',
    sleeve: 'M589 440Q599 408 629 399H700L710 433Q691 442 703 472L666 502 617 472Z',
    grip: 'M694 433L735 413 754 410 765 421 755 439 773 433 778 455 750 484 738 484 726 474 708 508 706 591H665V491L694 465Q688 450 694 433Z',
  }
  const { clips, layer } = spriteLayers('anyuta', pieces)
  return `<svg viewBox="0 0 1024 1024" aria-hidden="true">
    <defs>
      <image id="anyutaArt" width="1024" height="1024" href="${sprite}"/>
      ${clips}
      <path id="lash" class="whip-line"/>
    </defs>
    <g class="whip-ready">${layer('ready')}</g>
    <g class="whip-action">
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path class="whip-thorns" fill="#815444" stroke="#351f18" stroke-width="2.5"/>
        <use href="#lash" stroke="#311b16" stroke-width="14"/>
        <use href="#lash" stroke="#84503d" stroke-width="9"/>
        <use href="#lash" stroke="#da9e78" stroke-width="3" stroke-dasharray="6 12"/>
        <g class="whip-tip" stroke="#472219" stroke-width="5">
          <path d="M-5 0Q20-17 43-10M-5 0Q21 0 36 14"/>
          <circle r="8" fill="#ab7452"/>
        </g>
      </g>
      <path d="M288 685L408 478 567 442 602 525 414 644Z" fill="#6e6c46"/>
      ${layer('skirt')}
      <g class="whip-torso">
        <path d="M559 326Q654 346 606 520L558 477Z" fill="#5a5b38"/>
        <g class="whip-upper">
          <circle cx="595" cy="359" r="28" fill="#e1c7a6"/>
          ${layer('upper')}
          <g class="whip-sleeve">
            <circle cx="620" cy="433" r="26" fill="#ddc3a5"/>
            ${layer('sleeve')}
            <g class="whip-grip">
              <circle cx="697" cy="450" r="13" fill="#c88766"/>
              ${layer('grip')}
            </g>
          </g>
        </g>
        ${layer('torso')}
      </g>
      <g class="whip-heart" opacity="0">
        <circle r="46" fill="#ffb745" opacity=".27"/>
        <use href="#heart" x="-35" y="-35" width="70" height="70" color="#ff4949" stroke="#fff9cd" stroke-width="1"/>
      </g>
    </g>
  </svg>`
}

// Only the area under the owl's feet needs filling when it takes off.
// Polina, the perched owl and the bird in flight share the same 1024-unit drawing.
function owlKeeper(sprite: string) {
  const pieces = {
    figure: 'M75 282H408L423 266 450 271 464 254 478 254 478 236 460 231 486 211 503 202 505 50H697V388L669 391Q646 409 616 405L621 466 646 506 638 546 813 790V1000H75Z',
    arm: 'M615 404Q646 408 669 390L679 402 699 405 820 505V599H724L645 505 620 466Z',
    perch: 'M349 75H502V201L486 213 462 231 480 235V258L465 256 452 273 423 268 407 283H349Z',
    breast: 'M369 281V156L419 125Q454 154 495 132L502 191 462 227 440 238 425 241 408 279Z',
    head: 'M416 134L423 89 467 85 505 95V143Q485 164 464 155Q434 151 428 135Z',
  }
  const { clips, layer } = spriteLayers('polina', pieces)
  return `<svg viewBox="0 0 1024 1024" aria-hidden="true">
    <defs>
      <image id="polinaArt" width="1024" height="1024" href="${sprite}"/>
      ${clips}
      ${owlWings}
    </defs>
    <g class="p-figure">
      <path d="M412 279Q430 248 466 230L495 265 460 293Z" fill="#424337" stroke="#18181c" stroke-width="4"/>
      <path d="M584 383L646 390 643 476 634 545 584 500Z" fill="#1e2827"/>
      <path d="M613 392Q648 370 667 397L641 432 615 421Z" fill="#272638"/>
      ${layer('figure')}
      <g class="p-arm">${layer('arm')}</g>
      <g class="p-perch">${layer('perch')}</g>
    </g>
    <g class="owl-flight">
      <g opacity=".92">
        <use class="owl-far-tip" href="#owlPrimaries"/>
        <use class="owl-far" href="#owlWing"/>
      </g>
      <g class="owl-talons">
        <use href="#owlFoot" transform="translate(-12 3) scale(.8)"/>
        <use href="#owlFoot"/>
      </g>
      <g class="owl-body">
        <g transform="translate(-444 -175)">
          ${layer('breast')}
          <ellipse cx="460" cy="145" rx="33" ry="22" fill="#efddc4"/>
          <g class="owl-head">${layer('head')}</g>
        </g>
      </g>
      <use class="owl-near-tip" href="#owlPrimaries"/>
      <use class="owl-near" href="#owlWing"/>
    </g>
  </svg>`
}

function gardener(sprite: string) {
  const pieces = {
    cape: 'M56 505V182H251L205 337 192 423 176 482Z',
    legs: 'M165 337H201V427H249V345H432V542L518 675H104L143 500 168 467 172 421Z',
    body: 'M186 425L190 329 220 189 257 160V28H440V273Q414 274 414 305L420 321 427 378 357 367 275 368 249 365 249 425Z',
    forearm:
      'M414 279Q425 272 439 275L451 253 483 240 500 183H555L546 238 537 251 541 264 545 267 554 359H428L419 308Q408 302 414 279Z',
    jaw: 'M531 258L546 238 555 182H597V265L546 269Z',
  }
  const { clips, layer } = spriteLayers('tanya', pieces)
  return `<svg class="tanya" viewBox="0 0 682.667 682.667" aria-hidden="true">
    <defs>
      <image id="tanyaArt" width="682.667" height="682.667" href="${sprite}"/>
      ${clips}
    </defs>
    <path d="M176 338H271L254 435Q212 437 177 432Z" fill="#344634"/>
    <g class="t-cape">${layer('cape')}</g>
    ${layer('legs')}
    <g class="t-body">
      ${layer('body')}
      <g class="t-salute"><g class="t-arm">
        <g class="t-jaw">${layer('jaw')}</g>
        ${layer('forearm')}
      </g></g>
    </g>
    <path class="t-guard" d="M470 131Q654 303 503 515Q594 328 470 131Z" fill="#abf7ff" stroke="#fafff4" stroke-width="5"/>
  </svg>`
}
