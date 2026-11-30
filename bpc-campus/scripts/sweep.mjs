// QA sweep: visits every registered screen (light + dark), records console errors,
// horizontal overflow, and (with --buttons) clicks every tappable element to detect dead buttons.
// Usage: node scripts/sweep.mjs out.json [--buttons] [--only=room,map] [--shots=dir]
import { createRequire } from 'node:module'
import { writeFileSync, mkdirSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const [, , out = 'sweep.json', ...flags] = process.argv
const has = (f) => flags.includes(f)
const opt = (k) => (flags.find((f) => f.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=')
const only = opt('only') ? opt('only').split(',') : null
const shots = opt('shots')
if (shots) mkdirSync(shots, { recursive: true })
const base = process.env.BPC_URL || 'http://127.0.0.1:5173/'

const PARAMS = {
  building: { id: 'b2' }, floorPlan: { building: 2, level: 1, highlight: '2111' }, room: { code: '2111' }, place: { id: 'finance' },
  wayfinding: { code: '2111' }, examDetail: { id: 'net' }, examSession: { id: 'net' }, examAdminStudent: { id: 'murad' },
  course: { code: 'COE351' }, program: { id: 'ce' }, department: { id: 'finance' }, event: { id: 'ev-career' }, search: { q: '2111' },
}
const MODALS = new Set(['wayfinding', 'examSession', 'digitalId'])
const SHEETS = new Set(['academicCoursePeek', 'assistantAbout', 'assistantExamples', 'assistantSources', 'examAdminMessage', 'examSecureInfo', 'examSources', 'finProof', 'finReceipt', 'svcBook', 'svcLetter', 'svcTickets', 'xBook', 'xCv', 'xFound', 'xOpp', 'xSession', 'xStudyRoom', 'academicCheckIn', 'mapAbout'])
const TAB_OF = { home: 'home', map: 'map', exams: 'exams', assistant: 'assistant', profile: 'profile' }

const browser = await chromium.launch()
const report = []

async function openScreen(page, name) {
  await page.evaluate(({ name, params, modal, sheet, tab }) => {
    const { nav, store } = window.__bpc
    store.reset()
    if (sheet) nav.openSheet(name, params)
    else if (modal) nav.present(name, params)
    else nav.go(tab, name, params)
  }, { name, params: PARAMS[name], modal: MODALS.has(name), sheet: SHEETS.has(name), tab: TAB_OF[name] || 'home' })
  await page.waitForTimeout(900)
}

async function snapshot(page) {
  return page.evaluate(() => {
    const s = window.__bpc.store.get()
    const st = JSON.stringify({ stacks: Object.fromEntries(Object.entries(s.stacks).map(([k, v]) => [k, v.map((r) => r.name + JSON.stringify(r.params ?? {}))])), a: s.activeTab, m: s.modals.map((r) => r.name), sh: s.sheet?.name, al: s.alert?.title, t: s.toasts.map((t) => t.title), f: s.flags, e: s.exam, th: s.theme, rn: s.readNotifications, i: s.introDone })
    const el = document.getElementById('phone-screen')
    return { st, dom: el ? el.innerHTML.length + ':' + el.innerText.length + ':' + (el.innerHTML.match(/class="[^"]*"/g) || []).length : '' }
  })
}

for (const theme of (has('--light') ? ['light'] : ['light', 'dark'])) {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, colorScheme: theme, locale: 'ar-SA', timezoneId: 'Asia/Riyadh' })
  let errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message.slice(0, 300)))
  await page.goto(`${base}?intro=0`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  const names = await page.evaluate(() => window.__bpcScreens || [])
  for (const name of names) {
    if (name.startsWith('_')) continue
    if (only && !only.includes(name)) continue
    errors = []
    await openScreen(page, name)
    const overflow = await page.evaluate(() => {
      const vw = document.getElementById('phone-screen').getBoundingClientRect()
      const bad = []
      const all = [...document.querySelectorAll('#phone-screen *')]
      for (const el of all) {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        const cs = getComputedStyle(el)
        if (cs.visibility === 'hidden' || cs.display === 'none') continue
        // ignore elements inside horizontal scrollers, transformed stacks below top, svg internals
        if (el.closest('.hscroll, svg, .zoomable, [data-hscroll], .stack-item[aria-hidden="true"], .tabs-layer[style*="opacity: 0"]')) continue
        if (r.right > vw.right + 1.5 || r.left < vw.left - 1.5) {
          // only report text-bearing leaf-ish nodes
          if (el.children.length <= 2 && (el.innerText || '').trim()) bad.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} "${el.innerText.trim().slice(0, 40)}" [${Math.round(r.left)}..${Math.round(r.right)}]`)
        }
      }
      return [...new Set(bad)].slice(0, 8)
    })
    if (shots) await page.screenshot({ path: `${shots}/${name}-${theme}.png` })
    const entry = { name, theme, errors: [...new Set(errors)], overflow }
    if (has('--buttons') && theme === 'light' && !SHEETS.has(name)) {
      const count = await page.evaluate(() => {
        const top = window.__bpc.store.get().modals.length ? document.querySelectorAll('.modal-item') : document.querySelectorAll('.nav-stack.is-active .stack-item[aria-hidden="false"]')
        const root = top[top.length - 1] || document.getElementById('phone-screen')
        const els = [...root.querySelectorAll('button, a[href], [role="button"], [role="switch"], [role="tab"], .fp-room.is-pressable, .cm-bldg.is-pressable')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
        els.forEach((e, i) => e.setAttribute('data-sweep', String(i)))
        return els.length
      })
      const dead = []
      for (let i = 0; i < Math.min(count, Number(opt('max') || 45)); i++) {
        await openScreen(page, name)
        await page.evaluate(() => {
          const top = window.__bpc.store.get().modals.length ? document.querySelectorAll('.modal-item') : document.querySelectorAll('.nav-stack.is-active .stack-item[aria-hidden="false"]')
          const root = top[top.length - 1] || document.getElementById('phone-screen')
          const els = [...root.querySelectorAll('button, a[href], [role="button"], [role="switch"], [role="tab"], .fp-room.is-pressable, .cm-bldg.is-pressable')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
          els.forEach((e, j) => e.setAttribute('data-sweep', String(j)))
        })
        const loc = page.locator(`[data-sweep="${i}"]`)
        if (!(await loc.count())) continue
        const info = await loc.first().evaluate((e) => ({ label: (e.getAttribute('aria-label') || e.innerText || e.getAttribute('href') || e.className?.baseVal || e.className || '').toString().trim().slice(0, 50), href: e.getAttribute('href'), disabled: e.disabled }))
        if (info.disabled) continue
        if (info.href && !info.href.startsWith('#')) continue // external / tel / mailto links are fine
        const before = await snapshot(page)
        try { await loc.first().click({ timeout: 1500, force: true }) } catch { dead.push(`(unclickable) ${info.label}`); continue }
        await page.waitForTimeout(450)
        const after = await snapshot(page)
        if (before.st === after.st && before.dom === after.dom) dead.push(info.label || `#${i}`)
      }
      entry.buttons = count
      entry.dead = dead
    }
    report.push(entry)
    const flagsOut = [entry.errors.length ? `errors:${entry.errors.length}` : '', entry.overflow.length ? `overflow:${entry.overflow.length}` : '', entry.dead?.length ? `dead:${entry.dead.length}/${entry.buttons}` : ''].filter(Boolean).join(' ')
    console.log(`${theme.padEnd(5)} ${name.padEnd(18)} ${flagsOut || 'ok'}`)
  }
  await page.close()
}
await browser.close()
writeFileSync(out, JSON.stringify(report, null, 1))
console.log('written', out)
