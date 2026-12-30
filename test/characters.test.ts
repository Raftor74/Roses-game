import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { createCharacter, loadHeroes } from '../tools/characters.ts'

function catalog(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), 'antas-heroes-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  return directory
}

test('creating a hero copies the template and refuses invalid or existing folders', (t) => {
  const directory = catalog(t)
  assert.throws(() => loadHeroes(directory), /нет героев/)
  assert.throws(() => createCharacter('../mira', directory), /идентификатор/)
  const folder = createCharacter('mira', directory)
  assert.equal(readFileSync(join(folder, 'hero.json'), 'utf8'), readFileSync('docs/hero.example.json', 'utf8'))
  assert.throws(() => createCharacter('mira', directory), /уже существует/)
  assert.throws(() => loadHeroes(directory), /portrait/)
  for (const file of ['portrait.jpg', 'battle.png', 'artifact.png']) {
    writeFileSync(join(folder, file), 'image')
  }
  const [hero] = loadHeroes(directory)
  assert.equal(hero?.key, 'mira')
  assert.equal(hero?.startingArtifact.type, 'heal')
  assert.equal(hero?.startingArtifact.bonus, 2)
})

test('the catalog validates untrusted JSON fields and encodes image paths', (t) => {
  const directory = catalog(t)
  const folder = createCharacter('mira', directory)
  const file = 'Мира 1.webp'
  const source = join(folder, file)
  const save = (config: unknown) => writeFileSync(join(folder, 'hero.json'), JSON.stringify(config))
  writeFileSync(join(folder, 'hero.json'), '{')
  assert.throws(() => loadHeroes(directory), /mira\/hero\.json — некорректный JSON/)
  save(null)
  assert.throws(() => loadHeroes(directory), /ожидается объект/)
  const config = {
    name: ' Мира ', portrait: file, sprite: file,
    artifact: { name: 'Роса', icon: file, type: 'heal', bonus: 2 },
  }
  save(config)
  writeFileSync(source, '')
  assert.throws(() => loadHeroes(directory), /portrait/)
  writeFileSync(source, 'image')
  const [hero] = loadHeroes(directory)
  assert(hero)
  assert.equal(hero.name, 'Мира')
  assert.equal(hero.maxHp, 32)
  assert.equal(hero.animation, 'basic')
  assert.equal(hero.portrait, 'assets/characters/mira/' + encodeURIComponent(file))
  for (const [field, value] of Object.entries({
    name: '<img>', order: 0.1, maxHp: 0, color: 'red', portraitOffset: 101,
    animation: 'unknown', portrait: '../portrait.png', sprite: 'bad.svg',
    artifact: { ...config.artifact, type: 'other' },
  })) {
    save({ ...config, [field]: value })
    assert.throws(() => loadHeroes(directory), new RegExp(field))
  }
  save({ ...config, artifact: { ...config.artifact, bonus: 0 } })
  assert.throws(() => loadHeroes(directory), /artifact.bonus/)
})
