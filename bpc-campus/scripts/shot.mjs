// Screenshot helper for visual QA (used by humans and agents).
// Usage: node scripts/shot.mjs "<query>" out.png [--dark] [--framed] [--wait=ms] [--full] [--click=<css>]...
//   <query> examples:  "go=map:room&p={\"code\":\"2111\"}"   "present=examSession&p={\"id\":\"net\"}"   ""
// Prints console errors / page errors. Default viewport = iPhone 15 Pro (393x852, unframed native mode).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const [, , query = '', out = 'shot.png', ...flags] = process.argv
const has = (f) => flags.includes(f)
const opt = (k, d) => (flags.find((f) => f.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d
const clicks = flags.filter((f) => f.startsWith('--click=')).map((f) => f.slice(8))
const base = process.env.BPC_URL || 'http://127.0.0.1:5173/'
const framed = has('--framed')
const viewport = framed ? { width: 1440, height: 900 } : { width: 393, height: 852 }

const browser = await chromium.launch()
const page = await browser.newPage({ viewport, deviceScaleFactor: Number(opt('scale', '1')), colorScheme: has('--dark') ? 'dark' : 'light', locale: 'ar-SA', timezoneId: 'Asia/Riyadh' })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
const q = query.includes('intro=') ? query : `intro=0${query ? '&' + query : ''}`
await page.goto(`${base}?${q}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(Number(opt('wait', '1200')))
for (const c of clicks) {
  try { await page.click(c, { timeout: 3000 }); await page.waitForTimeout(900) } catch (e) { errors.push('click failed: ' + c) }
}
if (has('--full')) {
  // capture the full height of the top screen's scroll area
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('.screen-scroll')].filter((e) => e.offsetParent !== null)
    const el = els[els.length - 1]
    if (!el) return
    const h = el.scrollHeight + 60
    document.querySelector('#phone-screen').style.height = h + 'px'
    document.body.style.overflow = 'visible'
    document.documentElement.style.height = 'auto'
    document.body.style.height = 'auto'
    document.getElementById('root').style.height = 'auto'
  })
  await page.waitForTimeout(400)
}
await page.screenshot({ path: out, fullPage: has('--full') })
console.log(errors.length ? errors.join('\n') : 'no console errors')
await browser.close()
