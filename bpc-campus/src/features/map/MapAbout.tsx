import { Buildings, Compass, Hash, MapTrifold, Ruler, SealCheck } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { motion } from 'framer-motion'
import { nav } from '@/app/store'
import { CAMPUS_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { Button, ConceptTag, OfficialTag } from '@/ui'

/* ============================================================================
   «عن خريطة الحرم» — what on the map is official and what is conceptual.
   Opened from the «مخطط تصوري» pill on the map (sheet).
   ========================================================================== */

interface Fact {
  icon: Icon
  title: string
  body: string
  official: boolean
  source?: string
}

const FACTS: Fact[] = [
  {
    icon: SealCheck,
    title: 'أسماء الكليات والإدارات',
    body: 'كما وردت في الموقع الرسمي للكليات والهيكل التنظيمي.',
    official: true,
    source: 'bpc.edu.sa',
  },
  {
    icon: Hash,
    title: 'أرقام المباني من 1 إلى 3',
    body: 'مبنى 1 للإدارة، ومبنى 2 لكلية الهندسة وتقنية المعلومات، ومبنى 3 لكلية الصيدلة وطب الأسنان — كما تظهر على لوحات المباني في الصور الرسمية.',
    official: true,
    source: 'bpc.edu.sa — صور المباني',
  },
  {
    icon: Buildings,
    title: 'أرقام المباني من 4 إلى 8',
    body: 'أرقام تصورية. المصادر الرسمية متعارضة لكلية العلوم الطبية التطبيقية: صفحة الكلية تذكر المبنى 4، وصفحات أقسامها ولوحة المبنى تذكر 5.',
    official: false,
  },
  {
    icon: MapTrifold,
    title: 'مواقع المباني والأدوار والقاعات',
    body: 'لا يوجد مخطط رسمي منشور للحرم؛ المواقع وأرقام القاعات والمسارات والمسافات توضيحية لأغراض العرض.',
    official: false,
  },
  {
    icon: Ruler,
    title: 'مساحة الحرم ومبانيه',
    body: 'مدينة جامعية بمساحة تصل إلى 250 ألف متر مربع، تضم 8 مبانٍ رئيسية إضافة إلى مبنى للمعامل وعيادات الأسنان.',
    official: true,
    source: 'bpc.edu.sa — النشأة والأهداف',
  },
]

export function MapAboutSheet() {
  return (
    <div className="mp-col mp-about">
      <figure className="mp-about-photo">
        <img src={CAMPUS_PHOTOS.aerial} alt="صورة جوية رسمية لحرم كليات بريدة الأهلية" draggable={false} />
        <figcaption>{PHOTO_CREDIT}</figcaption>
      </figure>
      <div className="mp-about-lead">
        <span className="mp-about-lead-icon">
          <Compass size={20} weight="fill" />
        </span>
        <p className="t-subhead">
          خريطة <b>تصورية</b> صُممت لأغراض العرض — وليست مخططاً معمارياً رسمياً. هذا ما يستند إلى مصادر رسمية وما هو توضيحي:
        </p>
      </div>
      <ul className="mp-about-list">
        {FACTS.map((f, i) => (
          <motion.li key={f.title} className="mp-about-item" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.035, duration: 0.3 }}>
            <span className={['mp-about-icon', f.official ? 'is-official' : 'is-concept'].join(' ')}>
              <f.icon size={18} weight="duotone" />
            </span>
            <div className="grow">
              <div className="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
                <span className="t-subhead w6">{f.title}</span>
                {f.official ? <OfficialTag compact source={f.source} /> : <ConceptTag label="تصوري" />}
              </div>
              <div className="t-footnote ink-2" style={{ marginTop: 2 }}>
                {f.body}
              </div>
            </div>
          </motion.li>
        ))}
      </ul>
      <Button full variant="tinted" onPress={() => nav.closeSheet()}>
        حسناً
      </Button>
    </div>
  )
}
