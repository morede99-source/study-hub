import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarPlus, Certificate, Wrench, Question, AddressBook, ChatsCircle, Megaphone, CalendarCheck, Tray, FileText, MagnifyingGlass, Sparkle } from '@phosphor-icons/react'
import { useParams } from '@/app/route'
import { nav, useFlag } from '@/app/store'
import { Button, DemoTag, EmptyState, IconTile, ListGroup, ListRow, OfficialTag, Pressable, Screen, SearchField, StatusDot, useNow } from '@/ui'
import { normalize, plural, tokens } from '@/lib/arabic'
import { CONTACTS, DEPARTMENTS, FAQS, FAQ_CATS, FLAG, GROUPS, deptById, openState, ticketStatus, type Department, type LetterRequest } from './data'
import { OpenStatus, askAssistant, useBookings, useTickets } from './shared'
import { fmtBooking } from './Sheets'

const deptHay = (d: Department) => normalize([d.name, d.short, d.nameEn, d.purpose, ...d.helps, ...d.keywords].join(' '))

export function matches(hay: string, q: string) {
  const nq = normalize(q)
  if (!nq) return true
  if (hay.includes(nq)) return true
  const ts = tokens(q).filter((t) => t.length > 1)
  return ts.length > 0 && ts.every((t) => hay.includes(t))
}

const QUICK = [
  { id: 'book', icon: CalendarPlus, tone: 'teal' as const, label: 'حجز موعد مع المرشد', run: () => nav.push('department', { id: 'advising-eit', book: true }) },
  { id: 'letter', icon: Certificate, tone: 'gold' as const, label: 'طلب خطاب تعريف', tag: 'تصور', run: () => nav.openSheet('svcLetter', { title: 'طلب خطاب تعريف' }) },
  { id: 'issue', icon: Wrench, tone: 'orange' as const, label: 'بلاغ عطل', run: () => nav.push('feedback', { type: 'issue' }) },
  { id: 'faq', icon: Question, tone: 'blue' as const, label: 'الأسئلة الشائعة', run: () => nav.push('faq') },
]

export function ServicesScreen() {
  const params = useParams<{ q?: string; letter?: boolean }>()
  const [q, setQ] = useState(params.q ?? '')
  const bookings = useBookings()
  const tickets = useTickets()
  const letters = useFlag<LetterRequest[]>(FLAG.letters, [])
  const now = useNow(30000).getTime()

  useEffect(() => {
    if (params.letter) nav.openSheet('svcLetter', { title: 'طلب خطاب تعريف' })
  }, [params.letter])

  const openCount = useMemo(() => DEPARTMENTS.filter((d) => openState(d.hours, new Date(now)).open).length, [now])
  const upcoming = useMemo(() => bookings.filter((b) => b.at > now).sort((a, b) => a.at - b.at), [bookings, now])
  const activeTickets = tickets.filter((t) => ticketStatus(t, now) !== 'resolved')

  const results = useMemo(() => {
    if (!normalize(q)) return null
    const depts = DEPARTMENTS.filter((d) => matches(deptHay(d), q))
    const faqs = FAQS.filter((f) => matches(normalize([f.q, f.a, ...(f.keywords ?? [])].join(' ')), q)).slice(0, 4)
    const contacts = CONTACTS.filter((c) => matches(normalize([c.title, c.label, c.value, c.copy, c.ext ? `تحويلة ${c.ext}` : '', ...(c.keywords ?? [])].join(' ')), q)).slice(0, 5)
    return { depts, faqs, contacts }
  }, [q])

  return (
    <Screen
      title="خدمات الطلاب"
      subtitle={
        <span className="row" style={{ gap: 6 }}>
          <StatusDot tone={openCount ? 'green' : 'slate'} pulse={openCount > 0} />
          {plural(DEPARTMENTS.length, ['جهة واحدة', 'جهتان', 'جهات', 'جهة'])} · {openCount ? `${openCount} مفتوحة الآن` : 'جميعها مغلقة الآن'}
        </span>
      }
    >
      <SearchField value={q} onChange={setQ} placeholder="ابحث عن إدارة أو خدمة" />
        {results ? (
          <SearchResults q={q} {...results} />
        ) : (
          <>
            {/* Quick actions */}
            <div className="svc-qa-grid">
              {QUICK.map((a, i) => (
                <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035 }}>
                  <Pressable className={`svc-qa svc-qa-${a.id}`} onPress={a.run} aria-label={a.label}>
                    <IconTile icon={a.icon} tone={a.tone} size={44} />
                    <span className="svc-qa-label">{a.label}</span>
                    {a.tag && <span className="svc-qa-tag">{a.tag}</span>}
                  </Pressable>
                </motion.div>
              ))}
            </div>

            {/* My activity */}
            <ListGroup header="نشاطي">
              {upcoming[0] ? (
                <ListRow
                  icon={CalendarCheck}
                  tone="teal"
                  title={`موعدك القادم: ${deptById(upcoming[0].deptId)?.short ?? ''}`}
                  subtitle={`${fmtBooking(upcoming[0].at)} · ${upcoming[0].reason}`}
                  onPress={() => nav.push('department', { id: upcoming[0].deptId })}
                />
              ) : (
                <ListRow icon={CalendarCheck} tone="teal" title="لا توجد مواعيد قادمة" subtitle="احجز موعداً مع مرشدك أو أي إدارة" onPress={() => nav.push('department', { id: 'advising-eit', book: true })} />
              )}
              <ListRow
                icon={Tray}
                tone="orange"
                title="بلاغاتي وشكاواي"
                subtitle={activeTickets.length ? `${activeTickets.length} قيد المتابعة · ${tickets.length} إجمالاً` : `${plural(tickets.length, ['بلاغ واحد', 'بلاغان', 'بلاغات', 'بلاغاً'])} · جميعها مغلقة`}
                onPress={() => nav.push('feedback', { mine: true })}
              />
              {letters.length > 0 && (
                <ListRow icon={FileText} tone="gold" title="طلبات الخطابات" subtitle={`${letters[0].id} · قيد الاعتماد`} value={String(letters.length)} onPress={() => nav.openSheet('svcLetter', { title: 'طلب خطاب تعريف' })} />
              )}
            </ListGroup>

            {/* Departments by group */}
            {GROUPS.map((g, gi) => {
              const items = DEPARTMENTS.filter((d) => d.group === g.id)
              return (
                <motion.div key={g.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 + gi * 0.03 }}>
                  <ListGroup header={g.title}>
                    {items.map((d) => (
                      <DeptRow key={d.id} d={d} />
                    ))}
                  </ListGroup>
                </motion.div>
              )
            })}

            {/* Communication */}
            <ListGroup header="التواصل مع الكلية">
              <ListRow icon={AddressBook} tone="green" title="دليل التواصل" subtitle="الأرقام والتحويلات والبريد الرسمي" onPress={() => nav.push('directory')} />
              <ListRow icon={ChatsCircle} tone="blue" title="تواصل مع الكلية" subtitle="القنوات الرسمية ونموذج الاستفسار" onPress={() => nav.push('contact')} />
              <ListRow icon={Megaphone} tone="red" title="الشكاوى والمقترحات" subtitle="شكوى، اقتراح، تقييم خدمة أو بلاغ عطل" onPress={() => nav.push('feedback')} />
            </ListGroup>

            <div className="svc-legend">
              <div className="row wrap" style={{ gap: 6 }}>
                <OfficialTag compact /> <span>الاسم أو بيانات التواصل منشورة في bpc.edu.sa</span>
              </div>
              <div className="row wrap" style={{ gap: 6 }}>
                <DemoTag label="تجريبي" /> <span>أوقات العمل وحالة الفتح للعرض فقط</span>
              </div>
            </div>
          </>
        )}
    </Screen>
  )
}

export function DeptRow({ d }: { d: Department }) {
  return (
    <ListRow
      leading={<IconTile icon={d.icon} tone={d.tone} size={34} />}
      title={d.short}
      subtitle={d.purpose}
      accessory={<OpenStatus hours={d.hours} />}
      onPress={() => nav.push('department', { id: d.id })}
    />
  )
}

function SearchResults({ q, depts, faqs, contacts }: { q: string; depts: Department[]; faqs: typeof FAQS; contacts: typeof CONTACTS }) {
  if (!depts.length && !faqs.length && !contacts.length)
    return (
      <EmptyState
        icon={MagnifyingGlass}
        title="لا توجد نتائج"
        message={`لم نجد إدارة أو سؤالاً يطابق «${q}».`}
        action={
          <Button variant="tinted" icon={Sparkle} onPress={() => askAssistant(q)}>
            اسأل المساعد
          </Button>
        }
      />
    )
  return (
    <>
      {depts.length > 0 && (
        <ListGroup header={`الإدارات · ${depts.length}`}>
          {depts.map((d) => (
            <DeptRow key={d.id} d={d} />
          ))}
        </ListGroup>
      )}
      {faqs.length > 0 && (
        <ListGroup header="أسئلة شائعة">
          {faqs.map((f) => (
            <ListRow key={f.id} icon={Question} tone="blue" title={f.q} subtitle={FAQ_CATS.find((c) => c.id === f.cat)?.title} onPress={() => nav.push('faq', { open: f.id })} />
          ))}
        </ListGroup>
      )}
      {contacts.length > 0 && (
        <ListGroup header="دليل التواصل">
          {contacts.map((c) => (
            <ListRow key={c.id} icon={AddressBook} tone="green" title={c.title} subtitle={<span className="ltr num">{c.value}{c.ext ? ` · ${c.ext}` : ''}</span>} onPress={() => nav.push('directory', { focus: c.id })} />
          ))}
        </ListGroup>
      )}
      <Pressable feedback="dim" className="svc-ask" onPress={() => askAssistant(q)}>
        <Sparkle size={18} weight="fill" />
        <span>
          اسأل المساعد عن «<span className="w6">{q}</span>»
        </span>
      </Pressable>
    </>
  )
}
