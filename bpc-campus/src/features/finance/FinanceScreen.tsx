import { motion } from 'framer-motion'
import {
  Bank,
  CalendarCheck,
  ChatCircleText,
  CheckCircle,
  Envelope,
  FileArrowDown,
  HourglassMedium,
  LockKey,
  LockKeyOpen,
  MapPin,
  Paperclip,
  Question,
  Receipt,
  SealCheck,
  Sparkle,
  Warning,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { fmtDayMonth, fmtFull, fmtWeekday } from '@/lib/time'
import { Badge, BpcLogo, Button, Card, DemoTag, IconTile, KeyValue, ListGroup, ListRow, OfficialTag, Pass, Pressable, Ring, Screen, SectionHeader, Skeleton } from '@/ui'
import { plural } from '@/lib/arabic'
import { useFirstOpenLoading } from '@/features/home/shared'
import {
  FEE,
  FIN_CONTACTS,
  FIN_SRC,
  RULE_GRANT,
  RULE_INSTALLMENTS,
  daysUnit,
  daysUntil,
  fmtAmount,
  useFinance,
  useProofs,
  type InstallmentState,
} from './data'
import { Amount, PassTag, STATUS_META, SourceLine, fadeUp, openSource } from './parts'

const openReceipt = (i: InstallmentState) => nav.openSheet('finReceipt', { title: `إيصال ${i.title}`, id: i.id })
const openProof = (id: string) => nav.openSheet('finProof', { title: 'تتبع إثبات السداد', id })

export function FinanceScreen() {
  const fin = useFinance()
  const proofs = useProofs()
  const loading = useFirstOpenLoading('finance')
  const next = fin.next
  const pctLabel = `${Math.round(fin.pct * 100)}%`

  const actions: { id: string; label: string; icon: Icon; run: () => void }[] = [
    { id: 'pay', label: 'طريقة السداد', icon: Bank, run: () => nav.push('payment') },
    { id: 'proof', label: 'إرفاق إثبات', icon: Paperclip, run: () => nav.push('paymentProof', next && next.status !== 'review' ? { installment: next.id } : {}) },
    { id: 'cashier', label: 'موقع الصندوق', icon: MapPin, run: () => nav.go('map', 'place', { id: 'finance-cashier' }) },
    { id: 'dept', label: 'الإدارة المالية', icon: ChatCircleText, run: () => nav.push('department', { id: 'finance' }) },
  ]

  if (loading)
    return (
      <Screen title="الرسوم الدراسية" subtitle={`الفصل الدراسي الأول ${FEE.year} · ${FEE.program}`}>
        <FinanceSkeleton />
      </Screen>
    )

  return (
    <Screen title="الرسوم الدراسية" subtitle={`الفصل الدراسي الأول ${FEE.year} · ${FEE.program}`}>
      {/* ------------------------------ Hero pass ------------------------------ */}
      <motion.div {...fadeUp(0)}>
        <Pass tone="blue" className="fin-pass" arc={false}>
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div className="col" style={{ gap: 0 }}>
              <span className="fin-pass-eyebrow">{fin.settled ? 'رسوم الفصل' : 'المتبقي عليك'}</span>
              {fin.settled ? (
                <span className="fin-pass-big is-text">مسددة بالكامل</span>
              ) : (
                <span className="fin-pass-big">
                  <span className="num">{fmtAmount(fin.remaining)}</span>
                  <small>ر.س</small>
                </span>
              )}
              <span className="muted t-footnote">{fin.settled ? `سُدِّد ${fmtAmount(FEE.after)} ر.س — كامل المستحق بعد المنحة` : `من أصل ${fmtAmount(FEE.after)} ر.س بعد المنحة الجزئية`}</span>
            </div>
            <BpcLogo height={28} mono style={{ opacity: 0.92 }} />
          </div>

          <div className="fin-pass-progress" role="progressbar" aria-valuenow={Math.round(fin.pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="نسبة المدفوع">
            <motion.span className="fin-pass-progress-paid" initial={{ width: 0 }} animate={{ width: `${fin.pct * 100}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
            {fin.pending > 0 && <motion.span className="fin-pass-progress-pending" initial={{ width: 0 }} animate={{ width: `${(fin.pending / FEE.after) * 100}%` }} transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }} />}
          </div>
          <div className="row between fin-pass-legend">
            <span>
              <i className="is-paid" /> مدفوع <b className="num">{fmtAmount(fin.paid)}</b> · {pctLabel}
            </span>
            {fin.pending > 0 ? (
              <span>
                <i className="is-pending" /> قيد المراجعة <b className="num">{fmtAmount(fin.pending)}</b>
              </span>
            ) : next ? (
              <span>
                القسط القادم <b className="num">{fmtAmount(next.amount - next.covered)}</b>
              </span>
            ) : null}
          </div>

          <div className="fin-pass-perf" aria-hidden />

          <div className="fin-pass-grid">
            <div>
              <span className="muted">إجمالي الرسوم</span>
              <b className="num">{fmtAmount(FEE.semester)}</b>
            </div>
            <div>
              <span className="muted">المنحة الجزئية</span>
              <b className="num fin-pass-grant">−{fmtAmount(FEE.grant)}</b>
              <em>{FEE.pct}</em>
            </div>
            <div>
              <span className="muted">المستحق للفصل</span>
              <b className="num">{fmtAmount(FEE.after)}</b>
            </div>
          </div>
          <div className="row between fin-pass-foot">
            <PassTag kind="official">الرسوم والمنحة · رسمي</PassTag>
            <PassTag kind="demo">حالة السداد · تجريبي</PassTag>
          </div>
        </Pass>
      </motion.div>

      {/* ---------------------------- Quick actions ---------------------------- */}
      <motion.div className="fin-actions" {...fadeUp(1)}>
        {actions.map((a) => (
          <Pressable key={a.id} className="fin-action" onPress={a.run} aria-label={a.label}>
            <span className="fin-action-icon">
              <a.icon size={23} weight="duotone" />
            </span>
            <span className="fin-action-label">{a.label}</span>
          </Pressable>
        ))}
      </motion.div>

      {/* --------------------------- Next installment -------------------------- */}
      <motion.div {...fadeUp(2)}>{next ? <NextInstallment inst={next} /> : <SettledCard />}</motion.div>

      {/* ------------------------------ Gate rule ------------------------------ */}
      <motion.div {...fadeUp(3)}>
        <GateBanner remaining={fin.remaining} />
      </motion.div>

      {/* --------------------------- Installment plan -------------------------- */}
      <motion.section {...fadeUp(4)}>
        <SectionHeader title="جدول الأقساط" sub={`${plural(fin.items.length, ['دفعة واحدة', 'دفعتان', 'دفعات', 'دفعة'])} مجموعها ${fmtAmount(FEE.after)} ر.س`} />
        <div className="fin-plan">
          {fin.items.map((i, idx) => (
            <PlanRow key={i.id} inst={i} last={idx === fin.items.length - 1} />
          ))}
        </div>
        <div className="fin-note">
          <DemoTag label="جدول توضيحي" /> لم تنشر الكليات عدد الأقساط ولا مواعيدها؛ القاعدة الرسمية الوحيدة: سداد كامل رسوم الفصل قبل تنزيل جدول الفصل التالي.
        </div>
      </motion.section>

      {/* ---------------------------- Payment history -------------------------- */}
      <motion.div {...fadeUp(5)}>
        <ListGroup
          header="سجل المدفوعات"
          action={
            <Pressable feedback="dim" className="link-btn fin-head-link" onPress={() => nav.toast({ title: 'تم تجهيز كشف الحساب', body: 'كشف_حساب_الفصل_الأول_1448.pdf · محاكاة', tone: 'success' })}>
              <FileArrowDown size={15} weight="bold" /> كشف حساب
            </Pressable>
          }
          footer="الإيصالات صادرة من الصندوق (تجريبية). إثباتات السداد المرفوعة من التطبيق تظهر هنا حتى تعتمدها الإدارة المالية."
        >
          {proofs.map((p) => (
            <ListRow
              key={p.id}
              leading={<IconTile icon={p.status === 'review' ? HourglassMedium : SealCheck} tone={p.status === 'review' ? 'orange' : 'green'} size={34} />}
              title={
                <span className="row" style={{ gap: 6 }}>
                  إثبات سداد
                  <Badge tone={p.status === 'review' ? 'orange' : 'green'}>{p.status === 'review' ? 'قيد المراجعة' : 'معتمد'}</Badge>
                </span>
              }
              subtitle={
                <>
                  {fmtDayMonth(new Date(p.submittedAt))} · <bdi className="fin-ref">{p.id}</bdi>
                </>
              }
              value={<Amount value={p.amount} size="sm" />}
              onPress={() => openProof(p.id)}
            />
          ))}
          {fin.items
            .filter((i) => i.paidAt)
            .slice()
            .reverse()
            .map((i) => (
              <ListRow
                key={i.id}
                leading={<IconTile icon={Receipt} tone="green" size={34} />}
                title={i.title}
                subtitle={
                  <>
                    {fmtDayMonth(i.paidAt!)} · <bdi className="fin-ref">{i.receipt}</bdi>
                  </>
                }
                value={<Amount value={i.amount} size="sm" />}
                onPress={() => openReceipt(i)}
              />
            ))}
        </ListGroup>
      </motion.div>

      {/* ---------------------------- Official policy -------------------------- */}
      <motion.section {...fadeUp(6)}>
        <SectionHeader title="الرسوم والسياسة الرسمية" sub={`${FEE.college} · ${FEE.year}`} />
        <Card className="fin-policy">
          <KeyValue
            rows={[
              { label: 'الرسوم الفصلية', value: `${fmtAmount(FEE.semester)} ر.س` },
              { label: 'مبلغ المنحة الجزئية المقدمة من الكليات', value: `${fmtAmount(FEE.grant)} ر.س` },
              { label: 'الرسوم بعد خصم مبلغ المنحة', value: <span className="c-tint">{fmtAmount(FEE.after)} ر.س</span> },
              { label: 'الدفعة المطلوبة عند التسجيل', value: `${fmtAmount(FEE.atRegistration)} ر.س` },
              { label: 'نسبة المنحة الجزئية', value: FEE.pct },
            ]}
          />
          <blockquote className="fin-quote">
            <span className="fin-quote-k">السداد والأقساط</span>«{RULE_INSTALLMENTS}»
          </blockquote>
          <blockquote className="fin-quote">
            <span className="fin-quote-k">استمرار المنحة</span>«{RULE_GRANT}»
          </blockquote>
          <SourceLine source={FIN_SRC.short} url={FIN_SRC.url} />
        </Card>
      </motion.section>

      {/* ------------------------ Not officially published --------------------- */}
      <motion.div {...fadeUp(7)}>
        <ListGroup header="لم يُنشر رسمياً بعد" footer="تُعرض هذه البنود فور اعتمادها من الإدارة المالية — لا يعرض التطبيق أي بيانات غير معتمدة.">
          <ListRow icon={Bank} tone="slate" title="بيانات الحساب البنكي ورقم المفوتر في سداد" subtitle="بانتظار اعتماد البيانات الرسمية" onPress={() => nav.push('payment')} />
          <ListRow icon={CalendarCheck} tone="slate" title="عدد الأقساط ومواعيد استحقاقها" subtitle="الجدول أعلاه توضيحي" />
          <ListRow icon={Warning} tone="slate" title="غرامات التأخير وسياسة الاسترداد" subtitle="لم ينشر الموقع الرسمي سياسة لها" />
        </ListGroup>
      </motion.div>

      {/* --------------------------------- Help -------------------------------- */}
      <motion.div {...fadeUp(8)}>
        <ListGroup header="تحتاج مساعدة؟">
          <ListRow icon={ChatCircleText} tone="green" title="تواصل مع الإدارة المالية" subtitle="المهام، الموقع، وحجز موعد" onPress={() => nav.push('department', { id: 'finance' })} />
          <ListRow icon={MapPin} tone="gold" title="موقع الصندوق" subtitle="مبنى الإدارة · الدور الأرضي (تصوري)" onPress={() => nav.go('map', 'place', { id: 'finance-cashier' })} />
          <ListRow
            icon={Envelope}
            tone="blue"
            title="إدارة القبول والمنح"
            subtitle={
              <span className="row wrap" style={{ gap: 6 }}>
                <span className="ltr">{FIN_CONTACTS.admEmail}</span>
                <OfficialTag compact />
              </span>
            }
            onPress={() => nav.push('department', { id: 'admissions' })}
          />
          <ListRow icon={Sparkle} tone="indigo" title="اسأل المساعد عن الرسوم" subtitle="«كيف أسدد الرسوم؟»" onPress={() => nav.go('assistant', 'assistant', { ask: 'كيف أسدد الرسوم؟', _n: Date.now() })} />
          <ListRow icon={Question} tone="teal" title="الأسئلة الشائعة عن الرسوم" onPress={() => nav.push('faq', { open: 'fee-semester' })} />
        </ListGroup>
      </motion.div>
    </Screen>
  )
}

/* ============================== Sub-components ============================ */

/** First-open placeholder (≤ 0.5 s, once per session) while the account "syncs". */
function FinanceSkeleton() {
  return (
    <div className="fin-skel" aria-busy="true" aria-label="جارٍ تحميل الرسوم الدراسية">
      <div className="fin-skel-pass">
        <Skeleton h={12} w={84} r={6} />
        <Skeleton h={40} w={150} r={10} />
        <Skeleton h={11} w={170} r={6} />
        <Skeleton h={8} w="100%" r={4} style={{ marginTop: 18 }} />
        <div className="fin-skel-grid">
          {[0, 1, 2].map((i) => (
            <span key={i}>
              <Skeleton h={10} w="70%" r={5} />
              <Skeleton h={16} w="80%" r={6} />
            </span>
          ))}
        </div>
      </div>
      <div className="fin-actions">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="fin-action">
            <Skeleton h={56} w={56} r={28} />
            <Skeleton h={10} w={58} r={5} />
          </span>
        ))}
      </div>
      <div className="card card-pad fin-skel-card">
        <Skeleton h={78} w={78} r={39} />
        <div className="grow col" style={{ gap: 8 }}>
          <Skeleton h={10} w="40%" r={5} />
          <Skeleton h={18} w="60%" r={6} />
          <Skeleton h={22} w="45%" r={6} />
        </div>
      </div>
      <div className="fin-skel-sync t-footnote ink-3">
        <span className="spinner" aria-hidden />
        جارٍ مزامنة حسابك المالي…
      </div>
    </div>
  )
}

function NextInstallment({ inst }: { inst: InstallmentState }) {
  const days = daysUntil(inst.due)
  const overdue = days < 0
  const due = inst.amount - inst.covered
  const inReview = inst.status === 'review'
  return (
    <Card className="fin-next">
      <div className="row" style={{ gap: 14, alignItems: 'center' }}>
        <Ring value={overdue ? 1 : Math.max(0.06, 1 - days / 30)} size={78} stroke={7} color={overdue ? 'var(--red)' : inReview ? 'var(--orange)' : 'var(--gold-bright)'}>
          {inReview ? (
            <HourglassMedium size={26} weight="duotone" className="c-orange" />
          ) : (
            <div className="fin-next-days">
              <b className="num">{Math.abs(days)}</b>
              <span>{overdue ? 'متأخر' : daysUnit(days)}</span>
            </div>
          )}
        </Ring>
        <div className="grow">
          <div className="row" style={{ gap: 6 }}>
            <span className="t-footnote ink-3 w5">الدفعة القادمة</span>
            <DemoTag label="تجريبي" />
          </div>
          <div className="t-title3 w7">{inst.title}</div>
          <Amount value={due} size="lg" />
          <div className="t-footnote ink-2">
            {inReview ? 'أرسلت إثبات السداد — بانتظار اعتماد الإدارة المالية' : `يستحق ${fmtWeekday(inst.due)}، ${fmtDayMonth(inst.due)}`}
          </div>
        </div>
      </div>
      <div className="grid-2 fin-next-btns">
        {inReview && inst.proof ? (
          <>
            <Button variant="tinted" icon={HourglassMedium} onPress={() => openProof(inst.proof!.id)}>
              تتبع الطلب
            </Button>
            <Button variant="gray" icon={Bank} onPress={() => nav.push('payment')}>
              طريقة السداد
            </Button>
          </>
        ) : (
          <>
            <Button variant="gray" icon={Bank} onPress={() => nav.push('payment')}>
              طريقة السداد
            </Button>
            <Button variant="filled" icon={Paperclip} onPress={() => nav.push('paymentProof', { installment: inst.id })}>
              إرفاق إثبات
            </Button>
          </>
        )}
      </div>
    </Card>
  )
}

function SettledCard() {
  return (
    <Card className="fin-next fin-settled">
      <div className="row" style={{ gap: 14 }}>
        <IconTile icon={CheckCircle} tone="green" size={52} weight="fill" />
        <div className="grow">
          <div className="t-headline">سُدِّدت رسوم الفصل بالكامل</div>
          <div className="t-footnote ink-2">شكراً لانتظامك في السداد — يستمر دعم المنحة الجزئية بانتظام السداد.</div>
        </div>
      </div>
    </Card>
  )
}

function GateBanner({ remaining }: { remaining: number }) {
  const open = remaining === 0
  return (
    <div className={['fin-gate', open ? 'is-open' : ''].join(' ')}>
      <span className="fin-gate-icon">{open ? <LockKeyOpen size={22} weight="duotone" /> : <LockKey size={22} weight="duotone" />}</span>
      <div className="grow">
        <div className="t-subhead w7">{open ? 'تنزيل جدول الفصل التالي متاح' : 'شرط تنزيل جدول الفصل التالي'}</div>
        <div className="t-footnote ink-2">
          {open ? (
            'سُدِّدت رسوم الفصل كاملة، فلا يوجد مانع مالي من تنزيل جدولك القادم.'
          ) : (
            <>
              «يسدد كامل رسوم الفصل قبل تنزيل جدول للفصل التالي». متبقٍ عليك <b className="num">{fmtAmount(remaining)} ر.س</b>
            </>
          )}
        </div>
        <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
          <OfficialTag source={FIN_SRC.short} />
          {!open && <DemoTag label="المبلغ المتبقي تجريبي" />}
        </div>
      </div>
    </div>
  )
}

function PlanRow({ inst, last }: { inst: InstallmentState; last: boolean }) {
  const meta = STATUS_META[inst.status]
  const press = inst.status === 'paid' && inst.paidAt ? () => openReceipt(inst) : inst.status === 'review' && inst.proof ? () => openProof(inst.proof!.id) : () => nav.push('paymentProof', { installment: inst.id })
  const when = inst.paidAt ? `دُفع ${fmtDayMonth(inst.paidAt)}` : inst.status === 'paid' ? 'اعتُمد من إثبات سداد' : `يستحق ${fmtWeekday(inst.due)}، ${fmtDayMonth(inst.due)}`
  return (
    <Pressable feedback="none" className={['fin-plan-row', `is-${inst.status}`, last ? 'is-last' : ''].join(' ')} onPress={press} aria-label={`${inst.title} — ${meta.label}`}>
      <span className="fin-plan-rail" aria-hidden>
        <span className="fin-plan-node">{inst.status === 'paid' ? <CheckCircle size={22} weight="fill" /> : inst.status === 'review' ? <HourglassMedium size={13} weight="fill" /> : <span />}</span>
      </span>
      <span className="fin-plan-body">
        <span className="fin-plan-main">
          <span className="t-callout w6">{inst.title}</span>
          <span className="t-footnote ink-3">{when}</span>
        </span>
        <span className="fin-plan-end">
          <Amount value={inst.amount} size="sm" />
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </span>
      </span>
    </Pressable>
  )
}

