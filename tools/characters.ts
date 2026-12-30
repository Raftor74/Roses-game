import { copyFileSync, lstatSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_MAX_HP, heroAnimations, startingArtifactTypes, type Hero } from '../src/game/content.ts'

const root = join(import.meta.dirname, '..')
const characters = join(root, 'assets/characters')
const validKey = /^[a-z][a-z0-9-]*$/

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function loadHero(key: string, folder: string): Hero {
  function fail(field: string): never {
    throw new Error(`${key}/hero.json — проверьте поле ${field}`)
  }

  function title(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value.trim() || /[<>&]/.test(value)) fail(field)
    return value.trim()
  }

  function image(file: unknown, field: string): string {
    if (typeof file !== 'string' || !/^[\p{L}\d _-]+\.(?:png|webp|jpe?g)$/iu.test(file)) fail(field)
    const source = lstatSync(join(folder, file), { throwIfNoEntry: false })
    if (!source?.isFile() || !source.size) fail(field)
    return `assets/characters/${key}/${encodeURIComponent(file)}`
  }

  if (!validKey.test(key)) fail('имя папки')
  const text = readFileSync(join(folder, 'hero.json'), 'utf8')
  let config: unknown
  try {
    config = JSON.parse(text)
  } catch (error) {
    throw new Error(`${key}/hero.json — некорректный JSON`, { cause: error })
  }
  if (!isObject(config)) throw new Error(`${key}/hero.json — ожидается объект`)
  const {
    name,
    order = 100,
    maxHp = DEFAULT_MAX_HP,
    color = '#062324',
    portraitOffset = 12,
    animation: animationName = 'basic',
    artifact,
  } = config
  if (typeof order !== 'number' || !Number.isSafeInteger(order)) fail('order')
  if (typeof maxHp !== 'number' || !Number.isSafeInteger(maxHp) || maxHp < 1) fail('maxHp')
  if (typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color)) fail('color')
  if (
    typeof portraitOffset !== 'number' ||
    !Number.isInteger(portraitOffset) ||
    portraitOffset < 0 ||
    portraitOffset > 100
  ) {
    fail('portraitOffset')
  }
  const animation = heroAnimations.find((name) => name === animationName) ?? fail('animation')
  if (!isObject(artifact)) fail('artifact')
  const { bonus } = artifact
  const type = startingArtifactTypes.find((name) => name === artifact.type) ?? fail('artifact.type')
  if (typeof bonus !== 'number' || !Number.isSafeInteger(bonus) || bonus < 1) fail('artifact.bonus')
  return {
    key,
    order,
    name: title(name, 'name'),
    maxHp,
    color,
    portraitOffset,
    animation,
    portrait: image(config.portrait, 'portrait'),
    sprite: image(config.sprite, 'sprite'),
    startingArtifact: {
      name: title(artifact.name, 'artifact.name'),
      icon: image(artifact.icon, 'artifact.icon'),
      type,
      bonus,
    },
  }
}

export function loadHeroes(directory = characters): Hero[] {
  const ids = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort()
  if (!ids.length) throw new Error('В assets/characters нет героев')
  return ids
    .map((key) => loadHero(key, join(directory, key)))
    .sort((a, b) => a.order - b.order)
}

export function createCharacter(key: string, directory = characters) {
  if (!validKey.test(key)) throw new Error('Укажите идентификатор, например mira')
  const folder = join(directory, key)
  try {
    mkdirSync(folder)
  } catch (error) {
    if (isObject(error) && error.code === 'EEXIST') {
      throw new Error('Папка уже существует: ' + folder, { cause: error })
    }
    throw error
  }
  copyFileSync(join(root, 'docs/hero.example.json'), join(folder, 'hero.json'))
  return folder
}

if (import.meta.main) {
  const [action, key] = process.argv.slice(2)
  if (action === '--new') {
    console.log('Измените hero.json и добавьте три изображения в', createCharacter(key ?? ''))
  } else if (!action || action === '--check') {
    console.log('Герои:', loadHeroes().map((hero) => hero.name).join(', '))
  } else {
    throw new Error('Использование: npm run characters -- [--check | --new mira]')
  }
}
