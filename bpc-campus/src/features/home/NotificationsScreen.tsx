import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BellSlash, Checks, GearSix, CaretLeft, BellRinging } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { Screen, SegmentedControl, IconTile, Pressable, EmptyState, DemoTag, ListGroup, ListRow, useNow } from '@/ui'
import type { CampusNotice, NoticeKind } from '@/data/campuslife'
import { NOTICE_META, dayBucket, markRead, noticeTime, notices, openNotice, useReadIds } from './shared'

type Filter = 'all' | NoticeKind

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'exam', label: NOTICE_META.exam.short },
  { value: 'academic', label: NOTICE_META.academic.short },
  { value: 'finance', label: NOTICE_META.finance.short },
  { value: 'event', label: NOTICE_META.event.short },
  { value: 'campus', label: NOTICE_META.campus.short },
]

/** Where tapping a notification takes the student (shown as a hint). */
const LINK_HINT: Record<string, string> = {
  examDetail: 'تفاصيل الاختبار',
  room: 'موقع القاعة',
  finance: 'الرسوم الدراسية',
  feedback: 'الاستبانة',
  event: 'تفاصيل الفعالية',
  library: 'المكتبة',
  map: 'خريطة الحرم',
}

export function NotificationsScreen() {
  const now = useNow(60000)
  const [filter, setFilter] = useState<Filter>('all')
  const read = useReadIds()
  const all = notices()
  const unread = all.filter((n) => !read.includes(n.id))
  const list = filter === 'all' ? all : all.filter((n) => n.kind === filter)

  const groups = useMemo(() => {
    const m = new Map<string, { label: string; items: CampusNotice[] }>()
    for (const n of list) {
      const b = dayBucket(n.at, now)
      if (!m.has(b.key)) m.set(b.key, { label: b.label, items: [] })
      m.get(b.key)!.items.push(n)
    }
    return [...m.entries()]
  }, [list, now])

  const markAll = () => {
    if (!unread.length) return
    markRead(all.map((n) => n.id))
    nav.toast({ title: 'تم تعليم الكل كمقروء', body: `${unread.length} ${unread.length > 2 && unread.length <= 10 ? 'إشعارات' : 'إشعار'}`, tone: 'success' })
  }

  return (
    <Screen
      title="الإشعارات"
      subtitle={unread.length ? `${unread.length} ${unread.length > 2 && unread.length <= 10 ? 'إشعارات غير مقروءة' : 'إشعار غير مقروء'}` : 'لا توجد إشعارات غير مقروءة'}
      trailing={
        <Pressable feedback="dim" className="link-btn hn-markall" onPress={markAll} disabled={!unread.length} aria-label="تعليم الكل كمقروء">
          <Checks size={18} weight="bold" />
          قراءة الكل
        </Pressable>
      }
    >
      <SegmentedControl<Filter> size="sm" options={FILTERS.map((f) => ({ value: f.value, label: <FilterLabel label={f.label} count={f.value === 'all' ? unread.length : unread.filter((n) => n.kind === f.value).length} /> }))} value={filter} onChange={setFilter} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={filter} className="hn-groups" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {groups.length === 0 ? (
            <EmptyState icon={BellSlash} title="لا توجد إشعارات هنا" message={`لم يصلك أي إشعار في «${FILTERS.find((f) => f.value === filter)?.label}» خلال الأيام الماضية.`} />
          ) : (
            groups.map(([key, g], gi) => (
              <section key={key} className="list-section">
                <div className="list-header">{g.label}</div>
                <div className="list-group">
                  {g.items.map((n, i) => (
                    <motion.div key={n.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(gi * 2 + i, 8) * 0.035 }}>
                      <NoticeItem n={n} unread={!read.includes(n.id)} now={now} />
                    </motion.div>
                  ))}
                </div>
              </section>
            ))
          )}
        </motion.div>
      </AnimatePresence>

      <ListGroup footer={<span className="row" style={{ gap: 6 }}>إشعارات توضيحية لأغراض العرض <DemoTag /></span>}>
        <ListRow icon={BellRinging} tone="blue" title="تذكير قبل الاختبار" subtitle="قبل الموعد بساعة وبـ 15 دقيقة" value="مفعّل" onPress={() => nav.push('settings')} />
        <ListRow icon={GearSix} tone="slate" title="إعدادات الإشعارات" subtitle="اختر ما يصلك من تنبيهات" onPress={() => nav.push('settings')} />
      </ListGroup>
    </Screen>
  )
}

function FilterLabel({ label, count }: { label: string; count: number }) {
  return (
    <span className="hn-filter">
      {label}
      {count > 0 && <i className="hn-filter-dot" aria-label={`${count} غير مقروء`} />}
    </span>
  )
}

function NoticeItem({ n, unread, now }: { n: CampusNotice; unread: boolean; now: Date }) {
  const meta = NOTICE_META[n.kind]
  const hint = n.link ? LINK_HINT[n.link.screen] : undefined
  return (
    <Pressable feedback="none" className={['hn-item', unread ? 'is-unread' : '', n.urgent ? 'is-urgent' : ''].join(' ')} onPress={() => openNotice(n)} aria-label={`${n.title}${unread ? ' — غير مقروء' : ''}`}>
      <span className="hn-lead">
        {unread && <span className="hn-dot" aria-hidden />}
        <IconTile icon={meta.icon} tone={n.urgent ? 'red' : meta.tone} size={38} />
      </span>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row between" style={{ gap: 8, alignItems: 'baseline' }}>
          <span className="hn-kind">
            {meta.label}
            {n.urgent && <b className="hn-urgent">عاجل</b>}
          </span>
          <span className="t-caption ink-3 nowrap">{noticeTime(n.at, now)}</span>
        </div>
        <div className="hn-title">{n.title}</div>
        <div className="hn-body">{n.body}</div>
        {hint && (
          <span className="hn-link">
            {hint}
            <CaretLeft size={12} weight="bold" />
          </span>
        )}
      </div>
    </Pressable>
  )
}
