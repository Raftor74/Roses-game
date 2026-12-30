import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, posix } from 'node:path'
import { test } from 'node:test'
import { roster } from '../src/game/content.ts'
import { heroArt } from '../src/ui/actors.ts'
import { enemyArt, enemyModels, enemySprite } from '../src/ui/enemies.ts'
import { loadHeroes } from '../tools/characters.ts'

const read = (file: string) => readFileSync(join('dist', file), 'utf8')

test('one stylesheet includes responsive rules, reduced motion and all game animations', () => {
  const links = read('index.html').match(/<link\b[^>]*rel="stylesheet"[^>]*>/g) ?? []
  assert.equal(links.length, 1)
  assert.match(links[0]!, /href="assets\/game\.css"/)

  const css = read('assets/game.css')
  assert.doesNotMatch(css, /@import\b/)
  assert.match(css, /@container\b/)
  assert.match(css, /prefers-reduced-motion:\s*reduce/)

  const animations = (text: string) =>
    new Set([...text.matchAll(/@keyframes\s+([\w-]+)/g)].map((match) => match[1]))
  const source = readdirSync('src/styles')
    .filter((name) => name.endsWith('.css'))
    .map((name) => readFileSync(join('src/styles', name), 'utf8'))
    .join('\n')
  assert.deepEqual(animations(css), animations(source))
})

test('the offline build contains all referenced assets and no source files', () => {
  const resources = new Set<string>()
  function checkResource(url: string, base = 'index.html') {
    const file = posix.join(posix.dirname(base), decodeURIComponent(url))
    assert(file.startsWith('assets/'), 'Resource outside assets: ' + file)
    assert(statSync(join('dist', file)).isFile(), file)
    resources.add(file)
  }
  const page = read('index.html')
  for (const match of page.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    const file = match[1]!
    checkResource(file)
    if (!file.endsWith('.css')) continue
    for (const url of read(file).matchAll(/url\(["']?([^)"']+)["']?\)/g)) checkResource(url[1]!, file)
  }
  assert(resources.has('assets/game.js'))
  for (const hero of loadHeroes()) {
    assert(heroArt(hero).includes(hero.sprite))
    checkResource(hero.portrait)
    checkResource(hero.sprite)
    checkResource(hero.startingArtifact.icon)
  }
  for (const site of roster) checkResource(enemySprite(site))
  for (const file of readdirSync('dist', { recursive: true, encoding: 'utf8' })) {
    if (file === 'index.html' || !statSync(join('dist', file)).isFile()) continue
    assert(resources.has(file.replaceAll('\\', '/')), 'Unexpected file: ' + file)
  }
})

test('each enemy has square transparent artwork, a valid model and complete SVG references', () => {
  assert.equal(new Set(roster.map((site) => site.skin)).size, roster.length)
  for (const site of roster) {
    const source = enemySprite(site)
    const sprite = readFileSync(source)
    assert.equal(sprite.readUInt32BE(16), sprite.readUInt32BE(20))
    assert.equal(sprite[25], 6, 'Expected RGBA enemy art for ' + site.name)
    const model = enemyModels[site.skin]
    if (model.action === 'spit' || site.kind === 'boss') assert(model.mouth)
    const art = enemyArt(site)
    assert(art.includes('href="' + source + '"'))
    assert(art.includes('class="beast-head"'))
    for (const ref of art.matchAll(/(?:href="#|url\(#)([^")]+)/g)) {
      assert(art.includes('id="' + ref[1] + '"'), ref[1])
    }
  }
})
