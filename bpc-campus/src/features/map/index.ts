import { registerSearch, type SearchItem } from '@/lib/search'
import { BUILDINGS } from '@/data/campus'
import { MapHome } from './MapHome'
import { BuildingScreen } from './BuildingScreen'
import { FloorPlanScreen } from './FloorPlanScreen'
import { PlaceScreen, RoomScreen } from './RoomScreen'
import { Wayfinding } from './Wayfinding'
import { AccessibilityScreen } from './AccessibilityScreen'
import { MapAboutSheet } from './MapAbout'
import { floorsLabel } from './lib'

export const mapScreens = {
  map: MapHome,
  building: BuildingScreen,
  floorPlan: FloorPlanScreen,
  room: RoomScreen,
  place: PlaceScreen,
  wayfinding: Wayfinding,
  accessibility: AccessibilityScreen,
  mapAbout: MapAboutSheet,
}

/* Extra searchable items owned by the map feature (rooms, buildings and
   PLACES are registered by lib/search itself). */
registerSearch(() => {
  const items: SearchItem[] = [
    { id: 'map:wc', kind: 'facility', title: 'دورات المياه', subtitle: 'في كل مبنى · بجوار الدرج والمصعد في كل دور', keywords: ['حمام', 'حمامات', 'دورة مياه', 'wc', 'toilet', 'restroom'], action: { tab: 'map', screen: 'map', params: { category: 'wc' } }, weight: 8 },
    { id: 'map:prayer', kind: 'facility', title: 'المصليات والجامع', subtitle: 'جامع الكليات · مصلى مبنى 7 (7004)', keywords: ['مصلى', 'مسجد', 'جامع', 'صلاة', 'prayer', 'mosque'], action: { tab: 'map', screen: 'map', params: { category: 'prayer' } }, weight: 8 },
    { id: 'map:parking', kind: 'facility', title: 'المواقف', subtitle: 'مواقف الطلاب P1 · الزوار P2 · أعضاء هيئة التدريس P3', keywords: ['موقف', 'مواقف', 'سيارة', 'باركنج', 'parking', 'P1', 'P2', 'P3'], action: { tab: 'map', screen: 'map', params: { category: 'parking' } }, weight: 6 },
    { id: 'map:food', kind: 'facility', title: 'أماكن الأكل والقهوة', subtitle: 'الكافتيريا · مبنى 7', keywords: ['أكل', 'مطعم', 'قهوة', 'فطور', 'كافيه'], action: { tab: 'map', screen: 'map', params: { category: 'food' } }, weight: 4 },
    { id: 'map:a11y', kind: 'page', title: 'الوصول الذكي', subtitle: 'مسارات ميسّرة · مصاعد · منحدرات · مواقف ذوي الإعاقة', keywords: ['إعاقة', 'ذوي الإعاقة', 'كرسي متحرك', 'مصعد', 'مصاعد', 'منحدر', 'ميسر', 'accessibility', 'wheelchair', 'elevator'], action: { tab: 'map', screen: 'accessibility' }, weight: 6 },
    { id: 'map:gate', kind: 'facility', title: 'البوابة الرئيسية', subtitle: 'على طريق الملك عبدالعزيز', keywords: ['بوابة', 'مدخل', 'gate', 'entrance'], action: { tab: 'map', screen: 'map', params: { category: 'parking' } } },
    { id: 'map:map', kind: 'page', title: 'خريطة الحرم الجامعي', subtitle: 'المباني والإدارات والمرافق', keywords: ['خريطة', 'الحرم', 'map', 'campus'], action: { tab: 'map', screen: 'map' }, weight: 4 },
  ]
  for (const b of BUILDINGS)
    items.push({ id: `map:plan:${b.id}`, kind: 'page', title: `مخطط أدوار مبنى ${b.number}`, subtitle: `${b.short} · ${floorsLabel(b.floors.length)}`, keywords: ['مخطط', 'دور', 'أدوار', 'floor plan', b.short], action: { tab: 'map', screen: 'floorPlan', params: { building: b.number, level: 0 } } })
  return items
})
