/* ============================================================================
   Live exam session — shared between the student exam (examSession) and the
   administrator dashboard (examAdmin / examAdminStudent).

   Murad's own session lives in the global store (`s.exam`). The other 37
   students of the cohort are SIMULATED deterministically from the cohort
   clock, so the dashboard ticks live without any backend.
   ========================================================================== */
import { useEffect } from 'react'
import { examRemainingSec, initialExam, nav, setExam, setFlag, store, useStore, type ExamSession } from '@/app/store'
import { useInterval } from '@/ui'
import { STUDENT, examById } from '@/data/student'
import { NET_QUESTIONS } from './questions'

export const Q_TOTAL = NET_QUESTIONS.length
export const EXAM_DURATION_SEC = (examById('net')?.durationMin ?? 60) * 60

/* --------------------------------- Flags ---------------------------------- */
const K = {
  cohort: 'exams.cohort',
  log: 'exams.log',
  overrides: 'exams.overrides',
  noteAt: 'exams.noteAt',
  reason: 'exams.submitReason',
  checkinAt: 'exams.checkinAt',
} as const

export interface Cohort {
  phase: 'idle' | 'open' | 'paused' | 'ended'
  openedAt: number | null
  pausedAt: number | null
  pausedTotalMs: number
  endedAt: number | null
}
export const INITIAL_COHORT: Cohort = { phase: 'idle', openedAt: null, pausedAt: null, pausedTotalMs: 0, endedAt: null }

export type LogKind = 'open' | 'pause' | 'resume' | 'extend' | 'end' | 'message' | 'warn' | 'student-extend' | 'student-end' | 'reset'
export interface LogEntry {
  t: number
  kind: LogKind
  target?: string // student id
  text?: string
}
export interface Override {
  ended?: number // elapsed sec when ended
  extraMin?: number
  warns?: number[] // epoch ms
}

const flags = () => store.get().flags
export const getCohort = (): Cohort => flags()[K.cohort] ?? INITIAL_COHORT
const EMPTY_LOG: LogEntry[] = []
const EMPTY_OV: Record<string, Override> = {}
export const useCohort = () => useStore((s) => (s.flags[K.cohort] as Cohort | undefined) ?? INITIAL_COHORT)
export const useLog = () => useStore((s) => (s.flags[K.log] as LogEntry[] | undefined) ?? EMPTY_LOG)
export const useOverrides = () => useStore((s) => (s.flags[K.overrides] as Record<string, Override> | undefined) ?? EMPTY_OV)
export const useNoteAt = () => useStore((s) => (s.flags[K.noteAt] as number | undefined) ?? 0)
export const useSubmitReason = () => useStore((s) => (s.flags[K.reason] as SubmitReason | undefined) ?? null)
export const useCheckinAt = () => useStore((s) => (s.flags[K.checkinAt] as number | undefined) ?? null)
export const useExam = () => useStore((s) => s.exam)

const setCohort = (patch: Partial<Cohort>) => setFlag(K.cohort, { ...getCohort(), ...patch })
const log = (e: Omit<LogEntry, 't'>) => setFlag(K.log, [{ t: Date.now(), ...e }, ...((flags()[K.log] as LogEntry[]) ?? [])].slice(0, 40))

/** Seconds the cohort has been running (pauses excluded). */
export function cohortElapsedSec(c: Cohort, now = Date.now()) {
  if (!c.openedAt) return 0
  const end = c.endedAt ?? now
  const pausedNow = c.pausedAt ? end - c.pausedAt : 0
  return Math.max(0, (end - c.openedAt - c.pausedTotalMs - pausedNow) / 1000)
}
export function cohortRemainingSec(c: Cohort, e: ExamSession, now = Date.now()) {
  if (c.phase === 'ended') return 0
  return Math.max(0, Math.round(e.durationSec + e.extraSec - cohortElapsedSec(c, now)))
}

/* ---------------------------- Proctor (admin) ----------------------------- */
export const proctor = {
  open() {
    const c = getCohort()
    if (c.phase !== 'idle') return
    setCohort({ phase: 'open', openedAt: Date.now() })
    log({ kind: 'open' })
  },
  pause() {
    const now = Date.now()
    if (getCohort().phase === 'open') setCohort({ phase: 'paused', pausedAt: now })
    setExam((e) => (e.status === 'live' ? { status: 'paused', pausedAt: now } : {}))
    log({ kind: 'pause' })
  },
  resume() {
    const now = Date.now()
    const c = getCohort()
    if (c.phase === 'paused') setCohort({ phase: 'open', pausedAt: null, pausedTotalMs: c.pausedTotalMs + (c.pausedAt ? now - c.pausedAt : 0) })
    setExam((e) => (e.status === 'paused' ? { status: 'live', pausedAt: null, pausedTotalMs: e.pausedTotalMs + (e.pausedAt ? now - e.pausedAt : 0) } : {}))
    log({ kind: 'resume' })
  },
  extend(min = 10) {
    setExam((e) => ({ extraSec: e.extraSec + min * 60 }))
    log({ kind: 'extend', text: `${min}` })
  },
  end() {
    const now = Date.now()
    const c = getCohort()
    setCohort({ phase: 'ended', endedAt: now, pausedAt: null, pausedTotalMs: c.pausedTotalMs + (c.pausedAt ? now - c.pausedAt : 0), openedAt: c.openedAt ?? now })
    endStudentSession()
    log({ kind: 'end' })
  },
  message(text: string) {
    setExam({ adminNote: text })
    setFlag(K.noteAt, Date.now())
    log({ kind: 'message', text })
  },
  /** Per-student actions. `murad` targets the real session in this device. */
  warnStudent(id: string) {
    if (id === MURAD_ID) {
      setExam({ adminNote: 'تنبيه من المراقب: يرجى الالتزام بتعليمات الاختبار وإبقاء نظرك على شاشتك.' })
      setFlag(K.noteAt, Date.now())
    } else patchOverride(id, (o) => ({ warns: [...(o.warns ?? []), Date.now()] }))
    log({ kind: 'warn', target: id })
  },
  extendStudent(id: string, min = 10) {
    if (id === MURAD_ID) setExam((e) => ({ extraSec: e.extraSec + min * 60 }))
    else patchOverride(id, (o) => ({ extraMin: (o.extraMin ?? 0) + min }))
    log({ kind: 'student-extend', target: id, text: `${min}` })
  },
  endStudent(id: string) {
    if (id === MURAD_ID) endStudentSession()
    else patchOverride(id, () => ({ ended: cohortElapsedSec(getCohort()) }))
    log({ kind: 'student-end', target: id })
  },
  /** Reset the whole demo (student + cohort). */
  reset() {
    store.set((s) => ({
      exam: { ...initialExam(), durationSec: EXAM_DURATION_SEC },
      statusBar: 'auto',
      flags: { ...s.flags, [K.cohort]: INITIAL_COHORT, [K.log]: [], [K.overrides]: {}, [K.noteAt]: 0, [K.reason]: null, [K.checkinAt]: null },
    }))
  },
}

function patchOverride(id: string, fn: (o: Override) => Override) {
  const all = (flags()[K.overrides] as Record<string, Override>) ?? {}
  setFlag(K.overrides, { ...all, [id]: { ...(all[id] ?? {}), ...fn(all[id] ?? {}) } })
}

function endStudentSession() {
  const now = Date.now()
  setExam((e) =>
    e.status === 'live' || e.status === 'paused'
      ? { status: 'ended', lockdown: false, submittedAt: now, pausedAt: null, pausedTotalMs: e.pausedTotalMs + (e.pausedAt ? now - e.pausedAt : 0) }
      : {},
  )
  setFlag(K.reason, 'admin')
}

/* -------------------------------- Student --------------------------------- */
export type SubmitReason = 'student' | 'timeup' | 'admin'
export const MURAD_ID = 'murad'

export const student = {
  checkin() {
    setExam((e) => (e.status === 'scheduled' ? { status: 'checkin' } : {}))
    if (!flags()[K.checkinAt]) setFlag(K.checkinAt, Date.now())
  },
  leaveCheckin() {
    setExam((e) => (e.status === 'checkin' ? { status: 'scheduled' } : {}))
  },
  start(durationSec: number) {
    const now = Date.now()
    setExam((e) => ({ status: 'live', startedAt: now, lockdown: true, durationSec, answers: {}, flagged: [], current: 0, violations: [], pausedAt: null, pausedTotalMs: 0, submittedAt: null, adminNote: undefined, extraSec: e.extraSec }))
    setFlag(K.noteAt, 0)
    if (getCohort().phase === 'idle') {
      setCohort({ phase: 'open', openedAt: now })
      log({ kind: 'open' })
    }
  },
  answer(qid: string, opt: string) {
    setExam((e) => ({ answers: { ...e.answers, [qid]: opt } }))
  },
  toggleFlag(qid: string) {
    setExam((e) => ({ flagged: e.flagged.includes(qid) ? e.flagged.filter((x) => x !== qid) : [...e.flagged, qid] }))
  },
  goTo(i: number) {
    setExam({ current: Math.max(0, Math.min(Q_TOTAL - 1, i)) })
  },
  violation(kind: 'leave-attempt' | 'focus-lost') {
    setExam((e) => ({ violations: [...e.violations, { t: Date.now(), kind }] }))
  },
  submit(reason: SubmitReason = 'student') {
    const now = Date.now()
    setExam((e) => (e.status === 'live' ? { status: 'submitted', lockdown: false, submittedAt: now, pausedAt: null } : {}))
    setFlag(K.reason, reason)
  },
  /** Demo tool: move the clock so that only `sec` seconds remain — for the student AND the
   *  cohort, so the proctor dashboard shows the same remaining time. */
  fastForward(sec = 270) {
    const e = store.get().exam
    if (!e.startedAt || e.status !== 'live') return
    const now = Date.now()
    const rem = examRemainingSec(e, now)
    if (rem <= sec) return
    setExam({ startedAt: e.startedAt - (rem - sec) * 1000 })
    const c = getCohort()
    if (c.phase === 'open' && c.openedAt) {
      // align the cohort clock with the student's: elapsed = total − sec
      const elapsedMs = (e.durationSec + e.extraSec - sec) * 1000
      const openedAt = now - c.pausedTotalMs - elapsedMs
      if (openedAt < c.openedAt) setCohort({ openedAt })
    }
  },
  dismissNote() {
    setExam({ adminNote: undefined })
  },
}

/** Auto-submit when the time is up (mounted by every exam screen). */
export function useExamWatchdog() {
  const tick = () => {
    const e = store.get().exam
    if (e.status === 'live' && examRemainingSec(e) <= 0) student.submit('timeup')
    // the shared store defaults to 30 min; this exam is scheduled for 60 min (data/student)
    if ((e.status === 'scheduled' || e.status === 'checkin') && !e.startedAt && e.durationSec !== EXAM_DURATION_SEC) setExam({ durationSec: EXAM_DURATION_SEC })
  }
  useEffect(tick, [])
  useInterval(tick, 1000)
}

/** Restore the status bar when a dark exam overlay unmounts. */
export function useLightStatusBar(on: boolean) {
  useEffect(() => {
    if (!on) return
    store.set({ statusBar: 'light' })
    return () => store.set({ statusBar: 'auto' })
  }, [on])
}

/** Deterministic, human-friendly confirmation code for a submission. */
export function confirmationCode(e: ExamSession) {
  const n = Math.floor((e.startedAt ?? 0) / 1000) ^ 0x5bd1e995
  const s = Math.abs(n).toString(36).toUpperCase().padStart(7, '0')
  return `NET-${s.slice(0, 4)}-${s.slice(4, 7)}${(e.violations.length + Object.keys(e.answers).length) % 10}`
}

export const answeredCount = (e: ExamSession) => NET_QUESTIONS.filter((q) => e.answers[q.id]).length

/* ============================ Simulated cohort ============================ */
export type SimStatus = 'absent' | 'notjoined' | 'waiting' | 'active' | 'paused' | 'offline' | 'submitted' | 'ended'
export const STATUS_META: Record<SimStatus, { label: string; tone: 'green' | 'blue' | 'orange' | 'red' | 'slate' | 'gold' | 'indigo' | 'teal' }> = {
  active: { label: 'قيد الاختبار', tone: 'green' },
  waiting: { label: 'بانتظار البدء', tone: 'teal' },
  paused: { label: 'متوقف مؤقتاً', tone: 'gold' },
  offline: { label: 'انقطع الاتصال', tone: 'orange' },
  submitted: { label: 'سلّم', tone: 'blue' },
  ended: { label: 'أُنهيت الجلسة', tone: 'indigo' },
  notjoined: { label: 'لم يتصل بعد', tone: 'slate' },
  absent: { label: 'غائب', tone: 'red' },
}

export type EventKind = 'join' | 'lock' | 'start' | 'progress' | 'leave-attempt' | 'focus-lost' | 'offline' | 'online' | 'unlocked' | 'battery' | 'proctor-warn' | 'extend' | 'submit' | 'ended' | 'late'
export interface SimEvent {
  t: number
  kind: EventKind
  text: string
  warn?: boolean
}

export interface RosterStudent {
  id: string
  name: string
  sid: string
  seat: number
  device: string
  battery: number
  // simulation profile (seconds since the cohort opened)
  preJoined: boolean
  joinAt: number
  secPerQ: number
  submitAt: number
  offline?: { at: number; dur: number }
  incidents: { at: number; kind: 'leave-attempt' | 'focus-lost' | 'unlocked' | 'battery' }[]
  absent?: boolean
}

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST = ['عبدالله', 'محمد', 'فهد', 'سلطان', 'خالد', 'عبدالرحمن', 'تركي', 'نايف', 'يزيد', 'بندر', 'سعود', 'ريان', 'مشاري', 'عبدالعزيز', 'فيصل', 'ماجد', 'سلمان', 'عمر', 'أحمد', 'حمد', 'زياد', 'راكان', 'نواف', 'وليد', 'إبراهيم', 'صالح', 'يوسف', 'بدر', 'طلال', 'معاذ', 'أنس', 'هشام', 'مازن', 'عادل', 'حسام', 'رائد', 'أيمن']
const LAST = ['الحربي', 'العتيبي', 'الدوسري', 'القحطاني', 'الشمري', 'المطيري', 'السبيعي', 'الرشيدي', 'العنزي', 'الجهني', 'الغامدي', 'الربيش', 'المحيميد', 'الفهيد', 'التميمي', 'الجربوع', 'السلمي', 'الخالدي', 'البقمي', 'الصقعبي', 'الحميدي', 'الدخيل', 'الوهيبي']
const DEVICES = ['iPad (الجيل العاشر) — جهاز القاعة', 'iPhone 15', 'iPhone 14', 'iPhone 15 Pro', 'iPad Air — جهاز القاعة', 'iPhone 13', 'iPhone 16']

/** Seats in room 2111 (6 rows × 8). Murad sits in seat 14 (see data/student). */
export const SEAT_ROWS = 6
export const SEAT_COLS = 8

let ROSTER_CACHE: RosterStudent[] | null = null
export function roster(): RosterStudent[] {
  if (ROSTER_CACHE) return ROSTER_CACHE
  const r = rng(20261130)
  const seats = Array.from({ length: SEAT_ROWS * SEAT_COLS }, (_, i) => i + 1).filter((n) => n !== 14)
  // keep a few empty seats spread through the room
  const empty = new Set([4, 11, 21, 26, 31, 37, 42, 45, 48])
  const usable = seats.filter((n) => !empty.has(n))
  const list: RosterStudent[] = []
  for (let i = 0; i < 37; i++) {
    const name = `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + 3) % LAST.length]}`
    const preJoined = r() > 0.12
    const secPerQ = Math.round(55 + r() * 170)
    const joinAt = preJoined ? 0 : Math.round(25 + r() * 180)
    const submitAt = joinAt + 20 + secPerQ * Q_TOTAL + Math.round(60 + r() * 240)
    list.push({
      id: `s${String(i + 1).padStart(2, '0')}`,
      name,
      sid: `44${1 + Math.floor(r() * 2)}20${String(Math.floor(r() * 10000)).padStart(4, '0')}`,
      seat: usable[i],
      device: DEVICES[Math.floor(r() * DEVICES.length)],
      battery: Math.round(42 + r() * 57),
      preJoined,
      joinAt,
      secPerQ,
      submitAt,
      incidents: [],
    })
  }
  // hand-placed incidents so the demo has something to show in the first minutes
  const at = (id: string) => list.find((s) => s.id === id)!
  at('s05').incidents.push({ at: 42, kind: 'focus-lost' })
  at('s12').incidents.push({ at: 95, kind: 'leave-attempt' }, { at: 410, kind: 'leave-attempt' })
  at('s21').incidents.push({ at: 260, kind: 'focus-lost' })
  at('s30').incidents.push({ at: 8, kind: 'unlocked' })
  at('s17').battery = 17
  at('s17').incidents.push({ at: 150, kind: 'battery' })
  at('s08').offline = { at: 70, dur: 55 }
  at('s26').offline = { at: 180, dur: 95 }
  at('s34').offline = { at: 25, dur: 100000 }
  at('s33').absent = true
  at('s19').preJoined = false
  at('s19').joinAt = 290
  at('s19').submitAt += 290
  ROSTER_CACHE = list
  return list
}

export interface LiveStudent {
  id: string
  name: string
  sid: string
  seat: number
  device: string
  battery: number
  isMurad: boolean
  status: SimStatus
  answered: number
  current: number
  remainingSec: number
  lock: 'locked' | 'unlocked' | 'unknown'
  events: SimEvent[]
  warnings: SimEvent[]
}

const INCIDENT_TEXT: Record<RosterStudent['incidents'][number]['kind'], string> = {
  'leave-attempt': 'محاولة الخروج من التطبيق — تم منعها',
  'focus-lost': 'فقدان التركيز على شاشة الاختبار',
  unlocked: 'وضع القفل غير مفعّل على الجهاز',
  battery: 'بطارية منخفضة (أقل من 20%)',
}
export const VIOLATION_TEXT = { 'leave-attempt': 'محاولة الخروج من التطبيق — تم منعها', 'focus-lost': 'مغادرة نافذة الاختبار (فقدان التركيز)' } as const

/** Live state of every student in the cohort at `now`. */
export function liveRoster(now: number, exam: ExamSession, cohort: Cohort, overrides: Record<string, Override>, logEntries: LogEntry[], checkinAt: number | null): LiveStudent[] {
  const elapsed = cohortElapsedSec(cohort, now)
  const remaining = cohortRemainingSec(cohort, exam, now)
  const base = cohort.openedAt ?? now
  const wall = (sec: number) => base + sec * 1000
  const out: LiveStudent[] = [muradLive(now, exam, cohort, logEntries, checkinAt)]

  for (const s of roster()) {
    const ov = overrides[s.id] ?? {}
    const events: SimEvent[] = []
    let status: SimStatus
    let answered = 0
    let lock: LiveStudent['lock'] = 'unknown'
    const e = ov.ended != null ? Math.min(elapsed, ov.ended) : elapsed
    const joined = !s.absent && (s.preJoined || (cohort.phase !== 'idle' && e >= s.joinAt))
    const unlocked = s.incidents.some((i) => i.kind === 'unlocked')

    if (s.absent) status = 'absent'
    else if (cohort.phase === 'idle') status = s.preJoined ? 'waiting' : 'notjoined'
    else if (!joined) status = 'notjoined'
    else {
      answered = Math.max(0, Math.min(Q_TOTAL, Math.floor((e - s.joinAt - 20) / s.secPerQ)))
      const inOffline = s.offline && e >= s.offline.at && e < s.offline.at + s.offline.dur
      if (ov.ended != null) status = 'ended'
      else if (e >= s.submitAt && s.submitAt < exam.durationSec + exam.extraSec) status = 'submitted'
      else if (cohort.phase === 'ended') status = 'ended'
      else if (inOffline) status = 'offline'
      else if (cohort.phase === 'paused') status = 'paused'
      else status = 'active'
      if (status === 'submitted') answered = Q_TOTAL
      lock = status === 'offline' ? 'unknown' : status === 'active' || status === 'paused' ? (unlocked ? 'unlocked' : 'locked') : 'unknown'

      // timeline
      if (s.joinAt > 0) events.push({ t: wall(s.joinAt), kind: s.joinAt > 240 ? 'late' : 'join', text: s.joinAt > 240 ? 'اتصل بالجلسة متأخراً' : 'اتصل بالجلسة', warn: s.joinAt > 240 })
      else events.push({ t: base - 4 * 60000, kind: 'join', text: 'اتصل بالجلسة قبل البدء' })
      if (!unlocked) events.push({ t: wall(s.joinAt + 6), kind: 'lock', text: 'تفعيل وضع الاختبار الآمن (محاكاة)' })
      events.push({ t: wall(s.joinAt + 20), kind: 'start', text: 'بدأ الإجابة' })
      for (const inc of s.incidents) if (e >= inc.at) events.push({ t: wall(inc.at), kind: inc.kind, text: INCIDENT_TEXT[inc.kind], warn: true })
      if (s.offline && e >= s.offline.at) {
        events.push({ t: wall(s.offline.at), kind: 'offline', text: 'انقطع الاتصال بالشبكة', warn: true })
        if (e >= s.offline.at + s.offline.dur) events.push({ t: wall(s.offline.at + s.offline.dur), kind: 'online', text: 'عاد الاتصال — تمت مزامنة الإجابات' })
      }
      if (status === 'submitted') events.push({ t: wall(s.submitAt), kind: 'submit', text: 'سلّم الاختبار' })
      if (status === 'ended') events.push({ t: ov.ended != null ? wall(ov.ended) : cohort.endedAt ?? now, kind: 'ended', text: ov.ended != null ? 'أنهى المراقب جلسة الطالب' : 'انتهت الجلسة — تسليم تلقائي' })
    }
    for (const w of ov.warns ?? []) events.push({ t: w, kind: 'proctor-warn', text: 'أرسل المراقب تنبيهاً للطالب' })
    for (const l of logEntries) if (l.target === s.id && l.kind === 'student-extend') events.push({ t: l.t, kind: 'extend', text: `تمديد وقت الطالب ${l.text} دقائق` })
    events.sort((a, b) => a.t - b.t)

    out.push({
      id: s.id,
      name: s.name,
      sid: s.sid,
      seat: s.seat,
      device: s.device,
      battery: s.battery,
      isMurad: false,
      status,
      answered,
      current: Math.min(Q_TOTAL - 1, answered),
      remainingSec: status === 'active' || status === 'paused' || status === 'offline' ? remaining + (ov.extraMin ?? 0) * 60 : 0,
      lock,
      events,
      warnings: events.filter((x) => x.warn),
    })
  }
  return out
}

function muradLive(now: number, e: ExamSession, cohort: Cohort, logEntries: LogEntry[], checkinAt: number | null): LiveStudent {
  const map: Record<ExamSession['status'], SimStatus> = { scheduled: 'notjoined', checkin: 'waiting', live: 'active', paused: 'paused', submitted: 'submitted', ended: 'ended' }
  const status = map[e.status]
  const answered = answeredCount(e)
  const events: SimEvent[] = []
  if (checkinAt && e.status !== 'scheduled') events.push({ t: checkinAt, kind: 'join', text: 'اتصل بالجلسة وأكمل التحقق' })
  if (e.startedAt) {
    events.push({ t: e.startedAt, kind: 'lock', text: 'تفعيل وضع الاختبار الآمن (محاكاة)' })
    events.push({ t: e.startedAt + 1500, kind: 'start', text: 'بدأ الإجابة' })
  }
  for (const v of e.violations) events.push({ t: v.t, kind: v.kind, text: VIOLATION_TEXT[v.kind], warn: true })
  for (const l of logEntries) {
    if (l.target === MURAD_ID && l.kind === 'warn') events.push({ t: l.t, kind: 'proctor-warn', text: 'أرسل المراقب تنبيهاً للطالب' })
    if ((l.target === MURAD_ID && l.kind === 'student-extend') || (!l.target && l.kind === 'extend' && e.startedAt && l.t >= e.startedAt)) events.push({ t: l.t, kind: 'extend', text: `تمديد الوقت ${l.text} دقائق` })
  }
  if (e.startedAt && answered > 0 && (e.status === 'live' || e.status === 'paused')) events.push({ t: now, kind: 'progress', text: `أجاب عن ${answered} من ${Q_TOTAL} حتى الآن` })
  const reason = store.get().flags[K.reason] as SubmitReason | undefined
  if (e.submittedAt)
    events.push({
      t: e.submittedAt,
      kind: e.status === 'ended' ? 'ended' : 'submit',
      text: e.status === 'ended' ? 'أنهى المراقب الجلسة — تسليم تلقائي' : reason === 'timeup' ? `انتهى الوقت — تسليم تلقائي (${answered} من ${Q_TOTAL})` : `سلّم الاختبار (${answered} من ${Q_TOTAL})`,
    })
  events.sort((a, b) => a.t - b.t)
  return {
    id: MURAD_ID,
    name: STUDENT.fullName,
    sid: STUDENT.id,
    seat: 14,
    device: 'iPhone 15 Pro — هذا الجهاز',
    battery: 86,
    isMurad: true,
    status,
    answered,
    current: e.current,
    remainingSec: e.status === 'live' || e.status === 'paused' ? examRemainingSec(e, now) : 0,
    lock: e.lockdown ? 'locked' : 'unknown',
    events,
    warnings: events.filter((x) => x.warn),
  }
}

export function rosterStats(list: LiveStudent[]) {
  const c = (f: (s: LiveStudent) => boolean) => list.filter(f).length
  return {
    total: list.length,
    connected: c((s) => ['waiting', 'active', 'paused', 'submitted', 'ended'].includes(s.status)),
    inProgress: c((s) => s.status === 'active' || s.status === 'paused'),
    submitted: c((s) => s.status === 'submitted' || s.status === 'ended'),
    warnings: list.reduce((n, s) => n + s.warnings.length, 0),
    offline: c((s) => s.status === 'offline' || s.status === 'notjoined'),
    absent: c((s) => s.status === 'absent'),
    locked: c((s) => s.lock === 'locked'),
    unlocked: c((s) => s.lock === 'unlocked'),
  }
}

/** Toast helper for proctor confirmations. */
export const done = (title: string, body?: string) => nav.toast({ title, body, tone: 'success' })
