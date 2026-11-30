import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Phone, Copy, SealCheck, MagnifyingGlass, ShieldCheck, PencilSimpleLine } from '@phosphor-icons/react'
import { useParams } from '@/app/route'
import { nav } from '@/app/store'
import { Button, EmptyState, ListGroup, Notice, Pass, Pressable, Screen, SearchField } from '@/ui'
import { normalize } from '@/lib/arabic'
import { CONTACTS, DIR_GROUPS, SOURCES, contactById, type DirGroup } from './data'
import { ContactRow, copyText, confirmContact, askAssistant } from './shared'
import { matches } from './ServicesScreen'

export function DirectoryScreen() {
  const { focus, q: q0 } = useParams<{ focus?: string; q?: string }>()
  const [q, setQ] = useState(q0 ?? '')
  const [active, setActive] = useState<DirGroup>('main')
  const [flash, setFlash] = useState<string | undefined>(focus)
  const main = contactById('main-phone')!
  const indexRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const list = CONTACTS.filter((c) => c.id !== 'main-phone')
    if (!normalize(q)) return list
    return CONTACTS.filter((c) => matches(normalize([c.title, c.label, c.value, c.copy, c.ext, ...(c.keywords ?? [])].join(' ')), q))
  }, [q])
  const groups = DIR_GROUPS.map((g) => ({ ...g, items: filtered.filter((c) => c.group === g.id) })).filter((g) => g.items.length)

  const scrollTo = (id: string, block: ScrollLogicalPosition = 'start') => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block })
  }

  // scroll-spy: highlight the section under the sticky index
  useEffect(() => {
    const sc = indexRef.current?.closest('.screen-scroll') as HTMLElement | null
    if (!sc) return
    const on = () => {
      const top = sc.getBoundingClientRect().top + 130
      let cur: DirGroup = DIR_GROUPS[0].id
      for (const g of DIR_GROUPS) {
        const el = document.getElementById(`dir-${g.id}`)
        if (el && el.getBoundingClientRect().top <= top) cur = g.id
      }
      setActive(cur)
    }
    sc.addEventListener('scroll', on, { passive: true })
    return () => sc.removeEventListener('scroll', on)
  }, [q])

  useEffect(() => {
    if (!focus) return
    const c = contactById(focus)
    if (!c) return
    setActive(c.group)
    const t = window.setTimeout(() => scrollTo(`contact-${focus}`, 'center'), 380)
    const t2 = window.setTimeout(() => setFlash(undefined), 3200)
    return () => {
      window.clearTimeout(t)
      window.clearTimeout(t2)
    }
  }, [focus])

  return (
    <Screen title="دليل التواصل" subtitle="جهات الاتصال الرسمية المنشورة على bpc.edu.sa">
      <SearchField value={q} onChange={setQ} placeholder="ابحث باسم الجهة أو الرقم أو التحويلة" />

      {!q && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Pass tone="blue" className="svc-mainpass">
            <div className="row between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="t-footnote muted">الرقم الرئيسي للكليات</div>
                <div className="svc-mainpass-num ltr num svc-selectable">{main.value}</div>
              </div>
              <span className="svc-pass-badge">
                <SealCheck size={13} weight="fill" />
                رسمي
              </span>
            </div>
            <div className="t-footnote muted" style={{ marginTop: 2 }}>
              كليات بريدة الأهلية · القصيم – بريدة · ص.ب <span className="num">31717</span>
            </div>
            <div className="row" style={{ gap: 8, marginTop: 16 }}>
              <Button variant="glass" size="md" icon={Phone} onPress={() => confirmContact(main)} className="grow">
                اتصال
              </Button>
              <Button variant="glass" size="md" icon={Copy} onPress={() => copyText(main.copy, 'تم نسخ الرقم')} className="grow">
                نسخ الرقم
              </Button>
            </div>
          </Pass>
          <div className="svc-pass-foot">
            المصدر: {SOURCES.contact.label}. لم نجد رقماً موحداً (9200) منشوراً على الموقع الرسمي.
          </div>
        </motion.div>
      )}

      {!q && (
        <div ref={indexRef} className="svc-index" role="tablist" aria-label="أقسام الدليل">
          {DIR_GROUPS.map((g) => (
            <Pressable
              key={g.id}
              feedback="scale"
              role="tab"
              aria-selected={active === g.id}
              className={['svc-index-chip', active === g.id ? 'is-active' : ''].join(' ')}
              onPress={() => scrollTo(`dir-${g.id}`)}
            >
              {g.short}
            </Pressable>
          ))}
        </div>
      )}

      {groups.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlass}
          title="لا توجد جهة مطابقة"
          message={`لم نجد «${q}» في الدليل الرسمي. جرّب اسم الإدارة أو رقم التحويلة.`}
          action={
            <Button variant="tinted" onPress={() => askAssistant(`رقم ${q}`)}>
              اسأل المساعد
            </Button>
          }
        />
      ) : (
        groups.map((g) => (
          <section key={g.id} id={`dir-${g.id}`} className="svc-dir-sec">
            <ListGroup header={`${g.title} · ${g.items.length}`}>
              {g.items.map((c) => (
                <ContactRow key={c.id} c={c} showTitle highlight={flash === c.id} />
              ))}
            </ListGroup>
          </section>
        ))
      )}

      <Notice icon={ShieldCheck} tone="green" title="لماذا لا تظهر أرقام الجوالات الشخصية؟">
        تنشر بعض صفحات الموقع جوالات وبريداً شخصياً لموظفين. يعتمد الدليل الرقم الرئيسي والسنترال والتحويلات والبريد المؤسسي فقط، وتظهر الملاحظات عند اختلاف البيانات بين الصفحات.
      </Notice>

      <Pressable feedback="dim" className="svc-ask" onPress={() => nav.push('feedback', { type: 'suggestion' })}>
        <PencilSimpleLine size={18} weight="bold" />
        <span>وجدت رقماً غير محدّث؟ أرسل تصحيحاً</span>
      </Pressable>
    </Screen>
  )
}
