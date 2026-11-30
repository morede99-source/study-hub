import { ArrowDown, ArrowLeft, BookOpen, Lock, Sparkle } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { Button, Badge, OfficialTag } from '@/ui'
import { courseByCode } from '@/data/studyplan'
import { ancestorsOf, descendantsOf, unlocksOf, splitReqs, statusOf, planEntry, nameAr, catById, categoryOf, ELECTIVES, GRADE_SCALE } from './data'
import { STATUS, Code, hoursAr, nounFor, F_HOUR } from './parts'
import { plural } from '@/lib/arabic'

/* ------------------------------ Chain chip -------------------------------- */
export function ChainChip({ code, current, onPress }: { code: string; current?: boolean; onPress?: (code: string) => void }) {
  const c = courseByCode(code)
  const st = statusOf(code)
  const css = st === 'completed' ? 'is-done' : st === 'in-progress' ? 'is-now' : st === 'elective' ? 'is-elective' : 'is-left'
  const name = c ? nameAr(c) : code
  const inner = (
    <>
      <span className="ac-chip-code en">{code}</span>
      <span className="ac-chip-name">{name}</span>
    </>
  )
  if (!onPress || current)
    return <span className={['ac-chain-chip', css, current ? 'is-current' : ''].join(' ')}>{inner}</span>
  return (
    <button className={['ac-chain-chip pressable', css].join(' ')} onClick={() => onPress(code)} aria-label={`${name} ${code}`}>
      {inner}
    </button>
  )
}

/**
 * Vertical prerequisite chain: furthest ancestors → … → the course → what it unlocks.
 * Used in the plan's course sheet and on the course screen.
 */
export function ChainView({ code, onOpen, compact }: { code: string; onOpen?: (code: string) => void; compact?: boolean }) {
  const anc = ancestorsOf(code).reverse()
  const direct = unlocksOf(code)
  const further = descendantsOf(code).filter((d) => !direct.includes(d))
  const c = courseByCode(code)
  const reqs = c ? splitReqs(c) : { courses: [], notes: [], coreqs: [] }
  return (
    <div className={['ac-chain', compact ? 'is-compact' : ''].join(' ')}>
      {anc.length === 0 && reqs.notes.length === 0 && (
        <div className="ac-chain-empty">
          <BookOpen size={16} weight="bold" />
          لا يتطلب مقررات سابقة
        </div>
      )}
      {reqs.notes.length > 0 && (
        <div className="ac-chain-row">
          <span className="ac-chain-label">شرط</span>
          <div className="ac-chain-chips">
            {reqs.notes.map((n) => (
              <span key={n} className="ac-chain-chip is-note">
                <Lock size={12} weight="bold" /> {n}
              </span>
            ))}
          </div>
        </div>
      )}
      {anc.map((row, i) => (
        <div key={i} className="ac-chain-step">
          <div className="ac-chain-row">
            <span className="ac-chain-label">{anc.length - i === 1 ? 'مباشر' : `مستوى ${anc.length - i}`}</span>
            <div className="ac-chain-chips">
              {row.map((r) => (
                <ChainChip key={r} code={r} onPress={onOpen} />
              ))}
            </div>
          </div>
          <ArrowDown className="ac-chain-arrow" size={14} weight="bold" />
        </div>
      ))}
      <div className="ac-chain-row is-self">
        <span className="ac-chain-label">المقرر</span>
        <div className="ac-chain-chips">
          <ChainChip code={code} current />
          {reqs.coreqs.map((r) => (
            <span key={r} className="ac-coreq">
              متزامن مع <ChainChip code={r} onPress={onOpen} />
            </span>
          ))}
        </div>
      </div>
      {direct.length > 0 && (
        <>
          <ArrowDown className="ac-chain-arrow is-gold" size={14} weight="bold" />
          <div className="ac-chain-row is-unlocks">
            <span className="ac-chain-label">يفتح</span>
            <div className="ac-chain-chips">
              {direct.map((r) => (
                <ChainChip key={r} code={r} onPress={onOpen} />
              ))}
            </div>
          </div>
          {further.length > 0 && <div className="ac-chain-more">ويمهّد لاحقاً {further.length === 1 ? 'لمقرر واحد' : further.length === 2 ? 'لمقررين' : <>لـ {plural(further.length, ['مقرر', 'مقررين', 'مقررات', 'مقرراً'])}</>}: <span className="en">{further.join(' · ')}</span></div>}
        </>
      )}
      <div className="ac-chain-legend">
        <span className="is-done"><i />مكتمل</span>
        <span className="is-now"><i />الحالي</span>
        <span className="is-left"><i />متبقٍ</span>
      </div>
    </div>
  )
}

/* ------------------------------ Sheet content ----------------------------- */
/** Bottom-sheet peek at a plan course (opened from the study plan). */
export function CoursePeek() {
  const { code, slot, credits } = useParams<{ code?: string; slot?: string; credits?: number }>()
  if (slot) return <SlotPeek slot={slot} credits={credits ?? 3} />
  const c = code ? courseByCode(code) : undefined
  if (!c) return <div className="t-subhead ink-2">المقرر غير موجود في الخطة.</div>
  const entry = planEntry(c.code)
  const st = statusOf(c.code)
  const meta = st && st !== 'elective' ? STATUS[st] : STATUS.elective
  const cat = catById(categoryOf(c))
  const openCourse = (k: string) => {
    nav.closeSheet()
    window.setTimeout(() => nav.push('course', { code: k }), 160)
  }
  const reopen = (k: string) => {
    const x = courseByCode(k)
    nav.openSheet('academicCoursePeek', { title: x ? nameAr(x) : k, code: k })
  }
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="ac-peek-head">
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <Code>{c.code}</Code>
          <Badge tone={meta.tone}>{meta.label}</Badge>
          {entry?.course.grade && <Badge tone="green">{entry.course.grade} · {GRADE_SCALE[entry.course.grade]?.ar}</Badge>}
        </div>
        <div className="t-subhead ink-2 en" style={{ marginTop: 6 }}>{c.name_en}</div>
        <div className="ac-peek-facts">
          <span><b className="num">{c.credits}</b> {nounFor(c.credits, F_HOUR)}</span>
          <span>نظري <b className="num">{c.theory ?? 0}</b></span>
          <span>عملي <b className="num">{c.practical ?? 0}</b></span>
          <span className="ac-peek-cat" style={{ ['--cat' as any]: cat.color }}>
            <i />
            {cat.short}
          </span>
        </div>
      </div>
      <div className="ac-peek-sec">
        <div className="t-footnote w6 ink-2">سلسلة المتطلبات</div>
        <ChainView code={c.code} onOpen={reopen} compact />
      </div>
      <div className="row" style={{ gap: 6 }}>
        <OfficialTag compact />
        <span className="t-caption ink-3">بيانات المقرر من منهج البرنامج · الحالة تجريبية</span>
      </div>
      <Button full size="lg" iconEnd={ArrowLeft} onPress={() => openCourse(c.code)}>
        صفحة المقرر
      </Button>
    </div>
  )
}

function SlotPeek({ slot, credits }: { slot: string; credits: number }) {
  const picks = ['COE457', 'COE442', 'COE454', 'COE436']
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="ac-peek-head">
        <div className="row" style={{ gap: 6 }}>
          <Badge tone="indigo" icon={Sparkle}>
            مقرر اختياري
          </Badge>
          <span className="t-caption ink-3 en">{slot}</span>
        </div>
        <div className="t-title3 w7" style={{ marginTop: 6 }}>
          {hoursAr(credits)} من المقررات الاختيارية
        </div>
        <div className="t-subhead ink-2">تختار مقرراً من قائمة المقررات الاختيارية لقسم هندسة الحاسب بموافقة المرشد الأكاديمي.</div>
      </div>
      <div className="ac-peek-sec">
        <div className="t-footnote w6 ink-2">مقترحات تناسب تقدمك</div>
        <div className="ac-chain-chips">
          {picks.map((p) => (
            <ChainChip
              key={p}
              code={p}
              onPress={(k) => {
                nav.closeSheet()
                window.setTimeout(() => nav.push('course', { code: k }), 160)
              }}
            />
          ))}
        </div>
        <div className="t-caption ink-3">المقترحات توضيحية بناءً على مقرراتك المكتملة.</div>
      </div>
      <Button
        full
        size="lg"
        variant="tinted"
        onPress={() => {
          nav.closeSheet()
          window.setTimeout(() => document.getElementById('ac-electives')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200)
        }}
      >
        قائمة المقررات الاختيارية ({ELECTIVES.length})
      </Button>
    </div>
  )
}
