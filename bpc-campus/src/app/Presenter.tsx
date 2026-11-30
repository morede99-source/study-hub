import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowCounterClockwise, CaretLeft, CaretRight, Play, Flask, SealCheck, Compass, Monitor, Moon, Sun } from '@phosphor-icons/react'
import { nav, store, useStore, type ThemePref } from './store'
import { BpcLogo } from '@/ui/display'

/* ============================================================================
   Presenter panel — shown beside the phone on large screens. Lets a presenter
   walk university management through the demo journey step by step
   (click a step, or use ← → keys).
   ========================================================================== */

export interface JourneyStep {
  title: string
  hint: string
  run: () => void
}

const ensureIntroDone = () => {
  if (!store.get().introDone) nav.finishIntro()
}

export const JOURNEY: JourneyStep[] = [
  { title: 'افتح التطبيق', hint: 'المقدمة المتحركة: الشعار ثم رسم الحرم الجامعي', run: () => nav.replayIntro() },
  { title: 'الشاشة الرئيسية', hint: '«وش تحتاج اليوم؟» وملخص اليوم', run: () => { ensureIntroDone(); nav.go('home') } },
  { title: 'ابحث عن القاعة 2111', hint: 'البحث الذكي يجد القاعة فوراً', run: () => { ensureIntroDone(); nav.go('home', 'search', { q: '2111' }) } },
  { title: 'مبنى 2 — الدور الأول', hint: 'مخطط الدور مع تحديد القاعة والمسار', run: () => { ensureIntroDone(); nav.go('map', 'room', { code: '2111' }) } },
  { title: 'افتح المساعد الذكي', hint: 'مساعد كليات بريدة', run: () => { ensureIntroDone(); nav.go('assistant') } },
  { title: 'اسأل: وين المالية؟', hint: 'إجابة مباشرة مع الموقع', run: () => { ensureIntroDone(); nav.go('assistant', 'assistant', { ask: 'أبي مكتب المالية', _n: Date.now() }) } },
  { title: 'موقع الإدارة المالية', hint: 'المبنى الرئيسي — الدور الأرضي', run: () => { ensureIntroDone(); nav.go('map', 'place', { id: 'finance' }) } },
  { title: 'مركز الاختبارات', hint: 'الاختبارات القادمة والعد التنازلي', run: () => { ensureIntroDone(); nav.go('exams') } },
  { title: 'الاختبار القادم', hint: 'شبكات الحاسب — المكان والتعليمات والجاهزية', run: () => { ensureIntroDone(); nav.go('exams', 'examDetail', { id: 'net' }) } },
  { title: 'بيئة الاختبار الآمنة', hint: 'محاكاة الوضع المقفل وواجهة الأسئلة', run: () => { ensureIntroDone(); nav.go('exams', 'examDetail', { id: 'net' }); window.setTimeout(() => nav.present('examSession', { id: 'net' }), 480) } },
  { title: 'الخطة الدراسية', hint: 'الفصول والمقررات والتقدم نحو التخرج', run: () => { ensureIntroDone(); nav.go('profile', 'studyPlan') } },
  { title: 'الرسوم الدراسية', hint: 'ملخص الرسوم والأقساط وتعليمات السداد', run: () => { ensureIntroDone(); nav.go('profile', 'finance') } },
  { title: 'خدمات الطلاب', hint: 'الإدارات والتواصل والموقع', run: () => { ensureIntroDone(); nav.go('home', 'services') } },
  { title: 'مزايا إضافية', hint: 'البطاقة الرقمية، المكتبة، الفعاليات…', run: () => { ensureIntroDone(); nav.go('home', 'more') } },
  { title: 'لوحة مراقبة الاختبارات', hint: 'تصور إداري: إيقاف، تمديد، إنهاء', run: () => { ensureIntroDone(); nav.go('exams', 'examAdmin') } },
]

const THEMES: { v: ThemePref; label: string; icon: typeof Sun }[] = [
  { v: 'light', label: 'فاتح', icon: Sun },
  { v: 'dark', label: 'داكن', icon: Moon },
  { v: 'system', label: 'تلقائي', icon: Monitor },
]

export function PresenterPanel({ compact }: { compact?: boolean }) {
  const [step, setStep] = useState(-1)
  const theme = useStore((s) => s.theme)

  const go = (i: number) => {
    const n = Math.max(0, Math.min(JOURNEY.length - 1, i))
    setStep(n)
    JOURNEY[n].run()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      // RTL: ← moves forward, → moves back
      if (e.key === 'ArrowLeft' || e.key === 'PageDown') go(step + 1)
      if (e.key === 'ArrowRight' || e.key === 'PageUp') go(step - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <aside className={['presenter', compact ? 'is-compact' : ''].join(' ')} aria-label="لوحة العرض">
      <div className="pr-brand">
        <BpcLogo height={44} adaptive={false} />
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
        <span className="pr-keys">
          <kbd>→</kbd>
          <kbd>←</kbd>
        </span>
      </div>
      <ol className="pr-steps">
        {JOURNEY.map((s, i) => (
          <li key={i}>
            <button className={['pr-step', i === step ? 'is-current' : '', i < step ? 'is-done' : ''].join(' ')} onClick={() => go(i)}>
              <span className="pr-step-n">{i + 1}</span>
              <span className="grow">
                <span className="pr-step-title">{s.title}</span>
                <span className="pr-step-hint">{s.hint}</span>
              </span>
              {i === step && <motion.span layoutId="pr-cur" className="pr-step-bar" />}
            </button>
          </li>
        ))}
      </ol>
      <div className="pr-nav">
        <button className="pr-btn" onClick={() => go(step - 1)} disabled={step <= 0} aria-label="الخطوة السابقة">
          <CaretRight size={16} weight="bold" />
        </button>
        <button className="pr-btn pr-btn-primary" onClick={() => go(step + 1)}>
          {step < 0 ? <Play size={15} weight="fill" /> : null}
          {step < 0 ? 'ابدأ العرض' : step >= JOURNEY.length - 1 ? 'نهاية الرحلة' : 'الخطوة التالية'}
          {step >= 0 && step < JOURNEY.length - 1 ? <CaretLeft size={15} weight="bold" /> : null}
        </button>
      </div>

      <div className="pr-section-title">المظهر</div>
      <div className="pr-themes">
        {THEMES.map(({ v, label, icon: I }) => (
          <button key={v} className={['pr-theme', theme === v ? 'is-on' : ''].join(' ')} onClick={() => nav.setTheme(v)}>
            <I size={15} weight={theme === v ? 'fill' : 'regular'} />
            {label}
          </button>
        ))}
      </div>
      <div className="pr-actions">
        <button className="pr-link" onClick={() => { setStep(0); nav.replayIntro() }}>
          <Play size={14} weight="fill" /> إعادة عرض المقدمة
        </button>
        <button className="pr-link" onClick={() => { setStep(-1); store.reset() }}>
          <ArrowCounterClockwise size={14} weight="bold" /> إعادة ضبط العرض
        </button>
      </div>

      <div className="pr-section-title">مصدر البيانات</div>
      <ul className="pr-legend">
        <li>
          <span className="prov-tag prov-official"><SealCheck size={12} weight="fill" />رسمي</span>
          منشور على الموقع الرسمي bpc.edu.sa
        </li>
        <li>
          <span className="prov-tag prov-demo"><Flask size={12} weight="fill" />تجريبي</span>
          بيانات توضيحية لأغراض العرض
        </li>
        <li>
          <span className="prov-tag prov-concept"><Compass size={12} weight="fill" />تصوري</span>
          تخطيط المباني والقاعات ليس مخططاً رسمياً
        </li>
      </ul>
    </aside>
  )
}
