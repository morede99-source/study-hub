import { stub } from '../_stub'
import { MapHome } from './MapHome'

export const mapScreens = {
  map: MapHome,
  building: stub('المبنى'),
  floorPlan: stub('مخطط الدور'),
  room: stub('القاعة'),
  place: stub('الموقع'),
  wayfinding: stub('الملاحة'),
  accessibility: stub('إمكانية الوصول'),
}
