import type { Card, Hero } from '../game/content.ts'

export function cardMotion(hero: Hero['animation'], card: Card) {
  if (card.type === 'defense') return 'guard'
  if (card.type === 'heal') return 'restore'
  if (hero === 'igor') return card.cost === 2 ? 'rush' : 'pass'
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

// The original 2048px drawing is shared by all joints. Coordinates are at 1:3 scale.
export function heroArt({ animation, sprite }: Hero) {
  if (animation === 'igor') return footballPlayer(sprite)
  if (animation === 'basic') return `<img src="${sprite}" class="basicSprite" alt="">`
  return gardener(sprite)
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
