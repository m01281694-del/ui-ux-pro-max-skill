// Encode les photos de public/img en AVIF, en plusieurs tailles, et met à jour src/data/images.ts.
// À relancer après l'ajout ou le remplacement d'une photo : npx --package=sharp node scripts/images.mjs (ou npm i --no-save sharp).
import { readdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const root = new URL('../public/img/', import.meta.url).pathname
const sizes = { menu: [480, 760], photo: [480, 800, 1200], sig: [480, 760, 1100] }
const out = {}
for (const [dir, list] of Object.entries(sizes))
  for (const f of (await readdir(root + dir)).filter((f) => f.endsWith('.webp') && !/-s\.webp$|^amande|^duo|^pain/.test(f)).sort()) {
    const name = f.slice(0, -5)
    const src = `${root}${dir}/${f}`
    const { width } = await sharp(src).metadata()
    const ws = [...list.filter((w) => w < width * 0.88), width]
    out[`${dir}/${name}`] = ws
    await Promise.all(ws.map((w) => sharp(src).resize({ width: w }).avif({ quality: dir === 'sig' ? 60 : 58, effort: 5 }).toFile(`${root}${dir}/${name}-${w}.avif`)))
  }
const lines = Object.entries(out).map(([k, v]) => `  '${k}': [${v.join(', ')}],`)
await writeFile(
  new URL('../src/data/images.ts', import.meta.url),
  `/** Largeurs AVIF disponibles pour chaque photo. Généré par scripts/images.mjs. */\nexport const widths: Record<string, number[]> = {\n${lines.join('\n')}\n}\n`,
)
