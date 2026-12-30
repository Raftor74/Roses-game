import { copyFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { build, type Plugin } from 'esbuild'
import { imageFormat, imagePath } from './assets.ts'
import { loadHeroes } from './characters.ts'

const outdir = 'dist/assets'
const cssImages: Plugin = {
  name: 'css-images',
  setup(builder) {
    // Images have already been copied or converted by tools/assets.ts.
    builder.onResolve({ filter: /\.(png|jpe?g|webp)$/i }, ({ kind, path, resolveDir }) => {
      if (kind !== 'url-token') return
      const file = relative('assets', resolve(resolveDir, path))
      const url = imagePath(file).replaceAll('\\', '/')
      if (url.startsWith('../') || !statSync(join(outdir, url), { throwIfNoEntry: false })?.isFile()) {
        throw new Error('В assets/ нет изображения для CSS: ' + path)
      }
      return { path: url, external: true }
    })
  },
}

copyFileSync('index.html', 'dist/index.html')
const catalog = loadHeroes().map((hero) => ({
  ...hero,
  portrait: imagePath(hero.portrait),
  sprite: imagePath(hero.sprite),
  startingArtifact: { ...hero.startingArtifact, icon: imagePath(hero.startingArtifact.icon) },
}))

await build({
  entryPoints: [
    { in: 'src/main.ts', out: 'game' },
    { in: 'src/styles/game.css', out: 'game' },
  ],
  outdir,
  target: 'es2022',
  bundle: true,
  format: 'iife',
  charset: 'utf8',
  minify: true,
  plugins: [cssImages],
  define: {
    HEROES: JSON.stringify(catalog),
    ENEMY_FORMAT: JSON.stringify(imageFormat),
  },
})
