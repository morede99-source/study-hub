import { useMemo, useState } from 'react'
import { Buildings, Elevator, MapPin, ShareNetwork, SignOut, Stairs, Target, Toilet } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { ZoomableFloorPlan } from '@/components/FloorPlan'
import { KIND_LABEL, buildingByNumber, levelShort, roomByCode, type Room } from '@/data/campus'
import { Button, ConceptTag, EmptyState, KeyValue, ListGroup, ListRow, Screen, SegmentedControl } from '@/ui'
import { BuildingBadge, ConceptNote, PhoneSheet, shareLocation, toneCss } from './parts'
import { floorSummary, seatsLabel } from './lib'
import { plural } from '@/lib/arabic'

export function FloorPlanScreen() {
  const p = useParams<{ building: number | string; level?: number | string; highlight?: string }>()
  const b = buildingByNumber(Number(p.building))
  const initialLevel = Number(p.level ?? (p.highlight ? roomByCode(p.highlight)?.level : 0) ?? 0)
  const [level, setLevel] = useState(b?.floors.some((f) => f.level === initialLevel) ? initialLevel : 0)
  const [sel, setSel] = useState<Room | null>(null)
  const floor = b?.floors.find((f) => f.level === level)
  const highlight = p.highlight && roomByCode(p.highlight)?.level === level && roomByCode(p.highlight)?.building === b?.number ? p.highlight : undefined
  const rooms = useMemo(() => (floor ? [...floor.rooms].sort((a, c) => a.n - c.n) : []), [floor])

  if (!b || !floor)
    return (
      <Screen title="مخطط الدور">
        <EmptyState icon={Buildings} title="المخطط غير متوفر" message="لا يوجد مخطط لهذا المبنى أو الدور في النموذج." action={<Button variant="tinted" onPress={() => nav.pop()}>رجوع</Button>} />
      </Screen>
    )
  const color = toneCss(b.tone)

  return (
    <Screen title={`مبنى ${b.number} · ${floor.name}`} compact trailing={<ConceptTag />}>
      <div className="mp-fphead">
        <BuildingBadge b={b} size={40} />
        <div className="grow">
          <div className="t-headline">{b.name}</div>
          <div className="t-footnote ink-2">{floorSummary(b, level)}</div>
        </div>
      </div>

      <SegmentedControl
        options={b.floors.map((f) => ({
          value: String(f.level),
          label: (
            <span className="mp-seg">
              <b className="num">{levelShort(f.level)}</b>
              {f.name.replace('الدور ', '')}
            </span>
          ),
        }))}
        value={String(level)}
        onChange={(v) => {
          setLevel(Number(v))
          setSel(null)
        }}
      />

      <div className="mp-plan-wrap">
        <ZoomableFloorPlan key={`${b.number}-${level}`} building={b.number} level={level} highlight={highlight} selected={sel?.code} onRoomPress={setSel} height={highlight ? 300 : 262} focus={highlight ? 'room' : 'none'} maxFocusScale={2} />
        <div className="mp-plan-floorchip" style={{ color }}>
          <span className="num">{levelShort(level)}</span>
        </div>
      </div>

      <div className="mp-legend">
        <LegendItem icon={Stairs} label="درج" color="var(--ink-2)" />
        <LegendItem icon={Elevator} label="مصعد" color="var(--tint)" />
        <LegendItem icon={Toilet} label="دورات مياه" color="var(--ink-2)" />
        <LegendItem icon={SignOut} label="مخرج طوارئ" color="var(--green)" />
        <LegendItem icon={MapPin} label="وجهتك" color="var(--gold)" />
        <LegendItem icon={Target} label="المحدد" color="var(--tint)" />
      </div>
      <p className="t-footnote ink-3" style={{ margin: '-8px 4px 0' }}>
        اضغط على أي قاعة لعرض تفاصيلها. اسحب وكبّر بإصبعين لاستكشاف المخطط.
      </p>

      <ListGroup header={`قاعات ومرافق ${floor.name} (${plural(rooms.length, ['مساحة واحدة', 'مساحتان', 'مساحات', 'مساحة'])})`}>
        {rooms.map((r) => (
          <ListRow
            key={r.code}
            leading={<span className={['mp-code-chip num', r.code === highlight ? 'is-target' : ''].join(' ')}>{r.code}</span>}
            title={r.kind === 'lecture' ? 'قاعة محاضرات' : r.name}
            subtitle={r.kind === 'lecture' ? (r.capacity ? seatsLabel(r.capacity) : KIND_LABEL[r.kind]) : `${KIND_LABEL[r.kind]}${r.capacity ? ` · ${seatsLabel(r.capacity)}` : ''}`}
            onPress={() => setSel(r)}
          />
        ))}
      </ListGroup>
      <ConceptNote />

      <PhoneSheet
        open={!!sel}
        onClose={() => setSel(null)}
        title={sel ? `مبنى ${b.number} · ${floor.name}` : ''}
        footer={
          sel && (
            <div className="row" style={{ gap: 10 }}>
              <Button full size="lg" icon={MapPin} onPress={() => { const code = sel.code; setSel(null); nav.push('room', { code }) }}>
                اجعلها وجهتي
              </Button>
              <Button size="lg" variant="gray" icon={ShareNetwork} ariaLabel="مشاركة" onPress={() => shareLocation(`${sel.kind === 'lecture' ? `القاعة ${sel.code}` : sel.name} — مبنى ${b.number}`)} />
            </div>
          )
        }
      >
        {sel && (
          <div className="mp-col">
            <div className="mp-roomsheet">
              <div className="mp-roomsheet-code num">{sel.code}</div>
              <div className="grow">
                <div className="t-headline">{sel.kind === 'lecture' ? 'قاعة محاضرات' : sel.name}</div>
                {sel.nameEn && <div className="en t-footnote ink-3">{sel.nameEn}</div>}
              </div>
            </div>
            <KeyValue
              rows={[
                { label: 'النوع', value: KIND_LABEL[sel.kind] },
                ...(sel.capacity ? [{ label: 'السعة', value: seatsLabel(sel.capacity) }] : []),
                { label: 'المبنى', value: `مبنى ${b.number}`, hint: b.short },
                { label: 'الدور', value: floor.name },
                { label: 'الموقع في الدور', value: sel.row === 'n' ? 'الجهة الشمالية من الممر' : 'الجهة الجنوبية من الممر' },
              ]}
            />
            <div className="row" style={{ gap: 6 }}>
              <ConceptTag label="رقم وموقع تصوري" />
            </div>
          </div>
        )}
      </PhoneSheet>
    </Screen>
  )
}

function LegendItem({ icon: I, label, color }: { icon: Icon; label: string; color: string }) {
  return (
    <span className="mp-legend-item">
      <I size={15} weight="fill" style={{ color }} />
      {label}
    </span>
  )
}
