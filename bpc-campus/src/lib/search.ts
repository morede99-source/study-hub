import { normalize, tokens, extractRoomCodes } from './arabic'
import { ALL_ROOMS, BUILDINGS, PLACES, buildingByNumber, levelName, roomByCode } from '@/data/campus'
import type { TabId } from '@/app/store'

/* ============================================================================
   Smart Search — one field that searches rooms, buildings, departments,
   courses, services, announcements, events, FAQs…
   Features register their own items with registerSearch() in their index.ts.
   ========================================================================== */

export type SearchKind =
  | 'room'
  | 'building'
  | 'office'
  | 'facility'
  | 'course'
  | 'service'
  | 'announcement'
  | 'event'
  | 'faq'
  | 'program'
  | 'page'

export const KIND_META: Record<SearchKind, { label: string; order: number }> = {
  room: { label: 'القاعات والمعامل', order: 0 },
  office: { label: 'الإدارات والمكاتب', order: 1 },
  building: { label: 'المباني', order: 2 },
  facility: { label: 'المرافق', order: 3 },
  course: { label: 'المقررات', order: 4 },
  service: { label: 'الخدمات', order: 5 },
  program: { label: 'البرامج الأكاديمية', order: 6 },
  announcement: { label: 'الإعلانات', order: 7 },
  event: { label: 'الفعاليات', order: 8 },
  faq: { label: 'الأسئلة الشائعة', order: 9 },
  page: { label: 'صفحات التطبيق', order: 10 },
}

export interface SearchAction {
  tab: TabId
  screen: string
  params?: Record<string, any>
  present?: boolean // open as full-screen modal instead of pushing
}

export interface SearchItem {
  id: string
  kind: SearchKind
  title: string
  subtitle?: string
  keywords?: string[]
  action: SearchAction
  /** optional boost for important items */
  weight?: number
}

export interface SearchResult extends SearchItem {
  score: number
}

const providers: (() => SearchItem[])[] = []
let cache: { item: SearchItem; hay: string; titleN: string }[] | null = null

export function registerSearch(provider: () => SearchItem[]) {
  providers.push(provider)
  cache = null
}

function index() {
  if (cache) return cache
  const seen = new Set<string>()
  cache = []
  for (const p of providers) {
    for (const item of p()) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      const titleN = normalize(item.title)
      const hay = normalize([item.title, item.subtitle, ...(item.keywords ?? [])].filter(Boolean).join(' '))
      cache.push({ item, hay, titleN })
    }
  }
  return cache
}

export function search(query: string, limit = 40): SearchResult[] {
  const q = normalize(query)
  if (!q) return []
  const qTokens = tokens(query)
  const codes = extractRoomCodes(query)
  const out: SearchResult[] = []
  for (const { item, hay, titleN } of index()) {
    let score = 0
    if (codes.length && item.kind === 'room' && codes.includes(item.id.replace('room:', ''))) score += 1000
    if (titleN === q) score += 120
    else if (titleN.startsWith(q)) score += 80
    else if (titleN.includes(q)) score += 55
    else if (hay.includes(q)) score += 35
    let tokenHits = 0
    for (const t of qTokens) {
      if (t.length < 2 && !/\d/.test(t)) continue
      if (hay.includes(t)) tokenHits++
    }
    if (qTokens.length) {
      const ratio = tokenHits / qTokens.length
      if (ratio === 1) score += 30 + tokenHits * 4
      else if (ratio >= 0.5) score += 12 * ratio
    }
    if (score <= 0) continue
    // numbers: partial room-code prefix ("211" → 2110, 2111, 2112)
    score += item.weight ?? 0
    score -= KIND_META[item.kind].order * 0.5
    out.push({ ...item, score })
  }
  // room-code prefix search
  if (/^\d{1,3}$/.test(q)) {
    for (const r of ALL_ROOMS) {
      if (r.code.startsWith(q) && !out.some((o) => o.id === `room:${r.code}`)) {
        const it = roomItem(r.code)
        if (it) out.push({ ...it, score: 40 - r.code.length })
      }
    }
  }
  // several features may register the same destination: keep the best-scoring one
  const seenDest = new Set<string>()
  return out
    .sort((a, b) => b.score - a.score)
    .filter((r) => {
      const k = `${r.action.tab}|${r.action.screen}|${JSON.stringify(r.action.params ?? {})}|${r.action.present ? 1 : 0}`
      if (seenDest.has(k)) return false
      seenDest.add(k)
      return true
    })
    .slice(0, limit)
}

export function groupResults(results: SearchResult[]) {
  const groups = new Map<SearchKind, SearchResult[]>()
  for (const r of results) {
    if (!groups.has(r.kind)) groups.set(r.kind, [])
    groups.get(r.kind)!.push(r)
  }
  return [...groups.entries()]
    .sort((a, b) => b[1][0].score - a[1][0].score)
    .map(([kind, items]) => ({ kind, label: KIND_META[kind].label, items }))
}

/* ----------------------- built-in providers: campus ---------------------- */
function roomItem(code: string): SearchItem | null {
  const r = roomByCode(code)
  if (!r) return null
  const b = buildingByNumber(r.building)!
  const isNamed = r.kind !== 'lecture'
  return {
    id: `room:${r.code}`,
    kind: r.placeId ? 'office' : 'room',
    title: isNamed ? `${r.name} · ${r.code}` : `القاعة ${r.code}`,
    subtitle: `مبنى ${b.number} · ${b.short} · ${levelName(r.level)}`,
    keywords: [r.code, r.name, r.nameEn ?? '', b.name, `مبنى ${b.number}`, `قاعة ${r.code}`, `room ${r.code}`],
    action: { tab: 'map', screen: 'room', params: { code: r.code } },
  }
}

registerSearch(() => {
  const items: SearchItem[] = []
  for (const r of ALL_ROOMS) {
    if (r.placeId) continue // offices are listed via PLACES below
    const it = roomItem(r.code)
    if (it) items.push(it)
  }
  for (const b of BUILDINGS) {
    items.push({
      id: `building:${b.id}`,
      kind: 'building',
      title: `مبنى ${b.number} — ${b.name}`,
      subtitle: b.summary,
      keywords: [b.short, b.nameEn, `مبنى ${b.number}`, `building ${b.number}`, ...b.facilities],
      action: { tab: 'map', screen: 'building', params: { id: b.id } },
      weight: 6,
    })
  }
  for (const p of PLACES) {
    const b = buildingByNumber(p.building)
    items.push({
      id: `place:${p.id}`,
      kind: p.kind === 'facility' || p.kind === 'clinic' ? 'facility' : 'office',
      title: p.name,
      subtitle: b ? `مبنى ${b.number} · ${b.short} · ${levelName(p.level)}${p.room ? ` · ${p.room}` : ''}` : 'الحرم الجامعي',
      keywords: [p.nameEn, ...p.keywords, p.room ?? ''],
      action: { tab: 'map', screen: 'place', params: { id: p.id } },
      weight: 10,
    })
  }
  return items
})
