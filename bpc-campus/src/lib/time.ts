/* Demo clock + Arabic date/time formatting.
   The prototype anchors its demo data to the real current date so the
   presenter always sees a coherent "today" (classes today, an exam today). */

const LOCALE = 'ar-SA-u-nu-latn-ca-gregory'
const HIJRI = 'ar-SA-u-nu-latn-ca-islamic-umalqura'

export const now = () => new Date()

export function startOfDay(d = new Date()) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
export function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
/** Today at hh:mm (local). */
export function today(h: number, m = 0, dayOffset = 0) {
  const d = startOfDay(addDays(new Date(), dayOffset))
  d.setHours(h, m, 0, 0)
  return d
}

/**
 * Time of the demo exam ("Computer Networks"): 10:00 today when that is still
 * comfortably ahead, otherwise the next half hour + 2h so the countdown always
 * makes sense during a live presentation.
 */
let examCache: { day: string; at: Date } | null = null
export function demoExamStart(): Date {
  const n = new Date()
  const key = n.toDateString()
  if (examCache && examCache.day === key) return new Date(examCache.at)
  const at = computeExamStart(n)
  examCache = { day: key, at }
  return new Date(at)
}
function computeExamStart(n: Date): Date {
  const ten = today(10, 0)
  if (ten.getTime() - n.getTime() > 25 * 60 * 1000) return ten
  const d = new Date(n)
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0)
  d.setHours(d.getHours() + 2)
  return d
}

const fmt = (opts: Intl.DateTimeFormatOptions, loc = LOCALE) => new Intl.DateTimeFormat(loc, opts)

/** "10:00 ص" style */
export function fmtTime(d: Date) {
  const h = d.getHours()
  const m = d.getMinutes()
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`
}
/** "10:00 صباحاً" */
export function fmtTimeLong(d: Date) {
  const h = d.getHours()
  const m = d.getMinutes()
  const h12 = h % 12 === 0 ? 12 : h % 12
  const part = h < 12 ? 'صباحاً' : h < 15 ? 'ظهراً' : h < 18 ? 'عصراً' : 'مساءً'
  return `${h12}:${String(m).padStart(2, '0')} ${part}`
}
/** "30 نوفمبر" */
export const fmtDayMonth = (d: Date) => fmt({ day: 'numeric', month: 'long' }).format(d)
/** "الأحد" */
export const fmtWeekday = (d: Date) => fmt({ weekday: 'long' }).format(d)
/** "الأحد، 30 نوفمبر 2026" */
export const fmtFull = (d: Date) => fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d)
/** "9 جمادى الآخرة 1448 هـ" */
export const fmtHijri = (d: Date) => fmt({ day: 'numeric', month: 'long', year: 'numeric' }, HIJRI).format(d)
export const fmtShortDate = (d: Date) => fmt({ day: 'numeric', month: 'short' }).format(d)

export function greeting(d = new Date()) {
  const h = d.getHours()
  return h < 12 ? 'صباح الخير' : 'مساء الخير'
}

/** Arabic duration: "ساعتين و15 دقيقة", "45 دقيقة", "3 أيام" */
export function fmtDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60000))
  const days = Math.floor(totalMin / 1440)
  const hours = Math.floor((totalMin % 1440) / 60)
  const mins = totalMin % 60
  const unit = (n: number, one: string, two: string, few: string, many: string) =>
    n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`
  if (days > 0) return unit(days, 'يوم', 'يومين', 'أيام', 'يوماً')
  const parts: string[] = []
  if (hours) parts.push(unit(hours, 'ساعة', 'ساعتين', 'ساعات', 'ساعة'))
  if (mins || !hours) parts.push(unit(mins, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'))
  return parts.join(' و')
}
/** "بعد ساعتين" / "قبل 5 دقائق" / "غداً" / "بعد 3 أيام" (calendar days once the date changes) */
export function fmtRelative(target: Date, from = new Date()) {
  const diff = target.getTime() - from.getTime()
  const days = Math.round((startOfDay(target).getTime() - startOfDay(from).getTime()) / 86400000)
  if (days === 1) return 'غداً'
  if (days === -1) return 'أمس'
  if (days === 2) return 'بعد يومين'
  if (days === -2) return 'قبل يومين'
  if (days >= 3) return `بعد ${days <= 10 ? `${days} أيام` : `${days} يوماً`}`
  if (days <= -3) return `قبل ${-days <= 10 ? `${-days} أيام` : `${-days} يوماً`}`
  return diff >= 0 ? `بعد ${fmtDuration(diff)}` : `قبل ${fmtDuration(-diff)}`
}
/** "01:23:45" / "23:45" */
export function fmtClock(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(r).padStart(2, '0')
  return h ? `${String(h).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`
}
/** Saudi riyal amount: "12,500 ر.س" */
export function fmtSAR(n: number) {
  return `${new Intl.NumberFormat('en-US').format(Math.round(n))} ر.س`
}
export const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(n)
