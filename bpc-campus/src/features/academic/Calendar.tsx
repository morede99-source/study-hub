import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarPlus, Check, Info, Archive } from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { Screen, Pass, SegmentedControl, Chip, Card, Badge, Notice, Pressable, Button, DemoTag, OfficialTag, useNow } from '@/ui'
import { fmtDayMonth, fmtHijri, fmtShortDate } from '@/lib/time'
import { currentCalendar, OFFICIAL_CALENDAR, CAL_KIND, SRC, type CalEntry, type CalKind } from './data'
import { Source, fadeUp, showSource, nounFor, F_DAY, F_HOUR, F_MINUTE } from './parts'

type Filter = 'all' | 'deadline' | 'exam' | 'holiday'
const FILTERS: [Filter, string][] = [
  ['all', 'الكل'],
  ['deadline', 'المواعيد النهائية'],
  ['exam', 'الاختبارات'],
  ['holiday', 'الإجازات'],
]
const match = (f: Filter, k: CalKind) => f === 'all' || (f === 'deadline' ? k === 'deadline' || k === 'registration' : k === f)

const MONTH = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { month: 'long', year: 'numeric' })
const WD = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { weekday: 'short' })
const HIJRI_MONTH = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-islamic-umalqura', { month: 'long', year: 'numeric' })

const endOf = (e: CalEntry) => {
  const d = new Date(e.end ?? e.date)
  d.setHours(23, 59, 0, 0)
  return d
}

export function AcademicCalendar() {
  const [tab, setTab] = useState<'current' | 'official'>('current')
  const [filter, setFilter] = useState<Filter>('all')
  const now = useNow(60000)

  return (
    <Screen title="التقويم الأكاديمي" subtitle={tab === 'current' ? 'العام الجامعي 1448/1449 هـ · الفصل الأول' : 'العام الجامعي 1447/1448 هـ — 2025/2026 م'}>
      <motion.div {...fadeUp(0)}>
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'current', label: 'الفصل الحالي' },
            { value: 'official', label: 'التقويم الرسمي المنشور' },
          ]}
        />
      </motion.div>
      {tab === 'current' ? <Current now={now} filter={filter} setFilter={setFilter} /> : <Official filter={filter} setFilter={setFilter} now={now} />}
    </Screen>
  )
}

/* -------------------------------- Current year ---------------------------- */
function Current({ now, filter, setFilter }: { now: Date; filter: Filter; setFilter: (f: Filter) => void }) {
  const entries = useMemo(() => currentCalendar(), [])
  const ongoing = entries.filter((e) => e.end && e.date <= now && endOf(e) >= now)
  const next = entries.find((e) => e.date > now)
  return (
    <>
      {next && (
        <motion.div {...fadeUp(1)}>
          <NextMilestone e={next} now={now} />
        </motion.div>
      )}
      <motion.div {...fadeUp(2)}>
        <Notice tone="slate" icon={Info} title="لم يُنشر تقويم 1448/1449 بعد">
          تاريخ بداية الدراسة رسمي من التقويم المنشور، وبقية المواعيد توضيحية لعرض التجربة إلى حين اعتماد التقويم الرسمي.
        </Notice>
      </motion.div>
      <Filters filter={filter} setFilter={setFilter} />
      <Timeline entries={entries.filter((e) => match(filter, e.kind))} now={now} nextId={next?.id} ongoing={ongoing.map((o) => o.id)} />
      <div className="ac-source">
        <OfficialTag compact />
        <span>بداية الدراسة: {SRC.calendar.short}</span>
        <DemoTag label="بقية المواعيد توضيحية" />
      </div>
    </>
  )
}

function NextMilestone({ e, now }: { e: CalEntry; now: Date }) {
  const added = useFlag<string[]>('academic.calAdded', [])
  const isAdded = added.includes(e.id)
  const ms = e.date.getTime() - now.getTime()
  const days = Math.floor(ms / 864e5)
  const hours = Math.floor((ms % 864e5) / 36e5)
  const mins = Math.floor((ms % 36e5) / 6e4)
  return (
    <Pass tone="night" className="ac-next-pass" arc={false}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="ac-pass-eyebrow">الموعد القادم</div>
          <div className="ac-pass-title">{e.title}</div>
          <div className="muted t-footnote">
            {fmtDayMonth(e.date)} · {fmtHijri(e.date)}
          </div>
        </div>
        <div className="col" style={{ gap: 6, alignItems: 'flex-end' }}>
          <span className="ac-pass-kind">{CAL_KIND[e.kind].label}</span>
          {!e.official && <span className="ac-pass-demo">موعد توضيحي</span>}
        </div>
      </div>
      <div className="ac-count">
        {[
          [days, nounFor(days, F_DAY)],
          [hours, nounFor(hours, F_HOUR)],
          [mins, nounFor(mins, F_MINUTE)],
        ].map(([v, l]) => (
          <div key={l as string}>
            <b className="num">{String(v).padStart(2, '0')}</b>
            <span>{l}</span>
          </div>
        ))}
      </div>
      {e.note && <div className="muted t-caption" style={{ marginBottom: 12 }}>{e.note}</div>}
      <Button
        variant="glass"
        full
        icon={isAdded ? Check : CalendarPlus}
        onPress={() => {
          if (isAdded) return nav.toast({ title: 'الموعد مضاف مسبقاً إلى تقويمك', tone: 'info' })
          setFlag('academic.calAdded', [...added, e.id])
          nav.toast({ title: 'أُضيف إلى التقويم', body: `${e.title} — ${fmtDayMonth(e.date)} مع تذكير قبل يوم (محاكاة).`, tone: 'success' })
        }}
      >
        {isAdded ? 'مضاف إلى تقويمك' : 'أضف إلى التقويم'}
      </Button>
    </Pass>
  )
}

function Filters({ filter, setFilter }: { filter: Filter; setFilter: (f: Filter) => void }) {
  return (
    <div className="hscroll ac-cal-filters">
      {FILTERS.map(([k, l]) => (
        <Chip key={k} selected={filter === k} onPress={() => setFilter(k)}>
          {l}
        </Chip>
      ))}
    </div>
  )
}

/* ---------------------------------- Timeline ------------------------------ */
function Timeline({ entries, now, nextId, ongoing = [], official }: { entries: CalEntry[]; now: Date; nextId?: string; ongoing?: string[]; official?: boolean }) {
  const groups = useMemo(() => {
    const m = new Map<string, CalEntry[]>()
    for (const e of entries) {
      const k = `${e.date.getFullYear()}-${e.date.getMonth()}`
      m.set(k, [...(m.get(k) ?? []), e])
    }
    return [...m.values()]
  }, [entries])
  if (!entries.length) return <div className="t-subhead ink-3" style={{ textAlign: 'center', padding: 24 }}>لا توجد مواعيد بهذا التصنيف.</div>
  return (
    <div className="ac-cal">
      {groups.map((g, gi) => (
        <motion.section key={gi} className="ac-cal-month" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(gi, 6) * 0.04 }}>
          <div className="ac-cal-mhead">
            <span className="t-headline">{MONTH.format(g[0].date)}</span>
            <span className="t-caption ink-3">{HIJRI_MONTH.format(g[0].date)}</span>
          </div>
          <Card padded={false} className="ac-cal-list">
            {g.map((e) => (
              <CalRow key={e.id} e={e} now={now} isNext={e.id === nextId} isOngoing={ongoing.includes(e.id)} official={official} />
            ))}
          </Card>
        </motion.section>
      ))}
    </div>
  )
}

function CalRow({ e, now, isNext, isOngoing, official }: { e: CalEntry; now: Date; isNext: boolean; isOngoing: boolean; official?: boolean }) {
  const added = useFlag<string[]>('academic.calAdded', [])
  const isAdded = added.includes(e.id)
  const past = endOf(e) < now
  const kind = CAL_KIND[e.kind]
  return (
    <div className={['ac-cal-row', past ? 'is-past' : '', isNext ? 'is-next' : '', isOngoing ? 'is-ongoing' : ''].join(' ')}>
      <div className={['ac-cal-date', `tone-${kind.tone}`].join(' ')}>
        <span className="ac-cal-wd">{WD.format(e.date)}</span>
        <b className="num">{e.date.getDate()}</b>
      </div>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 2 }}>
          {isNext && <Badge tone="gold" solid>القادم</Badge>}
          {isOngoing && <Badge tone="green">جارٍ الآن</Badge>}
          <span className={['ac-cal-kind', `tone-${kind.tone}`].join(' ')}>{kind.label}</span>
        </div>
        <div className="ac-cal-title">{e.title}</div>
        <div className="t-caption ink-3">
          {e.when ? `${e.when} · ` : ''}
          {e.end ? (
            <>
              <span className="num">{fmtShortDate(e.date)}</span> – <span className="num">{fmtShortDate(e.end)}</span>
            </>
          ) : (
            <span className="num">{fmtShortDate(e.date)}</span>
          )}
          {' · '}
          <span className="num nowrap">{e.hijri ? `${e.hijri} هـ` : fmtHijri(e.date)}</span>
        </div>
        {e.note && <div className="ac-cal-note">{e.note}</div>}
        {!official && <div className="ac-cal-prov">{e.official ? <OfficialTag compact /> : <DemoTag label="توضيحي" />}</div>}
      </div>
      {!past && (
        <Pressable
          feedback="scale"
          className={['ac-cal-add', isAdded ? 'is-added' : ''].join(' ')}
          aria-label={isAdded ? 'مضاف إلى التقويم' : 'أضف إلى التقويم'}
          onPress={() => {
            if (isAdded) return nav.toast({ title: 'الموعد مضاف مسبقاً إلى تقويمك', tone: 'info' })
            setFlag('academic.calAdded', [...added, e.id])
            nav.toast({ title: 'أُضيف إلى التقويم', body: `${e.title} (محاكاة).`, tone: 'success' })
          }}
        >
          {isAdded ? <Check size={17} weight="bold" /> : <CalendarPlus size={18} weight="bold" />}
        </Pressable>
      )}
    </div>
  )
}

/* ------------------------------ Official 1447/48 -------------------------- */
function Official({ filter, setFilter, now }: { filter: Filter; setFilter: (f: Filter) => void; now: Date }) {
  const [sem, setSem] = useState('o1')
  const s = OFFICIAL_CALENDAR.find((x) => x.id === sem)!
  return (
    <>
      <motion.div {...fadeUp(1)}>
        <Card className="ac-official">
          <div className="row" style={{ gap: 12 }}>
            <span className="ac-official-icon">
              <Archive size={22} weight="duotone" />
            </span>
            <div className="grow">
              <div className="t-subhead w6">التقويم الأكاديمي للعام الجامعي 1447/1448 هـ</div>
              <div className="t-caption ink-3">صادر عن إدارة القبول والمنح · آخر تقويم منشور على موقع الكليات</div>
            </div>
          </div>
          <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <OfficialTag source={SRC.calendar.short} />
            <Pressable feedback="dim" className="ac-inline-link" onPress={() => showSource('التقويم الأكاديمي 1447/1448', SRC.calendar.url)}>
              عرض رابط المصدر
            </Pressable>
          </div>
        </Card>
      </motion.div>
      <div className="hscroll ac-cal-filters">
        {OFFICIAL_CALENDAR.map((x) => (
          <Chip key={x.id} selected={sem === x.id} onPress={() => setSem(x.id)}>
            {x.title} <span className="num ac-chip-count">{x.code}</span>
          </Chip>
        ))}
      </div>
      <Filters filter={filter} setFilter={setFilter} />
      <Timeline entries={s.entries.filter((e) => match(filter, e.kind))} now={now} official />
      <Source>
        {SRC.calendar.short} — نُقلت المواعيد كما نُشرت، والتاريخ الهجري كما ورد في المصدر.
      </Source>
    </>
  )
}
