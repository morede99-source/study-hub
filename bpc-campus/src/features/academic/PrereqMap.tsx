import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, HandTap } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { Card, Button, Badge } from '@/ui'
import { courseByCode } from '@/data/studyplan'
import { splitReqs, nameAr, ancestorsOf, descendantsOf, unlocksOf, yearLabel, type PlanSemester, type TrainingOption } from './data'
import { STATUS } from './parts'

const COL_W = 92
const NODE_W = 78
const NODE_H = 34
const ROW_H = 44
const HEAD_H = 40
const PAD = 10

interface Node {
  key: string
  code: string
  slot: boolean
  x: number
  y: number
  status: PlanSemester['courses'][number]['status']
  col: number
}

/** Interactive prerequisite graph of the whole plan (semester columns, RTL). */
export function PrereqMap({ sems }: { sems: PlanSemester[]; option?: TrainingOption }) {
  const [sel, setSel] = useState<string>('COE325')
  const scrollRef = useRef<HTMLDivElement>(null)

  const { nodes, edges, width, height, cols } = useMemo(() => {
    const ncol = sems.length
    const width = ncol * COL_W + PAD * 2
    const maxRows = Math.max(...sems.map((s) => s.courses.length))
    const height = HEAD_H + maxRows * ROW_H + PAD
    const nodes: Node[] = []
    const byCode = new Map<string, Node>()
    sems.forEach((s, ci) => {
      const x = width - PAD - (ci + 1) * COL_W + (COL_W - NODE_W) / 2
      s.courses.forEach((c, ri) => {
        const slot = /xxx$/i.test(c.code)
        const n: Node = { key: c.key, code: c.code, slot, x, y: HEAD_H + ri * ROW_H, status: c.status, col: ci }
        nodes.push(n)
        if (!slot && !byCode.has(c.code)) byCode.set(c.code, n)
      })
    })
    const edges: { from: Node; to: Node; id: string }[] = []
    for (const n of nodes) {
      if (n.slot) continue
      const c = courseByCode(n.code)
      if (!c) continue
      for (const p of splitReqs(c).courses) {
        const from = byCode.get(p)
        if (from && from.col < n.col) edges.push({ from, to: n, id: `${p}>${n.code}` })
      }
    }
    const cols = sems.map((s, ci) => ({ x: width - PAD - (ci + 1) * COL_W, s }))
    return { nodes, edges, width, height, cols }
  }, [sems])

  const anc = useMemo(() => new Set(ancestorsOf(sel).flat()), [sel])
  const desc = useMemo(() => new Set(descendantsOf(sel)), [sel])
  const inChain = (code: string) => code === sel || anc.has(code) || desc.has(code)
  const edgeTone = (a: string, b: string) =>
    (b === sel && anc.has(a)) || (anc.has(a) && anc.has(b)) ? 'is-anc' : (a === sel && desc.has(b)) || (desc.has(a) && desc.has(b)) ? 'is-desc' : ''

  // on open: bring the selected course into view (RTL scroll: 0 = right edge, negative to the left)
  useEffect(() => {
    const el = scrollRef.current
    const n = nodes.find((x) => x.code === sel)
    if (!el || !n) return
    const maxScroll = el.scrollWidth - el.clientWidth
    const left = Math.max(0, Math.min(maxScroll, n.x + NODE_W / 2 - el.clientWidth * 0.62))
    el.scrollLeft = left - maxScroll
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes])

  const c = courseByCode(sel)
  const node = nodes.find((n) => n.code === sel)
  const st = node ? STATUS[node.status] : STATUS.elective
  const direct = unlocksOf(sel)
  const reqs = c ? splitReqs(c).courses : []

  // year bands
  const bands = useMemo(() => {
    const out: { year: number; x1: number; x2: number }[] = []
    cols.forEach((col) => {
      const last = out[out.length - 1]
      if (last && last.year === col.s.year) last.x1 = col.x
      else out.push({ year: col.s.year, x1: col.x, x2: col.x + COL_W })
    })
    return out
  }, [cols])

  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="col" style={{ gap: 12 }}>
      <div className="ac-map-hint">
        <HandTap size={16} weight="bold" />
        اضغط على أي مقرر لعرض سلسلة متطلباته وما يفتحه · اسحب أفقياً لاستعراض الفصول
      </div>
      <Card padded={false} className="ac-map-card">
        <div className="ac-map-scroll" ref={scrollRef}>
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="ac-map" role="img" aria-label="خريطة متطلبات الخطة الدراسية">
            {bands.map((b, i) => (
              <g key={b.year}>
                {i % 2 === 0 && <rect x={b.x1} y={0} width={b.x2 - b.x1} height={height} className="ac-map-band" />}
                <text x={(b.x1 + b.x2) / 2} y={14} className="ac-map-year" textAnchor="middle">
                  {yearLabel(b.year)}
                </text>
              </g>
            ))}
            {cols.map((col) => (
              <text key={col.s.key} x={col.x + COL_W / 2} y={30} className={['ac-map-col', col.s.status === 'in-progress' ? 'is-now' : ''].join(' ')} textAnchor="middle">
                {col.s.term === 'summer' ? 'صيفي' : `ف${col.s.level}`}
              </text>
            ))}
            {edges.map((e) => {
              const x1 = e.from.x
              const y1 = e.from.y + NODE_H / 2
              const x2 = e.to.x + NODE_W
              const y2 = e.to.y + NODE_H / 2
              const mx = (x1 + x2) / 2
              const tone = edgeTone(e.from.code, e.to.code)
              const on = tone !== ''
              return <path key={e.id} d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`} className={['ac-map-edge', on ? tone : 'is-dim'].join(' ')} />
            })}
            {nodes.map((n) => {
              const on = n.slot ? false : inChain(n.code)
              const cls = ['ac-map-node', STATUS[n.status].css, n.slot ? 'is-slot' : '', n.code === sel ? 'is-sel' : '', anc.has(n.code) ? 'is-anc' : '', desc.has(n.code) ? 'is-desc' : '', on ? '' : 'is-dim'].join(' ')
              return (
                <g key={n.key} className={cls} transform={`translate(${n.x} ${n.y})`} onClick={n.slot ? undefined : () => setSel(n.code)} role={n.slot ? undefined : 'button'} aria-label={n.slot ? 'مقرر اختياري' : n.code}>
                  <rect width={NODE_W} height={NODE_H} rx={9} />
                  <text x={NODE_W / 2} y={NODE_H / 2 + 4} textAnchor="middle">
                    {n.slot ? 'اختياري' : n.code}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
        <div className="ac-map-legend">
          <span className="is-done"><i />مكتمل</span>
          <span className="is-now"><i />الحالي</span>
          <span className="is-left"><i />متبقٍ</span>
          <span className="is-anc"><i />متطلب سابق</span>
          <span className="is-desc"><i />يفتحه</span>
        </div>
      </Card>

      {c && (
        <motion.div key={sel} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
          <Card className="ac-map-info">
            <div className="row between" style={{ alignItems: 'flex-start', gap: 10 }}>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-caption ink-3 en">{c.code} · {c.name_en}</div>
                <div className="t-headline">{nameAr(c)}</div>
              </div>
              <Badge tone={st.tone}>{st.label}</Badge>
            </div>
            <div className="ac-map-facts">
              <div>
                <b className="num">{reqs.length}</b>
                <span>متطلب مباشر</span>
              </div>
              <div>
                <b className="num">{anc.size}</b>
                <span>في السلسلة</span>
              </div>
              <div>
                <b className="num">{direct.length}</b>
                <span>يفتح مباشرة</span>
              </div>
              <div>
                <b className="num">{desc.size}</b>
                <span>يعتمد عليه</span>
              </div>
            </div>
            <Button variant="tinted" full iconEnd={ArrowLeft} onPress={() => nav.push('course', { code: sel })}>
              تفاصيل المقرر
            </Button>
          </Card>
        </motion.div>
      )}
    </motion.section>
  )
}
