import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, CaretLeft, DotsThreeCircle, Info, Lightbulb, Microphone, NotePencil, Translate } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { Button, Chip, IconButton, IconTile, Pressable, Screen, TypingDots } from '@/ui'
import { STUDENT } from '@/data/student'
import { fmtDayMonth, fmtTime, fmtWeekday, greeting } from '@/lib/time'
import { chat, useChat, type Msg } from './chat'
import { SUGGESTIONS, SUGGEST_CATS, type SuggestCat } from './engine'
import { BlockView, Capabilities, ICONS, ProvTag, enter, isVisual, run } from './blocks'
import { Orb } from './Orb'
import type { Act, Answer, Block, Prov } from './types'

/* ============================================================================
   «مساعد كليات بريدة» — conversational screen (tab root)
   ========================================================================== */

export function AssistantScreen() {
  const { ask, _n, fresh } = useParams<{ ask?: string; _n?: number; fresh?: number }>()
  const msgs = useChat((s) => s.msgs)
  const turn = useChat((s) => s.turn)
  const lastPhase = useChat((s) => {
    for (let i = s.msgs.length - 1; i >= 0; i--) {
      const m = s.msgs[i]
      if (m.role === 'bot') return m.phase
    }
    return undefined
  })
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [screenEl, setScreenEl] = useState<HTMLElement | null>(null)

  useLayoutEffect(() => setScreenEl((rootRef.current?.closest('.screen') as HTMLElement) ?? null), [])

  // presenter: nav.go('assistant', 'assistant', { fresh }) opens a NEW conversation once per value
  // (layout effect: the old thread never paints)
  useLayoutEffect(() => {
    if (fresh != null) chat.freshStart(String(fresh))
  }, [fresh])

  // deep link: nav.go('assistant', 'assistant', { ask, _n }) asks once per _n
  useEffect(() => {
    if (ask) chat.autoAsk(String(_n ?? ask), ask)
  }, [ask, _n])

  useScrollPin(rootRef, turn, lastPhase === 'done')

  const send = (t = text) => {
    if (chat.send(t)) setText('')
  }

  const newChat = () => {
    setMenu(false)
    nav.alert({
      title: 'بدء محادثة جديدة؟',
      message: 'سيتم مسح المحادثة الحالية مع المساعد.',
      actions: [
        { label: 'إلغاء', style: 'cancel' },
        { label: 'محادثة جديدة', style: 'destructive', onPress: () => chat.reset() },
      ],
    })
  }

  return (
    <Screen
      title="مساعد كليات بريدة"
      backTitle="المساعد"
      compact
      trailing={
        <>
          {msgs.length > 0 && <IconButton icon={NotePencil} label="محادثة جديدة" onPress={newChat} />}
          <IconButton icon={DotsThreeCircle} label="خيارات المساعد" onPress={() => setMenu((v) => !v)} />
        </>
      }
      footer={<Composer value={text} onChange={setText} onSend={() => send()} inputRef={inputRef} />}
    >
      <div ref={rootRef} className="as-root">
        {msgs.length === 0 ? <Welcome onAsk={send} /> : <Thread msgs={msgs} />}
        <p className="as-disclaimer">
          <Info size={13} weight="fill" />
          المساعد في النموذج الأولي يعمل بمنطق محلي تجريبي — لا يتصل بخدمات ذكاء اصطناعي
        </p>
      </div>
      {screenEl &&
        createPortal(
          <AnimatePresence>
            {menu && (
              <Menu
                hasChat={msgs.length > 0}
                onClose={() => setMenu(false)}
                onNew={newChat}
                onExamples={() => {
                  setMenu(false)
                  nav.openSheet('assistantExamples', { title: 'أمثلة للأسئلة' })
                }}
                onAbout={() => {
                  setMenu(false)
                  nav.openSheet('assistantAbout', { title: 'عن المساعد' })
                }}
              />
            )}
          </AnimatePresence>,
          screenEl,
        )}
    </Screen>
  )
}

/* ------------------------------ Scroll pinning ---------------------------- */
/** After the user sends, bring their message to the top and follow the answer as it grows.
 *  Once the answer is complete, make sure its action buttons clear the composer. */
function useScrollPin(rootRef: RefObject<HTMLDivElement>, turn: number, lastDone: boolean) {
  const first = useRef(true)
  const target = useRef<number | null>(null)
  const active = useRef(false)
  const until = useRef(0)

  const scrollerOf = () => (rootRef.current?.closest('.screen-scroll') as HTMLElement | null) ?? null
  const apply = (smooth: boolean) => {
    const scroller = scrollerOf()
    if (!active.current || !scroller || target.current == null || !scroller.clientHeight || Date.now() > until.current) return
    const max = scroller.scrollHeight - scroller.clientHeight
    const top = Math.max(0, Math.min(target.current, max))
    if (Math.abs(scroller.scrollTop - top) > 1) scroller.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
  }

  useLayoutEffect(() => {
    const root = rootRef.current
    const scroller = scrollerOf()
    if (!root || !scroller) return
    const users = root.querySelectorAll<HTMLElement>('.as-user')
    const last = users[users.length - 1]
    const navH = (scroller.parentElement?.querySelector('.navbar') as HTMLElement | null)?.offsetHeight ?? 90
    const topOf = (el: HTMLElement) => el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - navH - 14
    if (first.current) {
      first.current = false
      // returning to an existing conversation: show the latest question and its answer
      if (last) scroller.scrollTop = topOf(last)
      return
    }
    if (!last) {
      active.current = false
      scroller.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    target.current = topOf(last)
    active.current = true
    until.current = Date.now() + 14000
    apply(true)
    const ro = new ResizeObserver(() => apply(false))
    ro.observe(root)
    const stop = () => {
      active.current = false
    }
    scroller.addEventListener('wheel', stop, { passive: true })
    scroller.addEventListener('touchmove', stop, { passive: true })
    return () => {
      ro.disconnect()
      scroller.removeEventListener('wheel', stop)
      scroller.removeEventListener('touchmove', stop)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, rootRef])

  useEffect(() => {
    if (!lastDone) return
    // wait for the answer card's entrance animation to settle
    const id = window.setTimeout(() => {
      const root = rootRef.current
      const scroller = scrollerOf()
      if (!root || !scroller || !active.current || target.current == null) return
      const bots = root.querySelectorAll<HTMLElement>('.as-bot')
      const acts = bots[bots.length - 1]?.querySelector<HTMLElement>('.as-actions, .as-actions-inline')
      if (!acts) return
      const footer = scroller.parentElement?.querySelector<HTMLElement>('.screen-footer')
      const limit = (footer ? footer.getBoundingClientRect().top : scroller.getBoundingClientRect().bottom) - 14
      const over = acts.getBoundingClientRect().bottom - limit
      if (over > 1) {
        target.current = scroller.scrollTop + over
        until.current = Date.now() + 6000
        apply(true)
      }
    }, 480)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastDone, turn])
}

/* --------------------------------- Welcome -------------------------------- */
function Welcome({ onAsk }: { onAsk: (q: string) => void }) {
  const [cat, setCat] = useState<SuggestCat | 'all'>('all')
  const list = cat === 'all' ? SUGGESTIONS.filter((s) => s.featured) : SUGGESTIONS.filter((s) => s.cat === cat)
  const now = new Date()
  return (
    <div className="as-welcome">
      <div className="as-hero">
        <div className="as-aurora" aria-hidden />
        <Orb size={82} arc />
        <div className="as-hero-kicker">
          {greeting(now)} · {fmtWeekday(now)} {fmtDayMonth(now)}
        </div>
        <h1 className="as-hero-title">
          أهلاً {STUDENT.firstName}،<br />
          كيف أقدر أساعدك؟
        </h1>
        <p className="as-hero-sub">اسألني عن القاعات والإدارات، اختباراتك وجدولك، خطتك الدراسية والرسوم — بالعربي أو English.</p>
      </div>

      <div className="as-cats hscroll" role="tablist" aria-label="تصنيفات الأسئلة">
        {SUGGEST_CATS.map((c) => (
          <Chip key={c.id} selected={cat === c.id} onPress={() => setCat(c.id)}>
            {c.label}
          </Chip>
        ))}
      </div>

      <div className="as-grid" key={cat}>
        {list.map((s, i) => {
          const I = ICONS[s.icon]
          return (
            <motion.div key={s.q} {...enter(i)} className={list.length % 2 && i === list.length - 1 ? 'as-grid-wide' : undefined}>
              <Pressable className="as-q" onPress={() => onAsk(s.q)}>
                <span className="as-q-top">
                  <IconTile icon={I} tone={s.tone} size={28} />
                  {cat === 'all' && <span className="as-q-hint">{s.hint}</span>}
                </span>
                <span className="as-q-text" dir="auto">
                  {s.q}
                </span>
              </Pressable>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/* --------------------------------- Thread --------------------------------- */
function Thread({ msgs }: { msgs: Msg[] }) {
  const lastBot = [...msgs].reverse().find((m) => m.role === 'bot')?.id
  return (
    <div className="as-thread">
      <div className="as-daysep">
        <Orb size={34} />
        <span className="t-footnote w6">مساعد كليات بريدة</span>
        <span className="t-caption ink-3">اليوم {fmtTime(new Date(msgs[0].at))}</span>
      </div>
      {msgs.map((m) =>
        m.role === 'user' ? (
          <motion.div key={m.id} className="as-user" initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
            <span dir="auto">{m.text}</span>
          </motion.div>
        ) : (
          <BotMessage key={m.id} m={m} isLast={m.id === lastBot} />
        ),
      )}
    </div>
  )
}

/* -------------------------- Streaming answer text ------------------------- */
interface Tok {
  t: string
  b: boolean
}
function tokenize(lead: string): Tok[] {
  const out: Tok[] = []
  for (const part of lead.split(/(\*\*[^*]+\*\*)/)) {
    if (!part) continue
    const b = part.startsWith('**')
    const txt = b ? part.slice(2, -2) : part
    for (const w of txt.split(/(?<=\s)/)) if (w) out.push({ t: w, b })
  }
  return out
}

/** mostly-Latin text (English replies render left-to-right) */
const isLatinText = (t: string) => (t.match(/[A-Za-z]/g)?.length ?? 0) > (t.match(/[\u0600-\u06FF]/g)?.length ?? 0)

function Lead({ toks, n, streaming, ltr }: { toks: Tok[]; n: number; streaming: boolean; ltr?: boolean }) {
  return (
    <p className="as-lead" dir={ltr ? 'ltr' : undefined}>
      {toks.slice(0, n).map((k, i) => (k.b ? <b key={i}>{k.t}</b> : <span key={i}>{k.t}</span>))}
      {streaming && <span className="as-caret" aria-hidden />}
    </p>
  )
}

/* ------------------------------- Bot message ------------------------------ */
function BotMessage({ m, isLast }: { m: Extract<Msg, { role: 'bot' }>; isLast: boolean }) {
  const a = m.answer
  const toks = useMemo(() => tokenize(a.lead), [a.lead])
  const [n, setN] = useState(m.phase === 'done' ? toks.length : 0)

  useEffect(() => {
    if (m.phase === 'done') {
      setN(toks.length)
      return
    }
    if (m.phase !== 'streaming') return
    let i = 0
    let doneTimer = 0
    const id = window.setInterval(() => {
      i += Math.random() < 0.3 ? 2 : 1
      setN(Math.min(i, toks.length))
      if (i >= toks.length) {
        window.clearInterval(id)
        doneTimer = window.setTimeout(() => chat.setPhase(m.id, 'done'), 160)
      }
    }, 40)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(doneTimer)
    }
  }, [m.phase, m.id, toks.length])

  if (m.phase === 'thinking') {
    return (
      <motion.div className="as-bot" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <BotHead thinking />
        <div className="as-typing" role="status">
          <TypingDots />
          <span>{a.thinking}</span>
        </div>
      </motion.div>
    )
  }

  const done = m.phase === 'done'
  const leadEn = !!a.en && isLatinText(a.lead)
  return (
    <div className="as-bot">
      <BotHead en={a.en} leadEn={leadEn} />
      <Lead toks={toks} n={n} streaming={!done} ltr={leadEn} />
      {done && <AnswerBody a={a} isLast={isLast} />}
    </div>
  )
}

function BotHead({ thinking, en, leadEn }: { thinking?: boolean; en?: boolean; leadEn?: boolean }) {
  return (
    <div className="as-bot-head">
      <Orb size={22} thinking={thinking} />
      <span>المساعد</span>
      {en && (
        <span className="as-en-chip">
          <Translate size={12} weight="bold" />
          {leadEn ? <span className="en">English</span> : 'فهمت سؤالك بالإنجليزية'}
        </span>
      )}
    </div>
  )
}

function AnswerBody({ a, isLast }: { a: Answer; isLast: boolean }) {
  const caps = a.blocks.some((b) => b.k === 'capabilities')
  const content = a.blocks.filter((b) => b.k !== 'capabilities')
  // Apple-Maps-style place card: visual + key facts first, then the actions, then details
  let top: Block[] = content.filter((b) => isVisual(b) || b.k === 'facts')
  let rest = content.filter((b) => !isVisual(b) && b.k !== 'facts')
  if (!top.length && rest.length) {
    top = rest.slice(0, 1)
    rest = rest.slice(1)
  }
  const hasCard = content.length > 0
  const kinds = [...new Set(a.sources.map((s) => s.kind))] as Prov['kind'][]
  let i = 0
  return (
    <>
      {hasCard && (
        <motion.div className="as-card" {...enter(i++)}>
          {top.map((b, k) => (
            <BlockView key={`t${k}`} b={b} />
          ))}
          {a.actions.length > 0 && <Actions acts={a.actions} />}
          {rest.map((b, k) => (
            <BlockView key={`r${k}`} b={b} />
          ))}
        </motion.div>
      )}
      {caps && (
        <motion.div {...enter(i++)}>
          <Capabilities />
        </motion.div>
      )}
      {!hasCard && a.actions.length > 0 && (
        <motion.div className="as-actions-inline" {...enter(i++)}>
          {a.actions.map((x) => (
            <Button key={x.label} variant={x.primary ? 'filled' : 'tinted'} size="sm" icon={ICONS[x.icon]} onPress={() => run(x.to)} className="as-btn2">
              {x.label}
            </Button>
          ))}
        </motion.div>
      )}
      {a.related.length > 0 && (
        <motion.div className="as-related" {...enter(i++)}>
          <div className="as-related-label">خدمات ذات صلة</div>
          <div className="as-related-row hscroll">
            {a.related.map((r) => {
              const I = ICONS[r.icon]
              return (
                <Pressable key={r.label} className="as-chip" onPress={() => run(r.to)}>
                  <I size={15} weight="duotone" />
                  <span>{r.label}</span>
                </Pressable>
              )
            })}
          </div>
        </motion.div>
      )}
      {kinds.length > 0 && (
        <motion.div {...enter(i++)}>
          <Pressable feedback="dim" className="as-source" onPress={() => nav.openSheet('assistantSources', { title: 'مصادر الإجابة', sources: a.sources })} aria-label="عرض مصادر الإجابة">
            <span className="ink-3">المصدر:</span>
            {kinds.map((k) => (
              <ProvTag key={k} kind={k} />
            ))}
            <CaretLeft size={12} weight="bold" className="ink-3" />
          </Pressable>
        </motion.div>
      )}
      {isLast && a.followups.length > 0 && (
        <motion.div className="as-followups" {...enter(i++)}>
          {a.followups.map((f) => (
            <Pressable key={f} className="as-follow" onPress={() => chat.send(f)}>
              <span dir="auto">{f}</span>
            </Pressable>
          ))}
        </motion.div>
      )}
    </>
  )
}

function Actions({ acts }: { acts: Act[] }) {
  const primary = acts.find((x) => x.primary) ?? acts[0]
  const rest = acts.filter((x) => x !== primary)
  return (
    <div className="as-actions">
      <Button full variant="filled" icon={ICONS[primary.icon]} onPress={() => run(primary.to)}>
        {primary.label}
      </Button>
      {rest.length > 0 && (
        <div className="as-actions-row" style={{ gridTemplateColumns: `repeat(${rest.length}, minmax(0, 1fr))` }}>
          {rest.map((x) => (
            <Button key={x.label} variant="tinted" size="sm" icon={ICONS[x.icon]} onPress={() => run(x.to)} className="as-btn2">
              {x.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

/* -------------------------------- Composer -------------------------------- */
function Composer({ value, onChange, onSend, inputRef }: { value: string; onChange: (v: string) => void; onSend: () => void; inputRef: RefObject<HTMLInputElement> }) {
  const can = value.trim().length > 0
  return (
    <form
      className="as-composer"
      onSubmit={(e) => {
        e.preventDefault()
        onSend()
      }}
    >
      <Pressable
        feedback="scale"
        className="as-mic"
        aria-label="إدخال صوتي"
        onPress={() => nav.toast({ title: 'الإدخال الصوتي غير متاح في النموذج الأولي', body: 'اكتب سؤالك أو اختر من الاقتراحات.', tone: 'info' })}
      >
        <Microphone size={20} weight="regular" />
      </Pressable>
      <label className="as-input-wrap">
        <input
          ref={inputRef}
          className="as-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="اسأل عن قاعة، مكتب، اختبار…"
          dir={/^[\s\d]*[A-Za-z]/.test(value) ? 'ltr' : 'rtl'}
          enterKeyHint="send"
          autoComplete="off"
          aria-label="اكتب سؤالك للمساعد"
        />
        <Pressable feedback="scale" className={['as-send', can ? 'is-on' : ''].join(' ')} disabled={!can} onPress={onSend} aria-label="إرسال">
          <ArrowUp size={17} weight="bold" />
        </Pressable>
      </label>
    </form>
  )
}

/* ---------------------------------- Menu ---------------------------------- */
function Menu({ hasChat, onClose, onNew, onExamples, onAbout }: { hasChat: boolean; onClose: () => void; onNew: () => void; onExamples: () => void; onAbout: () => void }) {
  return (
    <div className="as-menu-layer">
      <motion.div className="as-menu-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div className="as-menu" role="menu" initial={{ opacity: 0, scale: 0.86 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 520, damping: 36 }}>
        <Pressable feedback="none" className="as-menu-item" role="menuitem" disabled={!hasChat} onPress={onNew}>
          <span>محادثة جديدة</span>
          <NotePencil size={19} />
        </Pressable>
        <Pressable feedback="none" className="as-menu-item" role="menuitem" onPress={onExamples}>
          <span>أمثلة للأسئلة</span>
          <Lightbulb size={19} />
        </Pressable>
        <div className="as-menu-sep" />
        <Pressable feedback="none" className="as-menu-item" role="menuitem" onPress={onAbout}>
          <span>عن المساعد</span>
          <Info size={19} />
        </Pressable>
      </motion.div>
    </div>
  )
}
