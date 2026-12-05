import { chromium } from 'playwright'
const BASE = 'http://localhost:4173/home-fitness/'
const OUT = '/tmp/hf-shots'
const errors = []
const browser = await chromium.launch({ channel: 'chrome' })

async function shot(page, name, full = false) {
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full })
  console.log('shot', name)
}
function watch(page) {
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message))
}

// ── SVG pose crops at holds (t≈0 → pose A; t≈1.6s → pose B) ──
{
  const c = await browser.newContext({ viewport: { width: 900, height: 700 } })
  const p = await c.newPage(); watch(p)
  await p.goto(BASE + '#/library/bird-dog')
  await p.locator('.demo').click()           // ensure playing
  await p.waitForTimeout(300)
  const box = await p.locator('.demo').boundingBox()
  await p.waitForTimeout(500)                // inside pose-A hold
  await p.screenshot({ path: `${OUT}/svg-bd-a.png`, clip: box })
  await p.waitForTimeout(1500)               // inside pose-B hold
  await p.screenshot({ path: `${OUT}/svg-bd-b.png`, clip: box })
  await p.goto(BASE + '#/library/wall-angel')
  await p.locator('.demo').click()
  const box2 = await p.locator('.demo').boundingBox()
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${OUT}/svg-wa-a.png`, clip: box2 })
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `${OUT}/svg-wa-b.png`, clip: box2 })
  await c.close()
}

// ── desktop ──
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage(); watch(page)
await page.goto(BASE)
await shot(page, '01-today-desktop', true)

await page.locator('.person-wife .btn').last().click()
await page.waitForSelector('.ex-card')
for (const b of await page.locator('.checklist').first().locator('.check').all()) await b.click()
const card = page.locator('.ex-card').first()
const rows = card.locator('.set-row')
for (let i = 0; i < await rows.count(); i++) {
  const r = rows.nth(i)
  const inputs = r.locator('.step-input')
  await inputs.nth(0).fill(i === 2 ? '7' : '6')
  await inputs.nth(1).fill(String(11 + i))
  await r.locator('.check').click()
}
// scroll so sticky demo + set rows visible mid-workout
await page.locator('.ex-card').nth(1).scrollIntoViewIfNeeded()
await shot(page, '02-train-desktop-rest')
await page.locator('.finish-bar .btn-primary').click()
await page.waitForSelector('.summary-card')
await shot(page, '03-summary-desktop')

await page.goto(BASE + '#/body')
await page.locator('button', { hasText: '+ 记录' }).first().click()
await page.locator('.metric-form .stepper').first().locator('.step-input').fill('55.5')
await page.locator('.metric-form .btn-primary').click()
await shot(page, '06-body-desktop')
await page.goto(BASE + '#/library'); await shot(page, '04-library-desktop')
await page.goto(BASE + '#/library/db-rdl'); await shot(page, '05-detail-photo-desktop')
await page.goto(BASE + '#/library/bird-dog'); await shot(page, '05b-detail-svg-desktop')
await page.goto(BASE + '#/history'); await shot(page, '07-history-desktop', true)
await page.goto(BASE + '#/progress'); await shot(page, '08-progress-desktop')
await page.goto(BASE + '#/plan'); await shot(page, '09-plan-desktop')
await page.goto(BASE + '#/settings'); await shot(page, '10-settings-desktop')
await ctx.close()

// ── mobile ──
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
const m = await ctx2.newPage(); watch(m)
await m.goto(BASE); await shot(m, 'm01-today', true)
await m.locator('.person-wife .btn').last().click()
await m.waitForSelector('.ex-card')
const mr = m.locator('.ex-card').first().locator('.set-row').first()
await mr.locator('.check').click()
await m.waitForSelector('.rest-bar')
await shot(m, 'm02-train-rest')
// scroll to bottom to show finish bar not covered
await m.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
await m.waitForTimeout(400)
await shot(m, 'm02b-train-bottom')
await m.goto(BASE + '#/library'); await shot(m, 'm03-library')
await m.goto(BASE + '#/library/bird-dog'); await shot(m, 'm04-detail-svg')
await m.goto(BASE + '#/history'); await shot(m, 'm05-history', true)
await m.goto(BASE + '#/plan'); await shot(m, 'm06-plan')
await m.goto(BASE + '#/settings'); await shot(m, 'm07-settings')
await ctx2.close()

await browser.close()
console.log('CONSOLE ERRORS:', JSON.stringify(errors, null, 2))
