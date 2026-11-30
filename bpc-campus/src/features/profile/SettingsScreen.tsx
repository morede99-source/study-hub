import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowCounterClockwise,
  Bell,
  Clock,
  SunHorizon,
  ChalkboardTeacher,
  Check,
  CircleHalf,
  Confetti,
  Exam,
  Globe,
  Headset,
  Moon,
  PersonSimpleWalk,
  PlayCircle,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  TextAa,
  Wallet,
  Wheelchair,
  Sparkle,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, setFlag, store, useFlag, useStore, type ThemePref } from '@/app/store'
import { Badge, BpcLogo, ConceptTag, IconTile, ListGroup, ListRow, Screen, SegmentedControl, Toggle, useNow } from '@/ui'
import { demoClock } from '@/lib/demoClock'
import { fmtTime, fmtWeekday } from '@/lib/time'
import { APP_NAME, APP_VERSION, LARGE_TEXT_FLAG, setNotifPref, useNotifPrefs, type NotifKey } from './shared'

const fade = (i: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, delay: Math.min(i, 10) * 0.035, ease: [0.22, 1, 0.36, 1] as const },
})

const NOTIFS: { key: NotifKey; title: string; sub: string; icon: Icon; tone: 'red' | 'teal' | 'gold' | 'green' | 'indigo' | 'blue' }[] = [
  { key: 'exams', title: 'تذكيرات الاختبارات', sub: 'قبل الاختبار بيوم وبساعة، وتغيير القاعة', icon: Exam, tone: 'red' },
  { key: 'classes', title: 'المحاضرات والجدول', sub: 'تغيير القاعات وإلغاء المحاضرات', icon: ChalkboardTeacher, tone: 'teal' },
  { key: 'fees', title: 'مواعيد الأقساط', sub: 'قبل الاستحقاق بـ 7 أيام وعند اعتماد الإيصال', icon: Wallet, tone: 'gold' },
  { key: 'services', title: 'الطلبات والبلاغات', sub: 'تحديثات حالة الشكاوى والمواعيد', icon: Headset, tone: 'green' },
  { key: 'events', title: 'الفعاليات والأنشطة', sub: 'الفعاليات الجديدة في الحرم', icon: Confetti, tone: 'indigo' },
  { key: 'digest', title: 'ملخص الصباح', sub: 'يومك الدراسي في إشعار واحد 7:00 ص', icon: Sun, tone: 'blue' },
]

function useMedia(q: string) {
  const [on, setOn] = useState(() => (typeof window !== 'undefined' ? !!window.matchMedia?.(q).matches : false))
  useEffect(() => {
    const m = window.matchMedia?.(q)
    if (!m) return
    const fn = () => setOn(m.matches)
    m.addEventListener?.('change', fn)
    return () => m.removeEventListener?.('change', fn)
  }, [])
  return on
}

export function SettingsScreen() {
  const theme = useStore((s) => s.theme)
  const prefs = useNotifPrefs()
  const largeText = useFlag<boolean>(LARGE_TEXT_FLAG, false)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const sysDark = useMedia('(prefers-color-scheme: dark)')
  const effective = theme === 'system' ? (sysDark ? 'dark' : 'light') : theme
  const allOff = Object.values(prefs).every((v) => !v)

  const themeHint: Record<ThemePref, string> = {
    system: 'يتبع إعداد المظهر في الجهاز تلقائياً.',
    light: 'المظهر الفاتح دائماً.',
    dark: 'المظهر الداكن دائماً — مريح للعين ليلاً.',
  }

  const now = useNow(30000)
  const clock: 'demo' | 'real' = demoClock.enabled ? 'demo' : 'real'
  const switchClock = (v: 'demo' | 'real') => {
    if (v === clock) return
    nav.alert({
      title: v === 'demo' ? 'التبديل إلى صباح يوم دراسي؟' : 'التبديل إلى الوقت الفعلي؟',
      message:
        v === 'demo'
          ? 'يبدأ التطبيق من 8:40 ص في يوم دراسي ثم يتقدم الوقت طبيعياً. سيُعاد تحميل التطبيق.'
          : 'يتبع التطبيق ساعة جهازك، فقد يختلف المحتوى مساءً وفي عطلة نهاية الأسبوع. سيُعاد تحميل التطبيق.',
      actions: [
        { label: 'إلغاء', style: 'cancel' },
        { label: 'تبديل', style: 'primary', onPress: () => demoClock.set(v === 'demo') },
      ],
    })
  }

  const reset = () =>
    nav.alert({
      title: 'إعادة ضبط بيانات العرض؟',
      message: 'ستُمسح جميع البيانات التجريبية التي أُدخلت أثناء العرض: إثباتات السداد، البلاغات، المواعيد، حالة الاختبار وتفضيلات الإشعارات. يبقى المظهر كما هو.',
      actions: [
        { label: 'إلغاء', style: 'cancel' },
        {
          label: 'إعادة الضبط',
          style: 'destructive',
          onPress: () => {
            store.reset()
            nav.toast({ title: 'أُعيد ضبط بيانات العرض', body: 'عاد التطبيق إلى حالته الأولى.', tone: 'success' })
          },
        },
      ],
    })

  return (
    <Screen title="الإعدادات">
      {/* ------------------------------ Appearance ----------------------------- */}
      <motion.div {...fade(0)}>
        <ListGroup header="المظهر" footer={themeHint[theme]}>
          <div className="pf-appearance">
            <div className="pf-theme-previews" aria-hidden>
              {(['light', 'dark'] as const).map((t) => (
                <button key={t} tabIndex={-1} className={['pf-theme-thumb', `is-${t}`, effective === t ? 'is-on' : ''].join(' ')} onClick={() => nav.setTheme(t)}>
                  <span className="pf-theme-mock">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="pf-theme-cap">{t === 'light' ? 'فاتح' : 'داكن'}</span>
                  <span className="pf-theme-radio">{effective === t && <Check size={12} weight="bold" />}</span>
                </button>
              ))}
            </div>
            <SegmentedControl<ThemePref>
              value={theme}
              onChange={(v) => nav.setTheme(v)}
              options={[
                { value: 'system', label: <span className="pf-seg"><CircleHalf size={15} weight="fill" /> تلقائي</span> },
                { value: 'light', label: <span className="pf-seg"><Sun size={15} weight="fill" /> فاتح</span> },
                { value: 'dark', label: <span className="pf-seg"><Moon size={15} weight="fill" /> داكن</span> },
              ]}
            />
          </div>
        </ListGroup>
      </motion.div>

      {/* ----------------------------- Notifications --------------------------- */}
      <motion.div {...fade(1)}>
        <ListGroup header="الإشعارات" footer={allOff ? 'أوقفت جميع الإشعارات — قد تفوتك تذكيرات الاختبارات ومواعيد الأقساط.' : 'الإشعارات في النموذج الأولي تظهر داخل التطبيق فقط.'}>
          {NOTIFS.map((n) => (
            <ListRow key={n.key} icon={n.icon} tone={n.tone} title={n.title} subtitle={n.sub} accessory={<Toggle checked={!!prefs[n.key]} onChange={(v) => setNotifPref(n.key, v)} label={n.title} />} />
          ))}
          <ListRow icon={Bell} tone="slate" title="سجل الإشعارات" onPress={() => nav.push('notifications')} />
        </ListGroup>
      </motion.div>

      {/* ------------------------------- Language ------------------------------ */}
      <motion.div {...fade(2)}>
        <ListGroup header="اللغة">
          <ListRow leading={<IconTile icon={Globe} tone="blue" size={30} />} title="العربية" subtitle="لغة الواجهة الحالية" accessory={<Check size={19} weight="bold" className="c-tint" />} />
          <ListRow
            leading={<IconTile icon={Globe} tone="slate" size={30} />}
            title={<span className="en">English</span>}
            subtitle="الواجهة الإنجليزية"
            accessory={<Badge tone="slate">قريباً</Badge>}
            chevron={false}
            onPress={() => nav.toast({ title: 'الواجهة الإنجليزية قريباً', body: 'التطبيق مصمم ليدعم العربية والإنجليزية؛ النسخة الإنجليزية ضمن المرحلة القادمة.', tone: 'info' })}
          />
        </ListGroup>
      </motion.div>

      {/* ---------------------------- Accessibility ---------------------------- */}
      <motion.div {...fade(3)}>
        <ListGroup
          header="إمكانية الوصول"
          footer={
            <span>
              <ConceptTag label="تصوري" /> في التطبيق الفعلي يتبع حجم النص إعداد «حجم النص الديناميكي» في نظام <bdi className="en">iOS</bdi>
            </span>
          }
        >
          <ListRow icon={TextAa} tone="indigo" title="نص أكبر" subtitle="تكبير النصوص لسهولة القراءة" accessory={<Toggle checked={largeText} onChange={(v) => setFlag(LARGE_TEXT_FLAG, v)} label="نص أكبر" />} />
          <div className={['pf-text-preview', largeText ? 'is-large' : ''].join(' ')} aria-live="polite">
            <span className="pf-text-preview-k">معاينة</span>
            <span className="pf-text-preview-t">اختبار شبكات الحاسب اليوم في القاعة 2111 — مبنى 2، الدور الأول.</span>
          </div>
          <ListRow icon={PersonSimpleWalk} tone="teal" title="تقليل الحركة" subtitle="يتبع إعداد الجهاز" value={reduced ? 'مفعّل' : 'غير مفعّل'} chevron={false} />
          <ListRow icon={Wheelchair} tone="blue" title="المسارات الميسّرة" subtitle="مسارات بالمصاعد والمنحدرات في الخريطة" onPress={() => nav.go('map', 'accessibility')} />
        </ListGroup>
      </motion.div>

      {/* --------------------------------- Privacy ----------------------------- */}
      <motion.div {...fade(4)}>
        <ListGroup header="الخصوصية" footer="لا يجمع هذا النموذج أي بيانات ولا يرسلها لأي خادم؛ كل ما تُدخله يبقى على هذا الجهاز وينتهي بإعادة الضبط.">
          <ListRow
            icon={ShieldCheck}
            tone="green"
            title="البيانات والخصوصية"
            subtitle="كيف سيتعامل التطبيق الفعلي مع بياناتك"
            onPress={() =>
              nav.alert({
                title: 'البيانات والخصوصية',
                message: 'في الإصدار الفعلي: تُجلب بيانات الطالب من أنظمة الكليات عبر اتصال آمن، ولا تُشارك مع أي طرف ثالث، وتُطبَّق متطلبات نظام حماية البيانات الشخصية في المملكة. في هذا النموذج: البيانات تجريبية ومحلية فقط.',
                actions: [{ label: 'حسناً', style: 'cancel' }],
              })
            }
          />
          <ListRow
            icon={SlidersHorizontal}
            tone="slate"
            title="الأذونات"
            subtitle="الموقع، الكاميرا، الإشعارات"
            onPress={() =>
              nav.alert({
                title: 'الأذونات (تصوري)',
                message: 'الموقع: للملاحة داخل الحرم فقط أثناء الاستخدام.\nالكاميرا: لتصوير إيصال السداد.\nالإشعارات: للتذكيرات التي تختارها.\nلا يطلب النموذج الأولي أياً منها فعلياً.',
                actions: [{ label: 'حسناً', style: 'cancel' }],
              })
            }
          />
        </ListGroup>
      </motion.div>

      {/* ------------------------------ Demo clock ----------------------------- */}
      <motion.div {...fade(5)}>
        <ListGroup
          header="ساعة العرض"
          footer={clock === 'demo' ? 'يعرض التطبيق صباح يوم دراسي (من 8:40 ص) أياً كان وقت التقديم، ليظهر يوم الطالب كما في العرض.' : 'يتبع التطبيق ساعة جهازك الفعلية — قد تختلف المحاضرات والتحية مساءً وفي عطلة نهاية الأسبوع.'}
        >
          <div className="pf-clock">
            <SegmentedControl<'demo' | 'real'>
              value={clock}
              onChange={switchClock}
              options={[
                { value: 'demo', label: <span className="pf-seg"><SunHorizon size={15} weight="fill" /> صباح يوم دراسي</span> },
                { value: 'real', label: <span className="pf-seg"><Clock size={15} weight="fill" /> الوقت الفعلي</span> },
              ]}
            />
            <div className="pf-clock-now">
              <Clock size={14} weight="bold" />
              الوقت في التطبيق الآن: <b>{fmtWeekday(now)} · <span className="num">{fmtTime(now)}</span></b>
            </div>
          </div>
        </ListGroup>
      </motion.div>

      {/* ------------------------------ Presentation --------------------------- */}
      <motion.div {...fade(6)}>
        <ListGroup header="العرض التقديمي" footer="إعادة الضبط تمسح البيانات التجريبية التي أُدخلت أثناء العرض فقط.">
          <ListRow icon={PlayCircle} tone="gold" title="إعادة عرض المقدمة" subtitle="شاشات الترحيب بالتطبيق" onPress={() => nav.replayIntro()} />
          <ListRow icon={Sparkle} tone="indigo" title="جولة العرض المقترحة" subtitle="ابدأ من الرئيسية" onPress={() => nav.go('home')} />
          <ListRow icon={ArrowCounterClockwise} tone="red" title={<span className="c-red">إعادة ضبط بيانات العرض</span>} onPress={reset} chevron={false} />
        </ListGroup>
      </motion.div>

      <div className="pf-foot">
        <BpcLogo height={24} />
        <span className="en">{APP_NAME}</span>
        <span>{APP_VERSION}</span>
        <span className="pf-foot-link">
          <button onClick={() => nav.push('about')}>عن التطبيق</button>
        </span>
      </div>
    </Screen>
  )
}
