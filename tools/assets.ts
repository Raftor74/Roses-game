import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

export const imageFormat = process.env.ANTAS_WEBP === '1' ? 'webp' : 'png'

export function imagePath(file: string) {
  return imageFormat === 'webp' ? file.replace(/\.png$/i, '.webp') : file
}

function copyAsset(source: string, target: string) {
  mkdirSync(dirname(target), { recursive: true })
  if (imageFormat === 'webp' && /\.png$/i.test(source)) {
    execFileSync('cwebp', ['-quiet', '-mt', '-q', '92', '-sharp_yuv', source, '-o', target])
  } else {
    copyFileSync(source, target)
  }
}

if (import.meta.main) {
  const root = join(import.meta.dirname, '..')
  const dist = join(root, 'dist')
  rmSync(dist, { recursive: true, force: true })
  for (const entry of readdirSync(join(root, 'assets'), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(ico|png|jpe?g|webp)$/i.test(entry.name)) continue
    const source = join(entry.parentPath, entry.name)
    const target = join(dist, imagePath(relative(root, source)))
    copyAsset(source, target)
  }
}
