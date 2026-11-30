import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ArrowCounterClockwise, CaretLeft, CaretRight, Play, Flask, SealCheck, Compass, Monitor, Moon, Sun, Clock } from '@phosphor-icons/react'
import { initialExam, nav, store, useStore, type ThemePref } from './store'
import { BpcLogo } from '@/ui/display'
import { demoClock } from '@/lib/demoClock'

/* ============================================================================
   Presenter panel — shown beside the phone on large screens. Lets a presenter
   walk university management through the demo journey step by step
   (click a step, ← → arrow keys, or a presentation clicker: PageDown/PageUp).
   ========================================================================== */

export interface JourneyStep {
  title: string
  hint: string
  run: () => void
}

const ensureIntroDone = () => {
  if (!store.get().introDone) nav.finishIntro()
}

/** Pending delayed action of the current step (cleared when another step starts — avoids races on fast clicks). */
let pendingTimer: number | undefined
const later = (fn: () => void, ms: number) => {
  window.clearTimeout(pendingTimer)
  pendingTimer = window.setTimeout(fn, ms)
}

export const JOURNEY: JourneyStep[] = [
  { title: 'افتح التطبيق', hint: 'المقدمة المتحركة: الشعار ثم رسم الحرم الجامعي', run: () => nav.replayIntro() },
  { title: 'الشاشة الرئيسية', hint: '«وش تحتاج اليوم؟» وملخص اليوم', run: () => { ensureIntroDone(); nav.go('home') } },
  { title: 'ابحث عن القاعة 2111', hint: 'البحث الذكي يجد القاعة فوراً', run: () => { ensureIntroDone(); nav.go('home', 'search', { q: '2111' }) } },
  { title: 'مبنى 2 — الدور الأول', hint: 'مخطط الدور مع تحديد القاعة والمسار', run: () => { ensureIntroDone(); nav.go('map', 'room', { code: '2111', focus: 'plan' }) } },
  { title: 'افتح المساعد الذكي', hint: 'مساعد كليات بريدة', run: () => { ensureIntroDone(); nav.go('assistant', 'assistant', { fresh: Date.now() }) } },
  { title: 'اسأل: وين المالية؟', hint: 'إجابة مباشرة مع الموقع', run: () => { ensureIntroDone(); nav.go('assistant', 'assistant', { ask: 'وين المالية؟', _n: Date.now() }) } },
  { title: 'موقع الإدارة المالية', hint: 'المبنى الرئيسي — الدور الأرضي', run: () => { ensureIntroDone(); nav.go('map', 'place', { id: 'finance' }) } },
  { title: 'مركز الاختبارات', hint: 'الاختبارات القادمة والعد التنازلي', run: () => { ensureIntroDone(); nav.go('exams') } },
  { title: 'الاختبار القادم', hint: 'شبكات الحاسب — المكان والتعليمات والجاهزية', run: () => { ensureIntroDone(); nav.go('exams', 'examDetail', { id: 'net' }) } },
  {
    title: 'بيئة الاختبار الآمنة',
    hint: 'محاكاة الوضع المقفل وواجهة الأسئلة',
    run: () => {
      ensureIntroDone()
      const ex = store.get().exam
      // a previous rehearsal may have submitted/ended the exam: start fresh for the demo
      if (ex.status === 'submitted' || ex.status === 'ended') store.set({ exam: initialExam() })
      nav.go('exams', 'examDetail', { id: 'net' })
      later(() => nav.present('examSession', { id: 'net', demo: true }), 420)
    },
  },
  { title: 'الخطة الدراسية', hint: 'الفصول والمقررات والتقدم نحو التخرج', run: () => { ensureIntroDone(); nav.go('profile', 'studyPlan') } },
  { title: 'الرسوم الدراسية', hint: 'ملخص الرسوم والأقساط وتعليمات السداد', run: () => { ensureIntroDone(); nav.go('profile', 'finance') } },
  { title: 'خدمات الطلاب', hint: 'الإدارات والتواصل والموقع', run: () => { ensureIntroDone(); nav.go('home', 'services') } },
  { title: 'مزايا إضافية', hint: 'كل الخدمات، ثم البطاقة الجامعية الرقمية', run: () => { ensureIntroDone(); nav.go('home', 'more'); later(() => nav.present('digitalId'), 1600) } },
  { title: 'لوحة مراقبة الاختبارات', hint: 'تصور إداري: إيقاف، تمديد، إنهاء', run: () => { ensureIntroDone(); nav.go('exams', 'examAdmin', { live: true }) } },
]

export function goToStep(i: number) {
  const n = Math.max(0, Math.min(JOURNEY.length - 1, i))
  window.clearTimeout(pendingTimer)
  store.set({ presenterStep: n })
  JOURNEY[n].run()
}

/* ---------------------- keyboard / clicker (always on) -------------------- */
let lastUserInputAt = 0
/** Registered by App in framed mode, independent of the panel being visible. */
export function usePresenterKeys(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const isField = (el: Element | null) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || (el as HTMLElement).isContentEditable)
    const onPointer = (e: PointerEvent) => {
      if (isField(e.target as Element)) lastUserInputAt = Date.now()
    }
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as Element
      if (isField(target) && e.key.length === 1) lastUserInputAt = Date.now()
      const step = store.get().presenterStep
      const fwd = e.key === 'PageDown' || e.key === 'ArrowLeft'
      const back = e.key === 'PageUp' || e.key === 'ArrowRight'
      if (!fwd && !back) return
      // arrows inside a field the presenter is actually typing in keep moving the caret
      const arrow = e.key.startsWith('Arrow')
      if (arrow && isField(document.activeElement) && Date.now() - lastUserInputAt < 15000) return
      e.preventDefault()
      ;(document.activeElement as HTMLElement | null)?.blur?.()
      if (fwd) {
        if (step < JOURNEY.length - 1) goToStep(step + 1)
      } else if (step > 0) goToStep(step - 1)
    }
    window.addEventListener('pointerdown', onPointer, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [enabled])
}

const THEMES: { v: ThemePref; label: string; icon: typeof Sun }[] = [
  { v: 'light', label: 'فاتح', icon: Sun },
  { v: 'dark', label: 'داكن', icon: Moon },
  { v: 'system', label: 'تلقائي', icon: Monitor },
]

export function PresenterPanel() {
  const step = useStore((s) => s.presenterStep)
  const theme = useStore((s) => s.theme)
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-step="${step}"]`)
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [step])

  const last = step >= JOURNEY.length - 1
  return (
    <aside className="presenter" aria-label="لوحة العرض">
      <div className="pr-head">
        <div className="pr-brand">
          <BpcLogo height={40} adaptive={false} />
          <div>
            <div className="pr-name en">BPC CAMPUS</div>
            <div className="pr-sub">كليات بريدة | مرافقك الجامعي</div>
          </div>
        </div>
        <p className="pr-tagline">كل ما تحتاجه في رحلتك الجامعية، في مكان واحد.</p>
        <div className="pr-proto">
          <span className="pr-proto-dot" />
          تصور أولي تفاعلي · Prototype — واجهة أمامية فقط، لا تتصل بأنظمة الكليات
        </div>
        <div className="pr-section-title row between">
          <span>رحلة العرض</span>
          <span className="pr-keys" title="الأسهم أو جهاز التحكم بالعرض">
            <kbd>→</kbd>
            <kbd>←</kbd>
          </span>
        </div>
      </div>

      <ol className="pr-steps" ref={listRef}>
        {JOURNEY.map((s, i) => (
          <li key={i} data-step={i}>
            <button className={['pr-step', i === step ? 'is-current' : '', i < step ? 'is-done' : ''].join(' ')} onClick={() => goToStep(i)} aria-current={i === step ? 'step' : undefined}>
              <span className="pr-step-n">{i + 1}</span>
              <span className="grow">
                <span className="pr-step-title">{s.title}</span>
                {i === step && <span className="pr-step-hint">{s.hint}</span>}
              </span>
              {i === step && <motion.span layoutId="pr-cur" className="pr-step-bar" />}
            </button>
          </li>
        ))}
      </ol>

      <div className="pr-foot">
        <div className="pr-nav">
          <button className="pr-btn" onClick={() => goToStep(step - 1)} disabled={step <= 0} aria-label="الخطوة السابقة">
            <CaretRight size={16} weight="bold" />
          </button>
          <button className="pr-btn pr-btn-primary" onClick={() => goToStep(step + 1)} disabled={last}>
            {step < 0 ? <Play size={15} weight="fill" /> : null}
            {step < 0 ? 'ابدأ العرض' : last ? 'اكتملت رحلة العرض' : 'الخطوة التالية'}
            {step >= 0 && !last ? <CaretLeft size={15} weight="bold" /> : null}
          </button>
        </div>
        <div className="pr-row">
          <div className="pr-themes" role="group" aria-label="المظهر">
            {THEMES.map(({ v, label, icon: I }) => (
              <button key={v} className={['pr-theme', theme === v ? 'is-on' : ''].join(' ')} onClick={() => nav.setTheme(v)} aria-pressed={theme === v}>
                <I size={14} weight={theme === v ? 'fill' : 'regular'} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <button className={['pr-clock', demoClock.enabled ? 'is-on' : ''].join(' ')} onClick={() => demoClock.set(!demoClock.enabled)} title="يعيد تحميل العرض">
          <Clock size={14} weight={demoClock.enabled ? 'fill' : 'regular'} />
          <span className="grow">{demoClock.enabled ? 'ساعة العرض: صباح يوم دراسي' : 'ساعة العرض: الوقت الفعلي'}</span>
          <span className="pr-clock-switch">{demoClock.enabled ? 'تبديل للوقت الفعلي' : 'تبديل لصباح دراسي'}</span>
        </button>
        <div className="pr-actions">
          <button className="pr-link" onClick={() => goToStep(0)}>
            <Play size={13} weight="fill" /> إعادة عرض المقدمة
          </button>
          <button
            className="pr-link"
            onClick={() => {
              window.clearTimeout(pendingTimer)
              store.reset()
            }}
          >
            <ArrowCounterClockwise size={13} weight="bold" /> إعادة ضبط العرض
          </button>
        </div>
        <ul className="pr-legend">
          <li>
            <span className="prov-tag prov-official"><SealCheck size={12} weight="fill" />رسمي</span>
            منشور على bpc.edu.sa
          </li>
          <li>
            <span className="prov-tag prov-demo"><Flask size={12} weight="fill" />تجريبي</span>
            بيانات توضيحية للعرض
          </li>
          <li>
            <span className="prov-tag prov-concept"><Compass size={12} weight="fill" />تصوري</span>
            تخطيط المباني والقاعات
          </li>
        </ul>
      </div>
    </aside>
  )
}
