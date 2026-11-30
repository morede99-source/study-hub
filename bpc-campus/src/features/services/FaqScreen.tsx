import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import { CaretDown, Sparkle, ArrowUpLeft, Student, Exam, Clock, Wallet, Laptop, MapTrifold, MagnifyingGlass, ChatsCircle, SealCheck } from '@phosphor-icons/react'
import { useParams } from '@/app/route'
import { nav } from '@/app/store'
import { Button, Card, Chip, DemoTag, EmptyState, IconTile, OfficialTag, Pressable, Screen, SearchField, type ToneName } from '@/ui'
import { normalize } from '@/lib/arabic'
import { FAQS, FAQ_CATS, SOURCES, faqById, type Faq, type FaqCat } from './data'
import { askAssistant, runLink } from './shared'
import { matches } from './ServicesScreen'

const CAT_ICON: Record<FaqCat, { icon: Icon; tone: ToneName }> = {
  admission: { icon: Student, tone: 'blue' },
  exams: { icon: Exam, tone: 'gold' },
  attendance: { icon: Clock, tone: 'teal' },
  fees: { icon: Wallet, tone: 'green' },
  eservices: { icon: Laptop, tone: 'indigo' },
  campus: { icon: MapTrifold, tone: 'orange' },
}

export function FaqScreen() {
  const params = useParams<{ open?: string; q?: string; cat?: FaqCat }>()
  const initial = faqById(params.open)
  const [q, setQ] = useState(params.q ?? '')
  const [cat, setCat] = useState<FaqCat | 'all'>(params.cat ?? 'all')
  const [open, setOpen] = useState<Set<string>>(() => new Set(initial ? [initial.id] : []))

  useEffect(() => {
    if (!initial) return
    const t = window.setTimeout(() => document.getElementById(`faq-${initial.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 420)
    return () => window.clearTimeout(t)
  }, [initial])

  const list = useMemo(() => FAQS.filter((f) => (cat === 'all' || f.cat === cat) && matches(normalize([f.q, f.a, ...(f.bullets ?? []), ...(f.keywords ?? [])].join(' ')), q)), [q, cat])
  const official = FAQS.filter((f) => f.source).length
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <Screen
      title="الأسئلة الشائعة"
      subtitle={
        <span className="row" style={{ gap: 6 }}>
          <SealCheck size={15} weight="fill" className="c-green" />
          {official} من {FAQS.length} إجابة من لوائح الكليات ووثائقها الرسمية
        </span>
      }
    >
      <SearchField value={q} onChange={setQ} placeholder="ابحث في الأسئلة، مثل: الغياب أو الرسوم" />

      <div className="hscroll svc-faq-cats" style={{ margin: '-8px calc(var(--gutter) * -1) -6px' }}>
        <Chip selected={cat === 'all'} onPress={() => setCat('all')}>
          الكل
        </Chip>
        {FAQ_CATS.map((c) => (
          <Chip key={c.id} selected={cat === c.id} icon={CAT_ICON[c.id].icon} onPress={() => setCat(c.id)}>
            {c.title}
          </Chip>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlass}
          title="لا توجد أسئلة مطابقة"
          message="جرّب كلمة أخرى، أو اسأل المساعد مباشرة."
          action={
            <Button variant="tinted" icon={Sparkle} onPress={() => askAssistant(q || 'سؤال عن الكليات')}>
              اسأل المساعد
            </Button>
          }
        />
      ) : (
        FAQ_CATS.filter((c) => list.some((f) => f.cat === c.id)).map((c, ci) => (
          <motion.section key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ci * 0.035 }}>
            <div className="svc-faq-head">
              <IconTile icon={CAT_ICON[c.id].icon} tone={CAT_ICON[c.id].tone} size={28} />
              <span className="t-headline">{c.title}</span>
              <span className="t-caption ink-3 num">{list.filter((f) => f.cat === c.id).length}</span>
            </div>
            <div className="list-group">
              {list
                .filter((f) => f.cat === c.id)
                .map((f) => (
                  <FaqItem key={f.id} f={f} open={open.has(f.id) || (!!q && list.length <= 3)} onToggle={() => toggle(f.id)} />
                ))}
            </div>
          </motion.section>
        ))
      )}

      <Card className="svc-faq-more">
        <div className="row" style={{ gap: 12 }}>
          <IconTile icon={ChatsCircle} tone="blue" size={40} />
          <div className="grow">
            <div className="t-headline">لم تجد إجابتك؟</div>
            <div className="t-footnote ink-2">اسأل المساعد الذكي أو تواصل مع الكلية مباشرة.</div>
          </div>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 14 }}>
          <Button variant="filled" icon={Sparkle} className="grow" onPress={() => askAssistant(q || 'عندي سؤال عن الكليات')}>
            اسأل المساعد
          </Button>
          <Button variant="gray" className="grow" onPress={() => nav.push('contact')}>
            تواصل معنا
          </Button>
        </div>
      </Card>
    </Screen>
  )
}

function FaqItem({ f, open, onToggle }: { f: Faq; open: boolean; onToggle: () => void }) {
  return (
    <div className={['svc-faq', open ? 'is-open' : ''].join(' ')} id={`faq-${f.id}`}>
      <Pressable feedback="none" className="svc-faq-q" onPress={onToggle} aria-expanded={open}>
        <span className="grow">{f.q}</span>
        {f.source && !open && <SealCheck size={15} weight="fill" className="c-green svc-faq-seal" aria-label="إجابة من مصدر رسمي" />}
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 34 }} className="svc-faq-caret">
          <CaretDown size={16} weight="bold" />
        </motion.span>
      </Pressable>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="svc-faq-a-wrap" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
            <div className="svc-faq-a">
              <p>{f.a}</p>
              {f.bullets && (
                <ul className="svc-faq-ul">
                  {f.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {f.table && (
                <div className="svc-table" role="table" style={f.table.cols ? ({ ['--svc-cols' as any]: f.table.cols } as CSSProperties) : undefined}>
                  <div className="svc-tr is-head" role="row">
                    {f.table.head.map((h) => (
                      <span key={h} role="columnheader">
                        {h}
                      </span>
                    ))}
                  </div>
                  {f.table.rows.map((r, i) => (
                    <div className="svc-tr" role="row" key={i}>
                      {r.map((c, j) => (
                        <span key={j} role="cell" className={[j > 0 ? 'num' : '', f.table!.codes?.includes(j) ? 'svc-td-code' : ''].join(' ')}>
                          {f.table!.codes?.includes(j)
                            ? c.split(' · ').map((part, k) => (
                                <Fragment key={k}>
                                  {k > 0 && (
                                    <span className="svc-td-sep" aria-hidden>
                                      ·
                                    </span>
                                  )}
                                  <bdi className={/[A-Z]/.test(part) ? 'en' : ''}>{part}</bdi>
                                </Fragment>
                              ))
                            : c}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              <div className="svc-faq-src">
                {f.source ? (
                  <>
                    <OfficialTag source={SOURCES[f.source].label} compact />
                    <a className="svc-faq-src-link" href={SOURCES[f.source].url} target="_blank" rel="noopener noreferrer">
                      {SOURCES[f.source].label}
                      {f.ref ? ` · ${f.ref}` : ''}
                    </a>
                  </>
                ) : (
                  <>
                    <DemoTag label="إجابة توضيحية" />
                    <span className="t-caption ink-3">تصف خدمة داخل التطبيق</span>
                  </>
                )}
              </div>
              <div className="svc-faq-actions">
                {f.link && (
                  <Button size="sm" variant="tinted" iconEnd={ArrowUpLeft} onPress={() => runLink(f.link!)}>
                    افتح {f.link.label}
                  </Button>
                )}
                <Button size="sm" variant="gray" icon={Sparkle} onPress={() => askAssistant(f.q)}>
                  اسأل المساعد
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
