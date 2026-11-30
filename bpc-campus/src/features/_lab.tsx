import { Screen, ListGroup, ListRow, Pass, Ring, ActivityRings, Badge, DemoTag, OfficialTag, ConceptTag, Button, SegmentedControl, Notice } from '@/ui'
import { CampusMapSVG } from '@/components/CampusMap'
import { ZoomableFloorPlan } from '@/components/FloorPlan'
import { directionsTo } from '@/data/campus'
import { Buildings, Exam } from '@phosphor-icons/react'
import { useState } from 'react'

/** Internal component gallery (not linked from the app UI). Open with ?go=home:_lab */
export function Lab() {
  const d = directionsTo('2111')!
  const [seg, setSeg] = useState('a')
  return (
    <Screen title="Lab">
      <div className="row wrap"><OfficialTag /><DemoTag /><ConceptTag /><Badge tone="gold">اليوم</Badge></div>
      <CampusMapSVG selected="b2" route={d.campus} youAreHere dim />
      <ZoomableFloorPlan building={2} level={1} highlight="2111" route={d.plan} height={260} />
      <ol>{d.steps.map((s, i) => <li key={i}>{s.text}</li>)}</ol>
      <div>{d.totalMeters} م · {d.minutes} د</div>
      <Pass><div className="t-title2">شبكات الحاسب</div><div className="muted">مبنى 2 · القاعة 2111</div></Pass>
      <div className="row"><Ring value={0.62} size={80}><b>62%</b></Ring><ActivityRings values={[0.62, 0.9, 0.4]} /></div>
      <SegmentedControl options={[{ value: 'a', label: 'القادمة' }, { value: 'b', label: 'الجدول' }]} value={seg} onChange={setSeg} />
      <Notice title="تنبيه">هذا نص تجريبي للتنبيه.</Notice>
      <ListGroup header="قائمة"><ListRow icon={Buildings} title="المباني" subtitle="8 مبانٍ" onPress={() => {}} /><ListRow icon={Exam} tone="gold" title="الاختبارات" value="3" onPress={() => {}} /></ListGroup>
      <Button full size="lg">زر رئيسي</Button>
    </Screen>
  )
}
