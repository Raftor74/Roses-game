import type { Enemy } from '../game/content.ts'

type Joint = [x: number, y: number, cut: string, overlap: number | string]
export type Point = [x: number, y: number]

interface EnemyModel {
  action: 'reap' | 'spit' | 'ram' | 'leap' | 'dive'
  color: string
  mouth?: Point
  head: Joint
  jaw?: Joint
  claw?: Joint
  tail?: Joint
  wing?: Joint
  shield?: Joint
  hand?: Joint
  cape?: Joint
}

// Each joint has a pivot (x, y), a cut and an overlap at the socket (radius
// or outline). Coordinates are in the same 500-unit square as the artwork.
export const enemyModels: Record<Enemy['skin'], EnemyModel> = {
  rose: {
    action: 'reap', color: '#ff6850',
    head: [278, 144, 'M66 0H366V143L322 139 301 121 279 134 251 139 266 174 240 175 232 184 224 198 178 199 143 185 131 166H60Z', 35],
    jaw: [184, 127, 'M108 127L142 126 165 118 184 112 192 127 182 144 151 166 109 167Z', 21],
    claw: [179, 266, 'M0 176H137L147 227 144 249 155 258 184 248 194 269 170 294 152 310 117 313 86 305 87 365H0Z', 20],
    tail: [393, 356, 'M366 0H500V413L440 390 381 377 393 353 397 325 398 291 365 233Z', 23],
  },
  dew: {
    action: 'spit', color: '#ff82ae', mouth: [68, 153],
    head: [175, 239, 'M0 0H350V172L341 191V250H213L173 260 155 240 151 223 121 219H0Z', 40],
    jaw: [126, 145, 'M72 161L98 161 120 140 134 137 141 153 126 176 98 206 74 203Z', 11],
    tail: [359, 384, 'M351 58H500V470L437 433 367 410 345 391 350 362 348 330 342 213Z', 26],
  },
  briar: {
    action: 'ram', color: '#ffba5c',
    head: [141, 197, 'M0 95H89L95 136 120 138 163 134 147 153 156 168 144 177 164 199 142 201 138 231 111 269 86 289 63 306 60 327H0Z', 'M81 91H193V294L86 291 116 244 122 182 108 155 82 151Z'],
    jaw: [102, 220, 'M0 196L40 223 73 216 110 190 120 182 122 222 112 248 82 262 45 259 6 242Z', 'M77 193L117 171 130 195 125 241 88 261 60 246Z'],
    claw: [139, 322, 'M0 342L64 324 85 298 109 301 146 313 169 344 126 379 125 429H0Z', 35],
    tail: [412, 223, 'M377 0H500V248L430 246 398 231 388 204 378 156Z', 22],
  },
  trap: {
    action: 'leap', color: '#b5f850',
    head: [230, 113, 'M0 0H254L257 44 244 55 245 91 233 111 218 115 193 141 150 151 121 173H0Z', 43],
    jaw: [197, 92, 'M18 88H136L153 91 179 78 205 78 224 98 213 114 184 135 118 160 42 167Z', 19],
    claw: [187, 196, 'M0 177H161L179 177 204 189 185 209 168 242 146 253 100 281H0Z', 28],
    tail: [375, 260, 'M346 228L370 232 392 203 421 194H474V317H368L357 291 345 265Z', 37],
  },
  moon: {
    action: 'spit', color: '#b39bff', mouth: [58, 240],
    head: [140, 212, 'M0 81H207L189 132 183 167 165 195 172 214 136 235 116 234 95 264 60 290H0Z', 'M80 262L118 223 159 175 184 128 205 142 178 215 150 259 80 275Z'],
    wing: [214, 208, 'M173 0H500V273L415 273 399 262 384 264 376 277 332 278 322 277L314 259 317 282 279 251 248 243 222 258 201 262 197 231 189 197 216 122Z', 'M190 125L217 120 195 199 263 224 307 252 300 267 190 283Z'],
    claw: [129, 321, 'M0 320L103 322 138 303 149 337 141 452H0Z', 21],
    tail: [290, 286, 'M318 283L369 282 386 266 397 266 414 278 500 275V500H219L252 392 247 345 238 307 249 271 276 276 301 287 316 283Z', 47],
  },
  honey: {
    action: 'dive', color: '#ffc34c',
    head: [194, 181, 'M0 0H272L280 135 253 145 258 168 222 176 219 211 205 229 173 253 167 278 141 255 124 285 93 266H0Z', 'M194 124H279L252 232 162 284 127 262 166 221Z'],
    wing: [280, 202, 'M285 0H500V229L322 226 292 219 259 191 284 141Z', 48],
    claw: [236, 300, 'M158 305L212 280 224 274 250 283 253 315 216 344 172 386 163 431 119 422 124 342Z', 33],
  },
  river: {
    action: 'spit', color: '#81eaff', mouth: [46, 155],
    head: [141, 207, 'M0 0H323V183L310 184 306 208 240 209 215 226 183 217 162 226 128 206 103 220 70 232H0Z', 42],
    jaw: [111, 163, 'M8 167L62 159 99 154 126 163 121 184 77 186 45 197 8 200Z', 15],
    tail: [448, 215, 'M328 0H500V246L470 251 441 231 419 212 336 170Z', 29],
  },
  hop: {
    action: 'reap', color: '#d8ff66',
    head: [178, 160, 'M0 0H299V75L243 98 250 125 218 151 204 173 205 199 176 194 134 206 106 198 103 184 93 173 62 173H0Z', 'M120 210L167 171 208 106 237 80 273 87 233 207 196 218Z'],
    jaw: [147, 153, 'M92 166L125 164 147 139 157 136 153 165 136 187 107 193Z', 18],
    claw: [135, 245, 'M0 173L88 173 103 183 118 201 118 219 137 221 166 232 155 268 125 296 98 322H0Z', 38],
    tail: [359, 207, 'M286 211L325 184 357 169 366 185 405 188 428 183 500 188V397H383L345 347 348 283 313 281 300 267 300 230Z', 57],
  },
  willow: {
    action: 'spit', color: '#c6ff8c', mouth: [63, 91],
    head: [139, 138, 'M0 0H354L314 174 265 192 208 195 176 205 153 184 119 177 90 177 62 168 74 118H0Z', 65],
    claw: [111, 278, 'M0 237L49 247 78 266 100 263 117 273 126 287 117 326 93 339 102 364 109 392H0Z', 17],
    tail: [317, 223, 'M292 214L307 147 355 93H500V443H392L385 371 381 296 371 254 342 241 302 237Z', 24],
  },
  poppy: {
    action: 'dive', color: '#ff6432',
    head: [131, 171, 'M0 0H227L220 73 202 86 201 109 216 127 182 151 144 208 111 228 86 222 103 197 90 186 86 173H0Z', 66],
    wing: [186, 205, 'M268 0H500V427L452 364 420 340 402 310 378 295 340 288 313 290 299 302 267 291 201 238 183 207 153 190 190 169 245 154 269 115Z', 'M141 198L254 125 265 145 199 193 244 242 279 291 245 289 153 228Z'],
    claw: [141, 322, 'M30 335L65 288 98 286 126 305 165 324 158 356 103 385 24 372Z', 24],
    tail: [246, 317, 'M219 292L264 293 312 306 355 281 390 315 423 347 449 354 479 398 500 424V500H256L247 390Z', 37],
  },
  fang: {
    action: 'leap', color: '#ffbc4c',
    head: [134, 168, 'M0 0H381L346 138 275 146 225 118 212 119 176 130 153 154 171 178 156 203 116 214 85 228 69 238H0Z', 72],
    jaw: [92, 181, 'M56 185L67 193 75 195 94 167 109 179 82 206 69 224 54 211Z', 10],
    claw: [123, 326, 'M0 286L83 301 103 300 117 313 139 330 138 354 101 376 77 432H0Z', 26],
    tail: [372, 264, 'M324 161L383 75H500V307L411 303 381 279 365 253Z', 28],
  },
  warden: {
    action: 'ram', color: '#6cceff',
    head: [202, 122, 'M81 0H323L302 63 282 73 263 94 247 99 264 114 242 126 222 153 197 168 166 153 133 145 103 134Z', 52],
    claw: [115, 217, 'M0 204L84 215 128 206 138 201 152 243 113 296 113 340 62 385H0Z', 35],
    shield: [322, 190, 'M301 162Q377 147 391 101L426 66 500 135V432H395L348 363 329 310 309 270 295 220 288 209Z', 48],
  },
  prince: {
    action: 'reap', color: '#ec83ba',
    head: [269, 98, 'M190 0H341V91L295 91 286 113 257 104 207 106Z', 19],
    claw: [222, 155, 'M0 175L180 151 192 164 203 147 235 142 246 143 226 172 215 185 190 229 173 280 12 462H0Z', 17],
    hand: [374, 161, 'M361 151L385 119 390 71H460V162L410 167 378 190 356 174Z', 17],
    cape: [369, 258, 'M366 188L388 199 458 162 500 158V435H394L385 379 363 359 345 307 353 278 327 216Z', 71],
  },
  amber: {
    action: 'leap', color: '#ffd057',
    head: [170, 160, 'M0 0H308V225L256 207 228 186 194 198 180 214 155 223 122 236 113 245 81 249 70 274H0Z', 62],
    jaw: [111, 130, 'M64 139L83 127 96 114 110 112 121 130 106 155 89 173 74 157Z', 10],
    claw: [79, 310, 'M0 274L74 278 68 291 90 305 114 325 80 350 62 395H0Z', 24],
    tail: [399, 280, 'M317 0H500V310L408 312 391 300 369 251 320 147Z', 25],
  },
  maw: {
    action: 'ram', color: '#ff672e',
    head: [155, 194, 'M0 0H319L318 145 293 163 257 169 221 181 208 198 182 212 171 237 128 289 60 256 18 265H0Z', 'M37 249L103 237 155 212 222 145 304 155 228 246 135 303 76 285Z'],
    jaw: [160, 197, 'M0 172L52 179 56 194 74 192 123 172 140 146 159 150 178 165 174 214 152 250 129 282 62 249 10 265Z', 34],
    tail: [420, 251, 'M318 0H500V299L425 288 400 267 406 226 400 187 376 136 317 124 318 95Z', 38],
  },
  sovereign: {
    action: 'reap', color: '#ff4921', mouth: [83, 102],
    head: [201, 140, 'M39 0H260L251 51 238 73 252 92 250 137 241 166 225 193 197 184 177 149 108 155 89 139 40 127Z', 52],
    jaw: [119, 108, 'M83 117L110 103 117 96 138 110 110 130 106 147 84 135Z', 16],
    wing: [257, 192, 'M243 79L292 0H500V357L435 344 423 305 390 279 332 288 300 311 292 262 261 238 213 249 208 210 235 174 251 145 253 85Z', 49],
    claw: [94, 255, 'M0 130L81 136 109 173 119 188 85 226 107 241 100 265 85 290 79 302H0Z', 14],
    hand: [186, 308, 'M156 302L183 285 219 288 221 248 264 240 302 277 286 334 228 349 183 325Z', 21],
    tail: [410, 410, 'M287 313L346 297 395 292 420 307 431 340 453 355 500 381V500L389 467 370 427 391 393 282 361Z', 35],
  },
}

declare const ENEMY_FORMAT: 'png' | 'webp'

export function enemySprite(site: Enemy) {
  const format = typeof ENEMY_FORMAT === 'undefined' ? 'png' : ENEMY_FORMAT
  return `assets/enemies/${site.skin}.${format}`
}

export function enemyArt(site: Enemy, id = 'beast') {
  const { action, color, mouth, ...parts } = enemyModels[site.skin]
  const socket = ([x, y, , overlap]: Joint) => typeof overlap === 'number'
    ? `<circle cx="${x}" cy="${y}" r="${overlap}"/>`
    : `<path d="${overlap}"/>`
  const clip = (name: string, path: string) => `<clipPath id="${id}-${name}">
    <path d="${path}" clip-rule="evenodd"/></clipPath>`
  // The jaw rides with the skull. All other joints are relative to the body.
  const pieces = Object.entries<Joint>(parts).filter(([name]) => name !== 'jaw')
  const outside = 'M0 0H500V500H0Z' + pieces.map(([, joint]) => joint[2]).join('')
  // Keep the joint overlaps separate from the even-odd cuts in the base.
  const clips = [
    clip('body', outside),
    `<clipPath id="${id}-sockets">${pieces.map(([, joint]) => socket(joint)).join('')}</clipPath>`,
  ]
  const layer = (name: string) => `<use href="#${id}Art" clip-path="url(#${id}-${name})"/>`
  function limb(name: string, [x, y, path]: Joint): string {
    const jaw = name === 'head' ? parts.jaw : undefined
    clips.push(clip(name, jaw ? path + jaw[2] : path))
    if (jaw) clips.push(`<clipPath id="${id}-hinge">${socket(jaw)}</clipPath>`)
    return `<g class="beast-${name}" style="transform-origin:${x}px ${y}px">
      <g class="idle">${layer(name)}${jaw ? layer('hinge') + limb('jaw', jaw) : ''}</g></g>`
  }
  const moving = pieces.map(([name, joint]) => limb(name, joint)).join('')
  return `<svg viewBox="0 0 500 500" aria-hidden="true">
    <defs>
      <image id="${id}Art" width="500" height="500" href="${enemySprite(site)}"/>
      ${clips.join('')}
      <linearGradient id="${id}Glass"><stop stop-color="#baffff" stop-opacity=".85"/>
        <stop offset=".42" stop-color="#30cdff" stop-opacity=".48"/>
        <stop offset="1" stop-color="#32acff" stop-opacity="0"/></linearGradient>
    </defs>
    <g class="beast"><g class="aura">${layer('body')}${layer('sockets')}${moving}</g></g>
    <g class="ward" fill="url(#${id}Glass)" stroke="#ceffff">
      <path d="M116 47Q-71 241 106 451Q-17 242 116 47Z" stroke-width="4"/>
      <path d="M52 87Q-6 146-14 208M-14 269Q-7 345 40 400" fill="none" stroke-width="3"/>
      <path d="M-21 245 2 212 24 245 1 278Z" fill="#117eca" stroke-width="4"/>
      <path d="M-8 245 2 226 11 245 1 264Z" fill="#b9fdff"/>
    </g>
  </svg>`
}
