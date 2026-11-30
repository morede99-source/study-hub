import { useEffect, useState } from 'react'
import type { Icon } from '@phosphor-icons/react'
import { Exam, BookOpenText, Wallet, CalendarStar, Buildings } from '@phosphor-icons/react'
import { nav, onReset, setFlag, store, useFlag, useStore, TAB_ROOT } from '@/app/store'
import type { SearchAction } from '@/lib/search'
import type { ToneName } from '@/ui'
import { campusNotices, type CampusNotice, type NoticeKind } from '@/data/campuslife'
import { classesOn, sessionTimes, upcomingExams, type ClassSession, type ExamInfo } from '@/data/student'
import { addDays, fmtDayMonth, fmtWeekday, startOfDay, today } from '@/lib/time'
import { buildingByNumber, levelName, roomByCode } from '@/data/campus'
import { plural } from '@/lib/arabic'

/* ============================================================================
   Home feature — shared helpers (navigation, notifications, demo figures).
   ========================================================================== */

/** Stable empty array (useStore compares snapshots with Object.is). */
export const NONE: string[] = []

/** Run a search/notice action: modal, push inside the current tab, or jump to another tab. */
export function openAction(a: SearchAction) {
  if (a.present) return nav.present(a.screen, a.params)
  const active = store.get().activeTab
  if (a.screen === TAB_ROOT[a.tab]) return nav.go(a.tab, a.screen, a.params)
  if (a.tab === active) return nav.push(a.screen, a.params)
  nav.go(a.tab, a.screen, a.params)
}

/* ------------------------- Brand arc for hero passes ----------------------- */
/** The logo's gold arc as a quiet quarter-circle in a pass's top-left corner. */
export function PassArc({ opacity = 0.3 }: { opacity?: number }) {
  return (
    <svg className="hm-pass-arc" width="300" height="300" viewBox="0 0 300 300" style={{ opacity }} aria-hidden>
      <circle cx="150" cy="150" r="135" fill="none" stroke="var(--gold-bright)" strokeWidth="9" strokeLinecap="round" strokeDasharray="640 208" transform="rotate(-20 150 150)" />
    </svg>
  )
}

/* ------------------------------ Notifications ----------------------------- */
export const NOTICE_META: Record<NoticeKind, { icon: Icon; tone: ToneName; label: string; short: string }> = {
  exam: { icon: Exam, tone: 'gold', label: 'الاختبارات', short: 'اختبارات' },
  academic: { icon: BookOpenText, tone: 'blue', label: 'الأكاديمية', short: 'أكاديمي' },
  finance: { icon: Wallet, tone: 'green', label: 'المالية', short: 'مالي' },
  event: { icon: CalendarStar, tone: 'indigo', label: 'الفعاليات', short: 'فعاليات' },
  campus: { icon: Buildings, tone: 'teal', label: 'الحرم الجامعي', short: 'الحرم' },
}

let noticesCache: CampusNotice[] | null = null
/** Demo posting time moved off the Saudi weekend (Fri/Sat → the Thursday before, same time). */
function workdayPost(d: Date) {
  let x = d
  while (x.getDay() === 5 || x.getDay() === 6) x = addDays(x, -1)
  return x
}
/** Campus notices, newest first (computed once per session so dates stay stable). */
export function notices(): CampusNotice[] {
  if (!noticesCache) noticesCache = campusNotices().map((n) => ({ ...n, at: workdayPost(n.at) })).sort((a, b) => b.at.getTime() - a.at.getTime())
  return noticesCache
}

export function markRead(ids: string | string[]) {
  const list = Array.isArray(ids) ? ids : [ids]
  store.set((s) => {
    const add = list.filter((id) => !s.readNotifications.includes(id))
    return add.length ? { readNotifications: [...s.readNotifications, ...add] } : {}
  })
}

export function openNotice(n: CampusNotice) {
  markRead(n.id)
  if (n.link) openAction(n.link)
  else nav.push('notifications')
}

export function useReadIds(): string[] {
  return useStore((s) => s.readNotifications)
}
export function useUnreadCount(): number {
  return useStore((s) => notices().filter((n) => !s.readNotifications.includes(n.id)).length)
}

/** "اليوم" / "أمس" / "الأحد 28 نوفمبر" */
export function dayBucket(d: Date, now = new Date()): { key: string; label: string } {
  const diff = Math.round((startOfDay(now).getTime() - startOfDay(d).getTime()) / 86400000)
  if (diff <= 0) return { key: 'd0', label: 'اليوم' }
  if (diff === 1) return { key: 'd1', label: 'أمس' }
  return { key: `d${diff}`, label: `${fmtWeekday(d)} ${fmtDayMonth(d)}` }
}

/** "منذ 5 دقائق" / "منذ ساعتين" / "9:15 ص" for older items. */
export function noticeTime(d: Date, now = new Date()) {
  const diffMin = Math.round((now.getTime() - d.getTime()) / 60000)
  if (diffMin < 1) return 'الآن'
  if (diffMin < 60) return diffMin === 1 ? 'منذ دقيقة' : diffMin === 2 ? 'منذ دقيقتين' : diffMin <= 10 ? `منذ ${diffMin} دقائق` : `منذ ${diffMin} دقيقة`
  const h = Math.floor(diffMin / 60)
  if (h < 12 && startOfDay(d).getTime() === startOfDay(now).getTime()) return h === 1 ? 'منذ ساعة' : h === 2 ? 'منذ ساعتين' : h <= 10 ? `منذ ${h} ساعات` : `منذ ${h} ساعة`
  return fmtClock12(d)
}

export function fmtClock12(d: Date) {
  const h = d.getHours()
  const m = d.getMinutes()
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`
}

/** "8:00 – 9:15 ص" (one period suffix when both ends share it). */
export function fmtRange(a: Date, b: Date) {
  const pa = a.getHours() < 12 ? 'ص' : 'م'
  const pb = b.getHours() < 12 ? 'ص' : 'م'
  const t = (d: Date) => `${d.getHours() % 12 === 0 ? 12 : d.getHours() % 12}:${String(d.getMinutes()).padStart(2, '0')}`
  return pa === pb ? `${t(a)} – ${t(b)} ${pb}` : `${t(a)} ${pa} – ${t(b)} ${pb}`
}

export const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime()

/* ------------------------------ Rooms (concept) ---------------------------- */
export function roomLine(code: string) {
  const r = roomByCode(code)
  if (!r) return `القاعة ${code}`
  return `مبنى ${r.building} · ${levelName(r.level)}`
}
export function roomFull(code: string) {
  const r = roomByCode(code)
  if (!r) return null
  const b = buildingByNumber(r.building)!
  return { room: r, building: b, level: levelName(r.level) }
}

/* --------------------------------- Agenda --------------------------------- */
export interface AgendaItem {
  id: string
  kind: 'lecture' | 'lab' | 'exam'
  code: string
  title: string
  start: Date
  end: Date
  room: string
  instructor: string
  session?: ClassSession
  exam?: ExamInfo
}

/** Classes on a study day (+ today's exams when that day is today), in time order. */
export function agendaFor(date: Date, weekday: number, exams: ExamInfo[] = upcomingExams()): AgendaItem[] {
  const items: AgendaItem[] = classesOn(weekday).map((s) => {
    const t = sessionTimes(s, date)
    return { id: s.id, kind: s.kind, code: s.code, title: s.title, start: t.start, end: t.end, room: s.room, instructor: s.instructor, session: s }
  })
  for (const e of exams) {
    if (!sameDay(e.start, date)) continue
    items.push({ id: `exam-${e.id}`, kind: 'exam', code: e.code, title: e.title, start: e.start, end: new Date(e.start.getTime() + e.durationMin * 60000), room: e.room, instructor: e.instructor, exam: e })
  }
  return items.sort((a, b) => a.start.getTime() - b.start.getTime() || Number(b.kind === 'exam') - Number(a.kind === 'exam'))
}

/** The next study day after `date` (Sun–Thu). */
export function nextStudyDay(date: Date): { date: Date; weekday: number } {
  let d = addDays(startOfDay(date), 1)
  while (d.getDay() > 4) d = addDays(d, 1)
  return { date: d, weekday: d.getDay() }
}

/* ------------------------------ Tasks (demo) ------------------------------ */
export const TASKS_FLAG = 'home.tasksDone'
export function useTasksDone(): string[] {
  return useFlag<string[]>(TASKS_FLAG, NONE)
}
export function toggleTask(id: string) {
  const cur: string[] = store.get().flags[TASKS_FLAG] ?? NONE
  setFlag(TASKS_FLAG, cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])
}

/* ---------------------------- Recent searches ----------------------------- */
export const RECENTS_FLAG = 'home.recentSearches'
export function useRecents(): string[] {
  return useFlag<string[]>(RECENTS_FLAG, DEFAULT_RECENTS)
}
const DEFAULT_RECENTS = ['المكتبة المركزية', 'COE455']
export function addRecent(q: string) {
  const v = q.trim()
  if (!v) return
  const cur: string[] = store.get().flags[RECENTS_FLAG] ?? DEFAULT_RECENTS
  setFlag(RECENTS_FLAG, [v, ...cur.filter((x) => x !== v)].slice(0, 8))
}
export function removeRecent(q: string) {
  const cur: string[] = store.get().flags[RECENTS_FLAG] ?? DEFAULT_RECENTS
  setFlag(RECENTS_FLAG, cur.filter((x) => x !== q))
}
export function clearRecents() {
  setFlag(RECENTS_FLAG, NONE)
}

/* ------------------------------ Demo figures ------------------------------ */
/**
 * Tuition — the semester fee after the partial grant for Computer Engineering
 * (12,500 SAR) and the 2,500 SAR registration payment are OFFICIAL
 * (bpc.edu.sa, «التخصصات المتاحة والرسوم الدراسية… 1448 هـ», p.8).
 * The installment split, what Murad has paid and the due date are DEMO data.
 * Home reads them live from the finance feature (useFinance) so Home, Finance,
 * Profile and Payment always show the same figures — also after a simulated
 * proof approval.
 */
export const FEE_SOURCE = 'bpc.edu.sa · الرسوم الدراسية 1448 هـ'

/** «اليوم» / «غداً» / «بعد يومين» / «بعد 5 أيام» — calendar days, not 24 h blocks. */
export function relDays(d: Date, now = new Date()) {
  const n = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000)
  if (n < 0) return n === -1 ? 'أمس' : `قبل ${plural(-n, ['يوم', 'يومين', 'أيام', 'يوماً'])}`
  if (n === 0) return 'اليوم'
  if (n === 1) return 'غداً'
  if (n === 2) return 'بعد يومين'
  return `بعد ${plural(n, ['يوم', 'يومين', 'أيام', 'يوماً'])}`
}

/* -------------------------- First-open loading ---------------------------- */
const loadedOnce = new Set<string>()
onReset(() => loadedOnce.clear())
/**
 * A brief «جارٍ المزامنة…» state the first time a content screen opens in a
 * session (≤ 500 ms) — shows how the real app would sync with college systems.
 */
export function useFirstOpenLoading(key: string, ms = 420): boolean {
  const [loading, setLoading] = useState(() => !loadedOnce.has(key))
  useEffect(() => {
    if (!loading) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const id = window.setTimeout(() => {
      loadedOnce.add(key)
      setLoading(false)
    }, reduce ? 0 : ms)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return loading
}

/** Overall attendance — mirrors the academic feature's demo log (125 of 140 sessions attended). */
export const ATTENDANCE_RATE = 125 / 140
/** Official minimum attendance (executive rule for Art. 14). */
export const MIN_ATTENDANCE = 0.75
