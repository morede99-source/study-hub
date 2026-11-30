import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Briefcase, Buildings, CalendarBlank, Certificate, Clock, FilePdf, FileX, GraduationCap, Info, MapPin, Medal, Student, UserCircle, Wallet } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { Screen, Card, Chip, ListGroup, ListRow, SearchField, Badge, SectionHeader, KeyValue, EmptyState, Notice, Button, OfficialTag, ConceptTag } from '@/ui'
import { BUILDING_PHOTOS, CAMPUS_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { plural } from '@/lib/arabic'
import { normalize } from '@/lib/arabic'
import { fmtSAR } from '@/lib/time'
import { COLLEGES, PROGRAMS, programsOf, programById, collegeById, docsOf, CE_EXTRA, REGISTRATION_PAYMENT, SRC, PROGRESS, PROGRAM, type CollegeId, type Program } from './data'
import { CollegeIcon, Source, Pct, fadeUp, showSource, openDoc, nounFor, F_PROGRAM } from './parts'

const years = (y: number) => (y === 4.5 ? '4.5 سنوات' : `${y} ${y <= 10 ? 'سنوات' : 'سنة'}`)
const minLine = (p: Program) => (p.special ? <>موزونة <Pct v={70} /></> : <>ثانوية <Pct v={p.admission.hs} /></>)

/* ================================ Programs ================================ */
export function Programs() {
  const { college } = useParams<{ college?: CollegeId }>()
  const [sel, setSel] = useState<CollegeId | 'all'>(college && collegeById(college) ? college : 'all')
  const [q, setQ] = useState('')
  const nq = normalize(q)
  const filtered = useMemo(
    () => PROGRAMS.filter((p) => (sel === 'all' || p.college === sel) && (!nq || normalize(`${p.name} ${p.nameEn} ${collegeById(p.college)!.name}`).includes(nq))),
    [sel, nq],
  )
  const cols = COLLEGES.filter((c) => filtered.some((p) => p.college === c.id))

  return (
    <Screen title="الكليات والبرامج" subtitle="مرحلة البكالوريوس · العام الجامعي 1448 هـ">
      <motion.figure {...fadeUp(0)} className="ac-photo ac-photo-campus">
        <img src={CAMPUS_PHOTOS.aerial} alt="المدينة الجامعية لكليات بريدة الأهلية" draggable={false} />
        <figcaption>
          <span className="ac-photo-title">المدينة الجامعية</span>
          <span className="ac-photo-credit">{PHOTO_CREDIT}</span>
        </figcaption>
      </motion.figure>
      <motion.div {...fadeUp(0)} className="ac-prog-stats">
        <div>
          <b className="num">{COLLEGES.length}</b>
          <span>كليات</span>
        </div>
        <div>
          <b className="num">{PROGRAMS.length}</b>
          <span>{nounFor(PROGRAMS.length, F_PROGRAM)} للبكالوريوس</span>
        </div>
        <div>
          <b className="num ltr">4–7</b>
          <span>سنوات الدراسة</span>
        </div>
      </motion.div>

      <motion.div {...fadeUp(1)} className="col" style={{ gap: 12 }}>
        <SearchField value={q} onChange={setQ} placeholder="ابحث عن تخصص، مثل: تمريض أو Cyber" />
        <div className="hscroll ac-college-chips">
          <Chip selected={sel === 'all'} onPress={() => setSel('all')}>
            جميع الكليات
          </Chip>
          {COLLEGES.map((c) => (
            <Chip key={c.id} selected={sel === c.id} onPress={() => setSel(c.id)}>
              {c.short}
            </Chip>
          ))}
        </div>
      </motion.div>

      {sel === 'all' && !nq && (
        <motion.div {...fadeUp(2)} className="ac-college-grid">
          {COLLEGES.map((c) => (
            <button key={c.id} className="ac-college-card pressable" onClick={() => setSel(c.id)} aria-label={c.name}>
              <CollegeIcon id={c.id} size={46} />
              <div className="ac-college-card-name">{c.name}</div>
              <div className="t-caption ink-3">
                {plural(programsOf(c.id).length, ['برنامج واحد', 'برنامجان', 'برامج', 'برنامجاً'])}
                {c.buildingOfficial && (
                  <>
                    {' '}
                    · مبنى <span className="num">{c.building}</span>
                  </>
                )}
              </div>
            </button>
          ))}
        </motion.div>
      )}

      {cols.length === 0 && <EmptyState icon={Student} title="لا توجد نتائج" message={`لم نجد تخصصاً يطابق «${q}».`} />}

      {cols.map((c, ci) => (
        <motion.section key={c.id} {...fadeUp(3 + ci)}>
          <div className="ac-college-head">
            <CollegeIcon id={c.id} size={40} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="t-headline">{c.name}</div>
              <div className="t-caption ink-3 en">{c.nameEn}</div>
            </div>
          </div>
          <ListGroup>
            {filtered
              .filter((p) => p.college === c.id)
              .map((p) => (
                <ListRow
                  key={p.id}
                  title={
                    <span className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                      {p.name}
                      {p.mine && <Badge tone="gold">تخصصك</Badge>}
                    </span>
                  }
                  subtitle={
                    <span>
                      <span className="num">{years(p.years)}</span> · {p.gender}
                      {docsOf(p.id).some((d) => d.kind !== 'handbook') && <span className="ac-has-plan"> · خطة PDF</span>}
                    </span>
                  }
                  value={<span className="ac-min num">{minLine(p)}</span>}
                  onPress={() => nav.push('program', { id: p.id })}
                />
              ))}
          </ListGroup>
        </motion.section>
      ))}

      <Notice tone="slate" icon={Info}>
        «تفتح الشعبة في حال اكتمال الحد الأدنى من الطلبة لفتح الشعبة.» النسب المعروضة هي الحد الأدنى للقبول المبدئي، والقبول النهائي بالمفاضلة.
      </Notice>
      <Source>
        {SRC.majors.short} — إدارة القبول والمنح ·{' '}
        <button className="ac-inline-link pressable" onClick={() => showSource('التخصصات المتاحة 1448هـ', SRC.majors.url)}>
          عرض الرابط
        </button>
      </Source>
    </Screen>
  )
}

/* ============================== Program detail ============================ */
export function ProgramScreen() {
  const { id = 'coe' } = useParams<{ id?: string }>()
  const p = programById(id)
  if (!p)
    return (
      <Screen title="البرنامج" compact>
        <EmptyState icon={GraduationCap} title="البرنامج غير موجود" message="ربما تغيّر اسم البرنامج أو لم يعد مطروحاً." action={<Button size="sm" variant="tinted" onPress={() => nav.replace('programs')}>الكليات والبرامج</Button>} />
      </Screen>
    )
  const c = collegeById(p.college)!
  const photo = c.buildingOfficial ? BUILDING_PHOTOS[`b${c.building}`] : undefined
  const docs = docsOf(p.id)
  return (
    <Screen title={p.name} compact>
      <motion.div {...fadeUp(0)}>
        <Card className="ac-prog-hero">
          {photo && (
            <figure className="ac-photo ac-prog-photo">
              <img src={photo} alt={`مبنى ${c.building} — ${c.name}`} draggable={false} />
              <figcaption>
                <span className="ac-photo-title">
                  مبنى <span className="num">{c.building}</span> · {c.short}
                </span>
                <span className="ac-photo-credit">{PHOTO_CREDIT}</span>
              </figcaption>
            </figure>
          )}
          <div className="row" style={{ gap: 12, alignItems: 'center' }}>
            <CollegeIcon id={c.id} size={52} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="t-caption ink-3">{c.name}</div>
              <h1 className="t-title2">{p.name}</h1>
              <div className="t-footnote ink-2 en">{p.nameEn}</div>
            </div>
          </div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
            <Badge tone="blue" icon={Certificate}>بكالوريوس</Badge>
            <Badge tone="slate" icon={Clock}>{years(p.years)}</Badge>
            <Badge tone="slate" icon={Student}>{p.gender}</Badge>
            {p.mine && <Badge tone="gold" icon={GraduationCap}>تخصصك</Badge>}
          </div>
          {p.description && <p className="ac-prog-desc">«{p.description}»</p>}
          <div className="ac-source" style={{ marginTop: 10 }}>
            <OfficialTag compact />
            <span>صفحة البرنامج والتخصصات المتاحة 1448هـ — bpc.edu.sa</span>
          </div>
        </Card>
      </motion.div>

      {p.highlight && (
        <motion.div {...fadeUp(1)}>
          <Notice tone="green" icon={Medal} title="اعتماد وتوافق">
            «{p.highlight}»
          </Notice>
        </motion.div>
      )}

      <motion.section {...fadeUp(2)}>
        <SectionHeader title="عن البرنامج" />
        <Card>
          <KeyValue
            rows={[
              ...(p.degree ? [{ label: 'الدرجة', value: p.degree }] : []),
              { label: 'مدة الدراسة', value: years(p.years), hint: 'وفق التخصصات المتاحة 1448هـ' },
              { label: 'الساعات المعتمدة', value: p.credits ? `${p.credits} ساعة` : 'غير منشورة', hint: p.creditsNote },
              ...(p.established ? [{ label: 'تأسيس القسم', value: p.established, hint: p.establishedNote }] : []),
              { label: 'القبول', value: p.gender },
              ...(p.head ? [{ label: p.headRole ?? 'رئيس القسم', value: p.head }] : []),
            ]}
          />
        </Card>
      </motion.section>

      <motion.section {...fadeUp(3)} className="col" style={{ gap: 10 }}>
        <SectionHeader title="الخطة الدراسية" sub={docs.length ? 'الملفات الرسمية المنشورة على موقع الكليات' : undefined} />
        {p.mine && (
          <Card className="ac-myplan" onPress={() => nav.push('studyPlan')}>
            <div className="row" style={{ gap: 12 }}>
              <span className="ac-myplan-icon">
                <GraduationCap size={22} weight="fill" />
              </span>
              <div className="grow">
                <div className="t-subhead w6">الخطة التفاعلية وتقدّمك</div>
                <div className="t-caption ink-3">
                  10 فصول · خريطة المتطلبات · أنجزت <span className="num">{PROGRESS.completed}</span> من <span className="num">{PROGRAM.totalCredits}</span>
                </div>
              </div>
              <ArrowLeft size={18} weight="bold" className="c-tint" />
            </div>
          </Card>
        )}
        <ListGroup
          footer={
            p.mine
              ? 'الخطة التفاعلية مبنية على منهج البرنامج الرسمي، والتقدم فيها للطالب التجريبي.'
              : docs.length
                ? 'الخطة التفاعلية (الفصول والمتطلبات والتقدم) معروضة في هذا النموذج لبرنامج هندسة الحاسب كمثال، ويمكن تعميمها على بقية البرامج.'
                : 'يمكن طلب الخطة من القسم أو من إدارة القبول والمنح.'
          }
        >
          {docs.length ? (
            docs.map((d) => (
              <ListRow
                key={d.url}
                icon={FilePdf}
                tone={d.kind === 'handbook' ? 'slate' : 'blue'}
                title={d.title}
                subtitle={d.meta ? <span className={/[A-Za-z]/.test(d.meta) && !/[\u0600-\u06FF]/.test(d.meta) ? 'en' : undefined}>{d.meta}</span> : undefined}
                accessory={<OfficialTag compact />}
                onPress={() => openDoc(d.title, d.url)}
              />
            ))
          ) : (
            <ListRow icon={FileX} tone="slate" title="الخطة غير منشورة على الموقع" subtitle="لا يوجد ملف خطة دراسية لهذا البرنامج على bpc.edu.sa" chevron={false} />
          )}
        </ListGroup>
      </motion.section>

      {p.mine && (
        <motion.section {...fadeUp(3)}>
          <SectionHeader title="الرؤية والرسالة" />
          <Card>
            <div className="col" style={{ gap: 12 }}>
            <div>
              <div className="t-caption ink-3">الرؤية</div>
              <div className="t-subhead">{CE_EXTRA.vision}</div>
            </div>
            <div>
              <div className="t-caption ink-3">الرسالة</div>
              <div className="t-subhead">{CE_EXTRA.mission}</div>
            </div>
            <div>
              <div className="t-caption ink-3">متطلبات التخرج</div>
              <div className="t-subhead">{CE_EXTRA.graduation}</div>
            </div>
            </div>
          </Card>
        </motion.section>
      )}

      <motion.section {...fadeUp(4)}>
        <SectionHeader title="شروط القبول" sub="الحد الأدنى لطلاب الثانوية العامة" />
        <Card>
          {p.special ? (
            <div className="t-subhead">{p.special}</div>
          ) : (
            <div className="ac-adm">
              <div>
                <b className="num">{p.admission.hs}%</b>
                <span>نسبة الثانوية</span>
              </div>
              <div>
                <b className="num">{p.admission.tahsili ? `${p.admission.tahsili}%` : '—'}</b>
                <span>اختبار التحصيلي</span>
              </div>
              <div>
                <b className="num">{p.admission.qudrat ? `${p.admission.qudrat}%` : '—'}</b>
                <span>اختبار القدرات</span>
              </div>
            </div>
          )}
          <div className="ac-adm-q">
            <div className="t-caption ink-3">المؤهل المطلوب للالتحاق</div>
            <div className="t-footnote">{p.qualification}</div>
          </div>
          <div className="t-caption ink-3" style={{ marginTop: 8 }}>
            الشروط أعلاه هي الحد الأدنى للقبول المبدئي، والقبول النهائي بالمفاضلة وفقاً لعدد المقاعد المتاحة.
          </div>
        </Card>
      </motion.section>

      <motion.section {...fadeUp(5)}>
        <SectionHeader title="الرسوم الدراسية للفصل" sub="العام الجامعي 1448 هـ" />
        <Card className="ac-fee">
          <div className="ac-fee-main">
            <div>
              <div className="t-caption ink-3">بعد خصم المنحة الجزئية</div>
              <div className="ac-fee-amount num">{fmtSAR(p.fee.after)}</div>
              <div className="t-caption ink-3">للفصل الدراسي الواحد</div>
            </div>
            <Badge tone="green">
              منحة <span className="ltr">{p.fee.pct}</span>
            </Badge>
          </div>
          <div className="ac-fee-bar">
            <span style={{ flexGrow: p.fee.after }} />
            <span className="is-grant" style={{ flexGrow: p.fee.grant }} />
          </div>
          <KeyValue
            rows={[
              { label: 'الرسوم الفصلية', value: fmtSAR(p.fee.semester) },
              { label: 'المنحة الجزئية من الكليات', value: `− ${fmtSAR(p.fee.grant)}` },
              { label: 'الدفعة المطلوبة عند التسجيل', value: fmtSAR(REGISTRATION_PAYMENT), hint: 'تحسب ضمن رسوم الفصل' },
            ]}
          />
          <div className="t-caption ink-3">يُسدَّد باقي المبلغ على أقساط، بشرط سداد كامل رسوم الفصل قبل تنزيل جدول الفصل التالي. يستمر دعم الكليات بشرط الانتظام في السداد.</div>
          {p.mine && (
            <Button variant="tinted" size="sm" icon={Wallet} onPress={() => nav.push('finance')}>
              حسابي المالي
            </Button>
          )}
        </Card>
        <div style={{ marginTop: 10 }}>
          <Source>{SRC.majors.short} — جدول الرسوم والمنح الجزئية</Source>
        </div>
      </motion.section>

      {p.mine && (
        <motion.section {...fadeUp(6)}>
          <ListGroup header="الفرص الوظيفية للخريجين" footer="كما وردت في صفحة برنامج هندسة الحاسب.">
            <div className="ac-careers">
              {CE_EXTRA.careers.map((x) => (
                <span key={x}>
                  <Briefcase size={13} weight="bold" />
                  {x}
                </span>
              ))}
            </div>
          </ListGroup>
        </motion.section>
      )}

      <motion.div {...fadeUp(7)}>
        <ListGroup header="الكلية">
          <ListRow leading={<CollegeIcon id={c.id} size={30} />} title={c.name} subtitle={c.vision} wrap chevron={false} />
          <ListRow
            icon={Buildings}
            tone="slate"
            title={`مبنى ${c.building}`}
            subtitle={c.buildingOfficial ? 'رقم المبنى مؤكَّد بلوحة المبنى في الصور الرسمية' : c.buildingNote ? `${c.buildingNote} — الموقع على الخريطة تصوري` : 'موقع تصوري على خريطة الحرم'}
            wrap={!!c.buildingNote}
            accessory={c.buildingOfficial ? <OfficialTag compact /> : <ConceptTag label="تصوري" />}
            onPress={() => nav.go('map', 'building', { id: `b${c.building}` })}
          />
          {p.college === 'eit' && <ListRow icon={UserCircle} tone="blue" title="الإرشاد الأكاديمي — كلية الهندسة" subtitle="مبنى 2 · الدور الأرضي" onPress={() => nav.go('map', 'place', { id: 'advising-eit' })} />}
          <ListRow icon={CalendarBlank} tone="teal" title="إدارة القبول والمنح" subtitle="استفسارات القبول والتحويل" onPress={() => nav.push('department', { id: 'admissions' })} />
          <ListRow icon={MapPin} tone="gold" title="كل الكليات والبرامج" onPress={() => nav.push('programs', { college: c.id })} />
        </ListGroup>
      </motion.div>
    </Screen>
  )
}
