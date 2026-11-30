import { ArrowSquareOut, Brain, ChatsCircle, LockKey, Path, Rocket, Scales, Translate } from '@phosphor-icons/react'
import { nav, store } from '@/app/store'
import { useParams } from '@/app/route'
import { ConceptTag, DemoTag, IconTile, ListGroup, ListRow, OfficialTag } from '@/ui'
import { chat } from './chat'
import { SUGGESTIONS, SUGGEST_CATS } from './engine'
import { ICONS, ProvTag } from './blocks'
import { Orb } from './Orb'
import type { Prov } from './types'

const askFromSheet = (q: string) => {
  nav.closeSheet()
  if (store.get().activeTab !== 'assistant') nav.go('assistant')
  window.setTimeout(() => chat.send(q), 260)
}

/** Sheet: example questions grouped by topic. */
export function AssistantExamples() {
  return (
    <div className="col" style={{ gap: 18, paddingTop: 4 }}>
      <p className="t-subhead ink-2">اضغط على أي سؤال لإرساله للمساعد. يمكنك أيضاً الكتابة باللهجة أو بالإنجليزية أو بأرقام عربية مثل ٢١١١.</p>
      {SUGGEST_CATS.filter((c) => c.id !== 'all').map((c) => (
        <ListGroup key={c.id} header={c.label}>
          {SUGGESTIONS.filter((s) => s.cat === c.id).map((s) => (
            <ListRow key={s.q} icon={ICONS[s.icon]} tone={s.tone} title={<span dir="auto">{s.q}</span>} onPress={() => askFromSheet(s.q)} />
          ))}
        </ListGroup>
      ))}
    </div>
  )
}

/** Sheet: what the assistant is, how it works, where the data comes from. */
export function AssistantAbout() {
  return (
    <div className="col" style={{ gap: 18, paddingTop: 4 }}>
      <div className="as-about-hero">
        <Orb size={64} arc />
        <div>
          <div className="t-title3 w7">مساعد كليات بريدة</div>
          <div className="t-footnote ink-2">مساعد افتراضي في تطبيق BPC Campus</div>
        </div>
      </div>
      <ListGroup header="ماذا يفهم؟">
        <ListRow icon={Translate} tone="blue" title="العربية والإنجليزية" subtitle="الفصحى واللهجة الخليجية («وين»، «أبي»، «بكرة»)، والأرقام العربية والإنجليزية، ويتحمّل الأخطاء الإملائية. ويرد بالإنجليزية على الأسئلة الأساسية." wrap />
        <ListRow icon={Scales} tone="green" title="اللوائح والأسئلة الشائعة" subtitle="أسئلة مثل «هل يمكن إعادة تصحيح ورقة الاختبار؟» أو «هل يمكنني تأجيل الدراسة؟» يجيب عنها من الأسئلة الشائعة واللوائح الرسمية مع ذكر المادة والمصدر." wrap />
        <ListRow icon={ChatsCircle} tone="indigo" title="سياق المحادثة" subtitle="يتذكر آخر مكان سألت عنه، فتقدر تسأل «كيف أوصل لها؟» أو «ورقمهم؟»." wrap />
        <ListRow icon={Path} tone="teal" title="إجابات قابلة للتنفيذ" subtitle="كل إجابة فيها الموقع على المخطط، وأزرار للملاحة والخدمات المرتبطة." wrap />
      </ListGroup>
      <ListGroup header="مصدر كل معلومة" footer="يظهر سطر «المصدر» أسفل كل إجابة — اضغط عليه لعرض الروابط.">
        <ListRow leading={<OfficialTag compact />} title="معلومات رسمية" subtitle="من موقع الكليات bpc.edu.sa: البرامج، الرسوم، شروط القبول، اللوائح، قنوات التواصل." wrap />
        <ListRow leading={<DemoTag label="تجريبي" />} title="بيانات توضيحية" subtitle="بيانات الطالب مراد: الجدول والاختبارات والتقدم الدراسي." wrap />
        <ListRow leading={<ConceptTag label="تصوري" />} title="مخطط تصوري" subtitle="مواقع المباني والقاعات وأرقامها — ليست مخططاً معمارياً رسمياً." wrap />
      </ListGroup>
      <ListGroup header="الخصوصية">
        <ListRow icon={LockKey} tone="green" title="يعمل محلياً بالكامل" subtitle="في النموذج الأولي يعمل المساعد بمنطق محلي تجريبي داخل الجهاز — لا يتصل بخدمات ذكاء اصطناعي ولا يرسل أي بيانات." wrap />
      </ListGroup>
      <ListGroup header="في الإصدار الفعلي (تصوّر)">
        <ListRow icon={Brain} tone="gold" title="نموذج لغوي تختاره الكليات" subtitle="يمكن ربط المساعد بنموذج لغوي توافق عليه الكليات، مقيّد بمصادرها الرسمية فقط." wrap />
        <ListRow icon={Rocket} tone="slate" title="الربط بالأنظمة" subtitle="بوابة الخدمات الإلكترونية (SIS) ومنصة Blackboard لعرض بيانات الطالب الحقيقية بعد تسجيل الدخول." wrap />
      </ListGroup>
    </div>
  )
}

/** Sheet: the sources behind one answer. */
export function AssistantSources() {
  const { sources = [] } = useParams<{ sources?: Prov[] }>()
  return (
    <div className="col" style={{ gap: 12, paddingTop: 4 }}>
      {sources.map((s, i) => (
        <div key={i} className="as-src-item">
          <IconTile icon={s.kind === 'official' ? ArrowSquareOut : s.kind === 'demo' ? ICONS.sparkle : ICONS.compass} tone={s.kind === 'official' ? 'green' : s.kind === 'demo' ? 'gold' : 'slate'} size={30} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 6, marginBottom: 3 }}>
              <ProvTag kind={s.kind} />
            </div>
            <div className="t-subhead w6">{s.title}</div>
            {s.kind === 'official' && <div className="as-src-url en">{s.url.replace(/^https?:\/\//, '')}</div>}
          </div>
        </div>
      ))}
      <p className="t-footnote ink-3" style={{ marginTop: 4 }}>
        المعلومات الرسمية منقولة من موقع كليات بريدة الأهلية كما نُشرت في تاريخ إعداد النموذج. راجع الموقع الرسمي للتأكد من آخر تحديث.
      </p>
    </div>
  )
}
