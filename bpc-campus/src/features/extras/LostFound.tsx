import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CaretLeft, CheckCircle, ClockCounterClockwise, HandPalm, IdentificationCard, MagnifyingGlass, MapPin, Megaphone, Package, PencilLine, SealCheck, Signature, Sparkle, Tray, XCircle } from '@phosphor-icons/react'
import { nav, setFlag, store, useFlag } from '@/app/store'
import { useParams } from '@/app/route'
import { Badge, Button, Card, Chip, ConceptTag, DemoTag, EmptyState, Field, IconTile, KeyValue, ListGroup, Pressable, Screen, SearchField, SegmentedControl, SectionHeader } from '@/ui'
import { BUILDINGS, buildingByNumber } from '@/data/campus'
import { normalize } from '@/lib/arabic'
import { fmtDayMonth, fmtTime, fmtFull } from '@/lib/time'
import { DEMO_REPORTS, LOST_CATS, REPORT_STEPS, dayAt, daysFrom, daysWord, foundItems, lostCat, makeRef, type FoundItem, type LostCat, type LostReport } from './data'
import { fadeUp } from './parts'

/* ============================================================================
   LOST & FOUND — found items list, my reports, report-lost form.
   All items and reports are DEMO data; the office location is CONCEPT.
   ========================================================================== */

const K_TAB = 'xt.lf.tab'
const K_REPORTS = 'xt.lf.reports'
const K_CLAIMS = 'xt.lf.claims'

const useReports = () => useFlag<LostReport[]>(K_REPORTS, DEMO_REPORTS)
const useClaims = () => useFlag<string[]>(K_CLAIMS, [])
const openFound = (id: string) => nav.openSheet('xFound', { title: 'غرض معثور', id })
const goOffice = () => nav.go('map', 'place', { id: 'lost-found' })

const whenText = (d: Date) => {
  const n = daysFrom(d)
  return `${daysWord(n)} · ${fmtTime(d)}`
}
const placeOf = (n: number) => (n === 0 ? 'خارج المباني' : `مبنى ${n} — ${buildingByNumber(n)?.short ?? ''}`)

/* ------------------------------ How to claim ------------------------------ */
function ClaimSteps({ compact }: { compact?: boolean }) {
  const steps = [
    { icon: IdentificationCard, t: 'أحضر بطاقتك الجامعية', s: 'لإثبات هويتك' },
    { icon: PencilLine, t: 'صِف الغرض', s: 'علامة مميزة أو محتوى' },
    { icon: Signature, t: 'وقّع الاستلام', s: 'لدى موظف المكتب' },
  ]
  return (
    <div className={['xt-claim', compact ? 'is-compact' : ''].join(' ')}>
      {steps.map((st, i) => (
        <div key={i} className="xt-claim-step">
          <span className="xt-claim-n num">{i + 1}</span>
          <st.icon size={20} weight="duotone" />
          <b>{st.t}</b>
          <span>{st.s}</span>
        </div>
      ))}
    </div>
  )
}

/* ============================== Main screen =============================== */
export function LostFoundScreen() {
  const params = useParams<{ tab?: 'found' | 'mine' }>()
  const tab = useFlag<'found' | 'mine'>(K_TAB, params.tab ?? 'found')
  const reports = useReports()
  const claims = useClaims()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<'all' | LostCat>('all')
  const items = useMemo(() => foundItems(), [])
  const active = reports.filter((r) => r.status !== 'returned').length
  useEffect(() => {
    if (params.tab) setFlag(K_TAB, params.tab)
  }, [params.tab])

  const list = useMemo(() => {
    const nq = normalize(q)
    return items.filter((it) => (cat === 'all' || it.cat === cat) && (!nq || normalize(`${it.title} ${it.where} ${lostCat(it.cat).label}`).includes(nq)))
  }, [items, q, cat])

  return (
    <Screen
      title="المفقودات والمعثورات"
      subtitle="ابحث عن غرضك أو أبلغ عن مفقود"
      footer={
        <Button full size="lg" icon={Megaphone} onPress={() => nav.push('xLostReport')}>
          أبلغ عن غرض مفقود
        </Button>
      }
    >
      {/* ------------------------------ office ------------------------------ */}
      <motion.div {...fadeUp(0)}>
        <Card className="xt-lf-office">
          <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <IconTile icon={Package} tone="gold" size={44} />
            <div className="grow">
              <div className="t-headline">مكتب المفقودات والمعثورات</div>
              <div className="t-footnote ink-2">مبنى 1 · الدور الأرضي · مكتب 1009</div>
              <div style={{ marginTop: 6 }}>
                <ConceptTag label="الموقع تصوري" />
              </div>
            </div>
            <Button size="sm" variant="tinted" icon={MapPin} onPress={goOffice}>
              الموقع
            </Button>
          </div>
          <div className="xt-lf-office-sep" />
          <div className="t-footnote w6" style={{ marginBottom: 8 }}>
            طريقة الاستلام
          </div>
          <ClaimSteps compact />
        </Card>
      </motion.div>

      <motion.div {...fadeUp(1)}>
        <SegmentedControl
          options={[
            { value: 'found', label: `المعثورات (${items.length})` },
            { value: 'mine', label: active ? `بلاغاتي (${active})` : 'بلاغاتي' },
          ]}
          value={tab}
          onChange={(v) => setFlag(K_TAB, v)}
        />
      </motion.div>

      <AnimatePresence mode="wait" initial={false}>
        {tab === 'found' ? (
          <motion.div key="found" className="col" style={{ gap: 0 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
            <SearchField value={q} onChange={setQ} placeholder="ابحث: سماعات، مفاتيح، مبنى 2…" />
            <div className="hscroll xt-chips">
              <Chip selected={cat === 'all'} onPress={() => setCat('all')}>
                الكل
              </Chip>
              {LOST_CATS.filter((c) => items.some((i) => i.cat === c.id)).map((c) => (
                <Chip key={c.id} icon={c.icon} selected={cat === c.id} onPress={() => setCat(c.id)}>
                  {c.label}
                </Chip>
              ))}
            </div>
            {list.length ? (
              <ListGroup header="سُلّمت للمكتب خلال الأسبوع" footer="تُحفظ المعثورات في المكتب مدة محددة ثم تُعالج وفق إجراءات الكليات. البيانات تجريبية.">
                {list.map((it, i) => {
                  const c = lostCat(it.cat)
                  const claimed = claims.includes(it.id)
                  return (
                    <motion.div key={it.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
                      <Pressable feedback="none" className="list-row is-pressable xt-lf-row" onPress={() => openFound(it.id)}>
                        <IconTile icon={it.icon} tone={c.tone} size={40} />
                        <div className="list-row-main" style={{ alignItems: 'flex-start' }}>
                          <div className="list-row-text">
                            <div className="list-row-title">{it.title}</div>
                            <div className="list-row-sub">{it.where}</div>
                            <div className="row" style={{ gap: 6, marginTop: 5 }}>
                              <span className="t-caption ink-3">{whenText(it.at)}</span>
                              {claimed ? <Badge tone="teal">طلبت استلامه</Badge> : it.status === 'verifying' ? <Badge tone="orange">قيد التحقق</Badge> : null}
                            </div>
                          </div>
                          <CaretLeft className="list-row-chev" size={15} weight="bold" style={{ alignSelf: 'center' }} />
                        </div>
                      </Pressable>
                    </motion.div>
                  )
                })}
              </ListGroup>
            ) : (
              <Card>
                <EmptyState
                  icon={MagnifyingGlass}
                  title="لم نجد غرضاً مطابقاً"
                  message="أبلغ عن غرضك وسننبهك إذا سُلّم غرض يطابق وصفه."
                  action={
                    <Button size="sm" variant="tinted" icon={Megaphone} onPress={() => nav.push('xLostReport')}>
                      أبلغ عن مفقود
                    </Button>
                  }
                />
              </Card>
            )}
          </motion.div>
        ) : (
          <motion.div key="mine" className="col" style={{ gap: 12 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
            {reports.length === 0 ? (
              <Card>
                <EmptyState icon={Tray} title="لا توجد بلاغات" message="عند الإبلاغ عن غرض مفقود ستتابع حالته هنا." />
              </Card>
            ) : (
              [...reports]
                .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
                .map((r) => <ReportCard key={r.id} r={r} all={reports} />)
            )}
            <div className="row" style={{ justifyContent: 'center' }}>
              <DemoTag label="حالات البلاغات تجريبية" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Screen>
  )
}

/* ------------------------------- Report card ------------------------------ */
function ReportCard({ r, all }: { r: LostReport; all: LostReport[] }) {
  const c = lostCat(r.cat)
  const idx = REPORT_STEPS.findIndex((s) => s.id === r.status)
  const closed = r.status === 'returned'
  const update = (patch: Partial<LostReport>) => setFlag(K_REPORTS, all.map((x) => (x.id === r.id ? { ...x, ...patch } : x)))
  return (
    <Card className={['xt-lf-report', closed ? 'is-closed' : ''].join(' ')}>
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <IconTile icon={c.icon} tone={closed ? 'slate' : c.tone} size={40} />
        <div className="grow">
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div className="t-headline grow">{r.title}</div>
            <span className="t-caption ink-3 num ltr">{r.ref}</span>
          </div>
          <div className="t-footnote ink-2">
            {placeOf(r.building)} · فُقد {daysWord(daysFrom(r.date))}
          </div>
        </div>
      </div>

      <div className="xt-steps" aria-label={`الحالة: ${REPORT_STEPS[idx].label}`}>
        {REPORT_STEPS.map((s, i) => (
          <div key={s.id} className={['xt-step', i <= idx ? 'is-done' : '', i === idx ? 'is-current' : '', s.id === 'match' && i === idx ? 'is-match' : ''].join(' ')}>
            <span className="xt-step-dot">{i < idx || (closed && i === idx) ? <CheckCircle size={14} weight="fill" /> : null}</span>
            <span className="xt-step-label">{s.label}</span>
          </div>
        ))}
      </div>

      {r.status === 'match' && r.matchId && (
        <div className="xt-lf-match">
          <Sparkle size={18} weight="fill" />
          <div className="grow">
            <b>وجدنا غرضاً قد يطابق بلاغك</b>
            <span>راجع الوصف ثم توجّه للمكتب مع بطاقتك.</span>
          </div>
          <Button size="sm" onPress={() => openFound(r.matchId!)}>
            عرض
          </Button>
        </div>
      )}

      {!closed && (
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button
            size="sm"
            variant="gray"
            icon={HandPalm}
            onPress={() =>
              nav.alert({
                title: 'وجدت غرضك؟',
                message: 'سيُغلق البلاغ ويتوقف البحث عنه.',
                actions: [
                  { label: 'تراجع', style: 'cancel' },
                  {
                    label: 'إغلاق البلاغ',
                    style: 'primary',
                    onPress: () => {
                      update({ status: 'returned' })
                      nav.toast({ title: 'أُغلق البلاغ', body: 'سعداء أنك وجدت غرضك.', tone: 'success' })
                    },
                  },
                ],
              })
            }
          >
            وجدته
          </Button>
          <Button size="sm" variant="gray" icon={MapPin} onPress={goOffice}>
            المكتب
          </Button>
          <span className="grow" />
          <span className="t-caption ink-3">{r.contact === 'app' ? 'التنبيه عبر التطبيق' : r.contact === 'email' ? 'عبر البريد الجامعي' : 'عبر الاتصال'}</span>
        </div>
      )}
    </Card>
  )
}

/* =============================== Found sheet ============================== */
export function FoundSheet() {
  const { id } = useParams<{ id: string }>()
  const it: FoundItem | undefined = foundItems().find((x) => x.id === id)
  const claims = useClaims()
  if (!it) return <EmptyState icon={Package} title="الغرض غير موجود" />
  const c = lostCat(it.cat)
  const claimed = claims.includes(it.id)
  const sensitive = it.status === 'verifying'
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 14 }}>
        <IconTile icon={it.icon} tone={c.tone} size={56} />
        <div className="grow">
          <div className="t-headline">{it.title}</div>
          <div className="row" style={{ gap: 6, marginTop: 4 }}>
            <Badge tone={c.tone}>{c.label}</Badge>
            {sensitive ? <Badge tone="orange">قيد التحقق</Badge> : <Badge tone="green">بانتظار صاحبه</Badge>}
          </div>
        </div>
      </div>
      <div className="t-subhead ink-2">{it.detail}</div>
      <Card style={{ boxShadow: 'none', background: 'var(--surface-2)' }}>
        <KeyValue
          rows={[
            { label: 'مكان العثور', value: it.where },
            { label: 'وقت العثور', value: `${fmtFull(it.at)}`, hint: fmtTime(it.at) },
            { label: 'رقم الغرض', value: <span className="num ltr">{it.code}</span> },
          ]}
        />
      </Card>
      <div>
        <div className="t-subhead w6" style={{ marginBottom: 8 }}>
          طريقة الاستلام — مكتب 1009، مبنى 1
        </div>
        <ClaimSteps />
      </div>
      <div className="col" style={{ gap: 8 }}>
        <Button
          full
          size="lg"
          variant={claimed ? 'tinted' : 'filled'}
          icon={claimed ? SealCheck : HandPalm}
          onPress={() => {
            if (claimed) {
              setFlag(K_CLAIMS, claims.filter((x) => x !== it.id))
              nav.toast({ title: 'أُلغي طلب الاستلام', tone: 'info' })
            } else {
              setFlag(K_CLAIMS, [...claims, it.id])
              nav.toast({ title: 'أُبلغ المكتب (تصور)', body: 'احضر مع بطاقتك الجامعية خلال 3 أيام عمل للتحقق والاستلام.', tone: 'success' })
            }
          }}
        >
          {claimed ? 'طلبت استلامه — إلغاء الطلب' : 'هذا الغرض لي'}
        </Button>
        <Button
          full
          variant="gray"
          icon={MapPin}
          onPress={() => {
            nav.closeSheet()
            goOffice()
          }}
        >
          موقع مكتب المفقودات
        </Button>
      </div>
      {sensitive && (
        <div className="t-caption ink-3" style={{ textAlign: 'center' }}>
          لا تُعرض بيانات البطاقات والوثائق حفاظاً على الخصوصية؛ يطابقها المكتب مع هوية صاحبها.
        </div>
      )}
      <div className="row" style={{ justifyContent: 'center', gap: 6 }}>
        <DemoTag />
        <ConceptTag label="موقع المكتب تصوري" />
      </div>
    </div>
  )
}

/* ============================ Report-lost form ============================ */
const BLDG_SHORT: Record<number, string> = {
  1: 'الإدارة',
  2: 'الهندسة',
  3: 'الصيدلة والأسنان',
  4: 'العلوم الطبية',
  5: 'الإدارية والإنسانية',
  6: 'المكتبة',
  7: 'الخدمات الطلابية',
  8: 'عيادات الأسنان',
}

const DATE_OPTS = [
  { value: '0', label: 'اليوم' },
  { value: '1', label: 'أمس' },
  { value: '2', label: 'قبل يومين' },
  { value: '5', label: 'أقدم' },
]

export function LostReportScreen() {
  const reports = useReports()
  const [cat, setCat] = useState<LostCat | null>(null)
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [bNum, setBNum] = useState<number | null>(null)
  const [date, setDate] = useState('0')
  const [contact, setContact] = useState<'app' | 'email' | 'call'>('app')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<LostReport | null>(null)

  const missing = !cat ? 'اختر نوع الغرض' : title.trim().length < 3 ? 'اكتب اسم الغرض' : bNum === null ? 'حدد آخر مكان رأيته فيه' : ''

  const submit = () => {
    if (missing || !cat || bNum === null) return
    setSending(true)
    window.setTimeout(() => {
      const items = foundItems()
      const match = items.find((i) => i.cat === cat && (i.building === bNum || bNum === 0)) ?? null
      const r: LostReport = {
        id: `r-${Date.now()}`,
        ref: makeRef('LF'),
        cat,
        title: title.trim(),
        description: desc.trim(),
        building: bNum,
        date: dayAt(-Number(date)),
        contact,
        status: match ? 'match' : 'received',
        createdAt: new Date(),
        matchId: match?.id,
      }
      setFlag(K_REPORTS, [r, ...reports])
      setSending(false)
      setDone(r)
    }, 900)
  }

  if (done) return <ReportDone r={done} />

  return (
    <Screen
      title="الإبلاغ عن مفقود"
      footer={
        <div className="col" style={{ gap: 6 }}>
          <Button full size="lg" icon={Megaphone} disabled={!!missing} loading={sending} onPress={submit}>
            إرسال البلاغ
          </Button>
          <div className="t-caption ink-3" style={{ textAlign: 'center', minHeight: 17 }}>
            {missing || 'سنطابق بلاغك مع المعثورات وننبهك فوراً'}
          </div>
        </div>
      }
    >
      <Card className="col" style={{ gap: 12 }}>
        <span className="field-label">نوع الغرض</span>
        <div className="xt-lf-cats">
          {LOST_CATS.map((c) => (
            <Pressable key={c.id} feedback="scale" className={['xt-lf-cat', cat === c.id ? 'is-active' : ''].join(' ')} onPress={() => setCat(c.id)} aria-pressed={cat === c.id}>
              <c.icon size={22} weight={cat === c.id ? 'fill' : 'duotone'} />
              <span>{c.label}</span>
            </Pressable>
          ))}
        </div>
      </Card>

      <Card className="col" style={{ gap: 14 }}>
        <Field label="اسم الغرض">
          <input className="input" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: سماعات لاسلكية بيضاء" />
        </Field>
        <Field label="الوصف (اختياري)" hint={<span className="num">{desc.length} / 400</span>}>
          <textarea className="textarea" style={{ minHeight: 90 }} value={desc} maxLength={400} onChange={(e) => setDesc(e.target.value)} placeholder="اللون، العلامة التجارية، علامة مميزة، ماذا كان بداخله…" />
        </Field>
      </Card>

      <section>
        <SectionHeader title="آخر مكان رأيته فيه" />
        <div className="xt-lf-bldgs">
          {BUILDINGS.map((b) => (
            <Pressable key={b.id} feedback="scale" className={['xt-lf-bldg', bNum === b.number ? 'is-active' : ''].join(' ')} onPress={() => setBNum(b.number)} aria-pressed={bNum === b.number}>
              <b className="num">{b.number}</b>
              <span>{BLDG_SHORT[b.number] ?? b.short}</span>
            </Pressable>
          ))}
          <Pressable feedback="scale" className={['xt-lf-bldg', bNum === 0 ? 'is-active' : ''].join(' ')} onPress={() => setBNum(0)} aria-pressed={bNum === 0}>
            <b>
              <MapPin size={16} weight="bold" />
            </b>
            <span>خارج المباني</span>
          </Pressable>
        </div>
        <div style={{ marginTop: 8 }}>
          <ConceptTag label="أرقام المباني وفق المخطط التصوري" />
        </div>
      </section>

      <Card className="col" style={{ gap: 14 }}>
        <div className="field">
          <span className="field-label">متى فقدته؟</span>
          <SegmentedControl size="sm" options={DATE_OPTS} value={date} onChange={setDate} />
          <span className="field-hint">{fmtFull(dayAt(-Number(date)))}{date === '5' ? ' أو قبل ذلك' : ''}</span>
        </div>
        <div className="field">
          <span className="field-label">كيف نتواصل معك؟</span>
          <SegmentedControl
            size="sm"
            options={[
              { value: 'app', label: 'التطبيق' },
              { value: 'email', label: 'البريد الجامعي' },
              { value: 'call', label: 'اتصال' },
            ]}
            value={contact}
            onChange={setContact}
          />
        </div>
      </Card>
      <div className="row" style={{ justifyContent: 'center' }}>
        <DemoTag label="نموذج تصوري — لا يُرسل البلاغ لأي جهة" />
      </div>
    </Screen>
  )
}

function ReportDone({ r }: { r: LostReport }) {
  const c = lostCat(r.cat)
  const match = r.matchId ? foundItems().find((i) => i.id === r.matchId) : null
  return (
    <Screen title="تم استلام البلاغ" compact>
      <div className="xt-done">
        <motion.span className="xt-done-icon" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }}>
          <CheckCircle size={58} weight="fill" />
        </motion.span>
        <div className="t-title2">تم استلام بلاغك</div>
        <div className="t-subhead ink-2" style={{ maxWidth: 290 }}>
          سنطابق وصفك مع ما يُسلَّم لمكتب المفقودات ونبلغك {r.contact === 'app' ? 'عبر التطبيق' : r.contact === 'email' ? 'عبر بريدك الجامعي' : 'باتصال هاتفي'}.
        </div>
        <div className="xt-ref">
          <span>رقم البلاغ</span>
          <b className="num ltr">{r.ref}</b>
        </div>
      </div>

      <Card>
        <KeyValue
          rows={[
            { label: 'الغرض', value: r.title, hint: c.label },
            { label: 'آخر مكان', value: placeOf(r.building) },
            { label: 'تاريخ الفقد', value: fmtDayMonth(r.date) },
          ]}
        />
      </Card>

      {match && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <Card className="xt-lf-match is-card" onPress={() => openFound(match.id)}>
            <Sparkle size={20} weight="fill" />
            <div className="grow">
              <b>تطابق محتمل: {match.title}</b>
              <span>{match.where} · {daysWord(daysFrom(match.at))}</span>
            </div>
            <Badge tone="gold">عرض</Badge>
          </Card>
        </motion.div>
      )}

      <div className="col" style={{ gap: 10 }}>
        <Button
          full
          size="lg"
          icon={ClockCounterClockwise}
          onPress={() => {
            setFlag(K_TAB, 'mine')
            const st = store.get()
            const stack = st.stacks[st.activeTab]
            if (stack[stack.length - 2]?.name === 'lostFound') nav.pop()
            else nav.replace('lostFound', { tab: 'mine' })
          }}
        >
          متابعة بلاغاتي
        </Button>
        <Button full variant="gray" icon={MapPin} onPress={goOffice}>
          موقع مكتب المفقودات
        </Button>
        <Button full variant="plain" icon={XCircle} onPress={() => nav.pop()}>
          إغلاق
        </Button>
      </div>
    </Screen>
  )
}
