import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

// The iOS app icon and launch screen, from the same Focused Pip art as the web icons (npm run icons).
// Run with `npm run ios:assets` after changing the art; the files land in the Xcode asset catalog.
const source = await readFile(new URL('./art/pip-focused-dark.png', import.meta.url))
const assets = 'ios/App/App/Assets.xcassets'

// App Store icons must be 1024x1024 with no transparency; iOS rounds the corners itself.
const icon = await sharp(source).resize(1024, 1024).removeAlpha().png({ compressionLevel: 9 }).toBuffer()
await writeFile(`${assets}/AppIcon.appiconset/AppIcon-512@2x.png`, icon)

// Launch screen: the icon, rounded like on the home screen, centred on the app's dark background.
// The storyboard fills the screen with this square (aspect fill), so only the middle shows on a
// phone: keep the art small and central.
const CANVAS = 2732
const SIZE = 560
const radius = Math.round(SIZE * 0.225)
const mask = Buffer.from(`<svg width="${SIZE}" height="${SIZE}"><rect width="${SIZE}" height="${SIZE}" rx="${radius}" fill="#fff"/></svg>`)
const badge = await sharp(source).resize(SIZE, SIZE).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer()
const splash = await sharp({ create: { width: CANVAS, height: CANVAS, channels: 3, background: '#070b14' } })
  .composite([{ input: badge, gravity: 'center' }])
  .png({ compressionLevel: 9 })
  .toBuffer()
for (const name of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
  await writeFile(`${assets}/Splash.imageset/${name}`, splash)
}
console.log('iOS app icon and launch screen written')

