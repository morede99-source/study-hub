import { motion } from 'framer-motion'
import {
  Bell,
  BookOpenText,
  Buildings,
  ChalkboardTeacher,
  CalendarBlank,
  ChartLineUp,
  ChatCircleDots,
  CheckSquareOffset,
  Exam,
  GearSix,
  Info,
  ListChecks,
  Paperclip,
  QrCode,
  SignOut,
  SquaresFour,
  Table,
  Umbrella,
  Wallet,
} from '@phosphor-icons/react'
import { nav, useStore } from '@/app/store'
import { STUDENT, PROGRESS, upcomingExams } from '@/data/student'
import { overallAttendance } from '@/features/academic/data'
import { fmtRelative } from '@/lib/time'
import { Avatar, Badge, BpcLogo, BrandArc, DemoTag, IconButton, ListGroup, ListRow, OfficialTag, Pass, Pressable, Ring, Screen } from '@/ui'
import { useUnreadCount } from '@/features/home/shared'
import { daysLabel, daysUntil, fmtAmount, useFinance } from '@/features/finance/data'
import { APP_VERSION, signOut } from './shared'

const fade = (i: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, delay: Math.min(i, 10) * 0.04, ease: [0.22, 1, 0.36, 1] as const },
})

export function ProfileScreen() {
  const fin = useFinance()
  const unread = useUnreadCount()
  const att = overallAttendance()
  const attPct = Math.round(att.rate * 100)
  const exam = upcomingExams()[0]
  const examStatus = useStore((s) => s.exam.status)
  const examSub =
    examStatus === 'submitted' || examStatus === 'ended'
      ? `تم تسليم اختبار ${exam.title}`
      : examStatus === 'live' || examStatus === 'paused'
        ? `اختبار ${exam.title} جارٍ الآن`
        : `${exam.title} · ${fmtRelative(exam.start)}`
  const inReview = fin.inReview.length

  return (
    <Screen title="حسابي" trailing={<IconButton icon={GearSix} label="الإعدادات" onPress={() => nav.push('settings')} />}>
      {/* ------------------------------- Header ------------------------------ */}
      <motion.div className="pf-head" {...fade(0)}>
        <Avatar name={STUDENT.fullName} size={76} ring />
        <div className="pf-head-text">
          <div className="row" style={{ gap: 8 }}>
            <span className="t-title2">{STUDENT.fullName}</span>
            <span className="pf-chip is-ok">{STUDENT.status}</span>
          </div>
          <div className="t-subhead ink-2">هندسة الحاسب · {STUDENT.levelName}</div>
          <div className="pf-head-meta">
            <span className="pf-id num">{STUDENT.id}</span>
            <DemoTag label="طالب تجريبي" />
          </div>
        </div>
      </motion.div>

      {/* ---------------------------- Digital ID ----------------------------- */}
      <motion.div {...fade(2)}>
        <Pass tone="blue" className="pf-id-pass" arc={false} onPress={() => nav.present('digitalId')}>
          <span className="pf-pass-arc" aria-hidden>
            <BrandArc size={300} stroke={11} color="rgba(222, 186, 116, 0.42)" />
          </span>
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <BpcLogo height={30} mono />
            <span className="pf-id-qr" aria-hidden>
              <QrCode size={30} weight="regular" />
            </span>
          </div>
          <div className="pf-id-body">
            <span className="muted t-caption w6">البطاقة الجامعية الرقمية</span>
            <span className="pf-id-name">{STUDENT.fullName}</span>
            <span className="row" style={{ gap: 10 }}>
              <span className="pf-id-no num">{STUDENT.id}</span>
              <span className="muted t-caption">{STUDENT.campus}</span>
            </span>
          </div>
          <div className="pf-id-foot">
            <span>اضغط لعرض البطاقة كاملة</span>
            <span className="pf-id-cta">عرض</span>
          </div>
        </Pass>
      </motion.div>

      {/* ----------------------------- Quick stats --------------------------- */}
      <motion.div {...fade(3)}>
        <div className="pf-stats">
          <Pressable className="pf-stat" onPress={() => nav.push('studyPlan')} aria-label="الساعات المنجزة — الخطة الدراسية">
            <Ring value={PROGRESS.percent} size={50} stroke={5}>
              <span className="pf-stat-pct num">{Math.round(PROGRESS.percent * 100)}%</span>
            </Ring>
            <span className="pf-stat-v num">
              {PROGRESS.completed}
              <small>/{PROGRESS.total}</small>
            </span>
            <span className="pf-stat-l">ساعة منجزة</span>
          </Pressable>
          <Pressable className="pf-stat" onPress={() => nav.push('academic')} aria-label="المعدل التراكمي — السجل الأكاديمي">
            <Ring value={PROGRESS.gpa / 5} size={50} stroke={5} color="var(--tint)">
              <ChartLineUp size={18} weight="bold" className="c-tint" />
            </Ring>
            <span className="pf-stat-v num">
              {PROGRESS.gpa.toFixed(2)}
              <small>/5</small>
            </span>
            <span className="pf-stat-l">المعدل التراكمي</span>
          </Pressable>
          <Pressable className="pf-stat" onPress={() => nav.push('attendance')} aria-label="نسبة الحضور">
            <Ring value={att.rate} size={50} stroke={5} color="var(--teal)">
              <CheckSquareOffset size={18} weight="bold" style={{ color: 'var(--teal)' }} />
            </Ring>
            <span className="pf-stat-v num">{attPct}%</span>
            <span className="pf-stat-l">نسبة الحضور</span>
          </Pressable>
        </div>
        <div className="pf-stats-note">
          <DemoTag label="مؤشرات تجريبية" /> الخطة الدراسية (162 ساعة) رسمية؛ التقدم والمعدل والحضور للعرض.
        </div>
      </motion.div>

      {/* ---------------------------- Academic info -------------------------- */}
      <motion.div {...fade(4)}>
        <ListGroup header="بياناتي الأكاديمية">
          <ListRow
            icon={Buildings}
            tone="blue"
            title={STUDENT.college}
            subtitle={
              <span className="row wrap" style={{ gap: 6 }}>
                {STUDENT.department} · القبول {STUDENT.admitted}
                <OfficialTag compact source="bpc.edu.sa — اسم الكلية والبرنامج" />
              </span>
            }
            onPress={() => nav.push('program', { id: 'coe' })}
          />
          <ListRow icon={ChalkboardTeacher} tone="teal" title="المرشد الأكاديمي" subtitle="مواعيد الإرشاد واختيار مقررات الفصل القادم" onPress={() => nav.push('department', { id: STUDENT.advisorPlaceId })} />
        </ListGroup>
      </motion.div>

      {/* -------------------------------- Lists ------------------------------ */}
      <motion.div {...fade(5)}>
        <ListGroup header="الدراسة">
          <ListRow icon={SquaresFour} tone="blue" title="السجل الأكاديمي" subtitle="المعدل، الدرجات والمقررات" onPress={() => nav.push('academic')} />
          <ListRow icon={BookOpenText} tone="indigo" title="الخطة الدراسية" value={`${Math.round(PROGRESS.percent * 100)}%`} onPress={() => nav.push('studyPlan')} />
          <ListRow icon={Table} tone="teal" title="جدولي الدراسي" subtitle="محاضرات الأسبوع والقاعات" onPress={() => nav.push('schedule')} />
          <ListRow icon={ListChecks} tone="green" title="الحضور والغياب" value={`${attPct}%`} onPress={() => nav.push('attendance')} />
          <ListRow icon={CalendarBlank} tone="orange" title="التقويم الأكاديمي" onPress={() => nav.push('calendar')} />
        </ListGroup>
      </motion.div>

      <motion.div {...fade(6)}>
        <ListGroup header="المالية">
          <ListRow
            icon={Wallet}
            tone="gold"
            title="الرسوم الدراسية"
            subtitle={
              fin.settled
                ? 'رسوم الفصل مسددة بالكامل'
                : fin.next?.status === 'review'
                  ? 'إثبات السداد قيد المراجعة'
                  : fin.next
                    ? `${fin.next.title} يستحق ${daysLabel(daysUntil(fin.next.due))}`
                    : undefined
            }
            value={fin.settled ? <Badge tone="green">مسددة</Badge> : <span className="pf-due num">متبقٍ {fmtAmount(fin.remaining)}</span>}
            onPress={() => nav.push('finance')}
          />
          <ListRow
            icon={Paperclip}
            tone="slate"
            title="إرفاق إثبات السداد"
            subtitle={inReview ? `${inReview === 1 ? 'طلب واحد' : inReview === 2 ? 'طلبان' : `${inReview} طلبات`} قيد المراجعة` : 'ارفع إيصال الصندوق وتتبّع اعتماده'}
            accessory={inReview ? <Badge tone="orange">{inReview}</Badge> : undefined}
            onPress={() => nav.push('paymentProof')}
          />
        </ListGroup>
      </motion.div>

      <motion.div {...fade(7)}>
        <ListGroup header="الاختبارات">
          <ListRow icon={Exam} tone="red" title="مركز الاختبارات" subtitle={examSub} onPress={() => nav.go('exams')} />
        </ListGroup>
      </motion.div>

      <motion.div {...fade(8)}>
        <ListGroup header="الخدمات">
          <ListRow icon={SquaresFour} tone="teal" title="خدمات الطلاب" subtitle="الإدارات والمواعيد والطلبات" onPress={() => nav.push('services')} />
          <ListRow icon={ChatCircleDots} tone="orange" title="الشكاوى والمقترحات" onPress={() => nav.push('feedback')} />
          <ListRow icon={Umbrella} tone="indigo" title="المفقودات والمعثورات" onPress={() => nav.push('lostFound')} />
        </ListGroup>
      </motion.div>

      <motion.div {...fade(9)}>
        <ListGroup header="التطبيق">
          <ListRow icon={Bell} tone="red" title="الإشعارات" accessory={unread ? <span className="pf-count num">{unread}</span> : undefined} onPress={() => nav.push('notifications')} />
          <ListRow icon={GearSix} tone="slate" title="الإعدادات" subtitle="المظهر، الإشعارات، إمكانية الوصول" onPress={() => nav.push('settings')} />
          <ListRow icon={Info} tone="blue" title="عن التطبيق" subtitle="المصادر الرسمية ومصدر البيانات" onPress={() => nav.push('about')} />
        </ListGroup>
      </motion.div>

      <motion.div {...fade(10)}>
        <div className="list-group">
          <Pressable feedback="none" className="list-row is-pressable pf-signout" onPress={signOut}>
            <SignOut size={19} weight="bold" />
            <span>تسجيل الخروج</span>
          </Pressable>
        </div>
      </motion.div>

      <div className="pf-foot">
        <BpcLogo height={26} />
        <span className="en">BPC CAMPUS</span>
        <span>{APP_VERSION}</span>
      </div>
    </Screen>
  )
}
