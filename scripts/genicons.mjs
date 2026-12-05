// 用已安装的 chromium（playwright）把 icon.svg 渲染为 PNG
// 用法：npx playwright install chromium && node scripts/genicons.mjs
import { chromium } from 'playwright'
import { readFileSync } from 'fs'
const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url))
const b64 = svg.toString('base64')
const browser = await chromium.launch({ channel: 'chrome' })
for (const [size, name, pad] of [[192, 'icon-192.png', 0], [512, 'icon-512.png', 0], [512, 'icon-512-maskable.png', 0]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  const scale = pad ? 1 - pad : 1
  await page.setContent(`<body style="margin:0"><img width="${size * scale}" height="${size * scale}" src="data:image/svg+xml;base64,${b64}"></body>`)
  await page.screenshot({ path: `public/icons/${name}`, omitBackground: false })
  await page.close()
  console.log('wrote', name)
}
await browser.close()
