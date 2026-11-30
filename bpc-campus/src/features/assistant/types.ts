import type { TabId } from '@/app/store'
import type { Pt } from '@/data/campus'

/** Icon keys resolved to Phosphor icons by the UI (keeps the engine React-free). */
export type IconKey =
  | 'pin'
  | 'nav'
  | 'map'
  | 'plan'
  | 'building'
  | 'door'
  | 'stairs'
  | 'elevator'
  | 'walk'
  | 'turn-right'
  | 'turn-left'
  | 'straight'
  | 'phone'
  | 'mail'
  | 'whatsapp'
  | 'web'
  | 'clock'
  | 'calendar'
  | 'exam'
  | 'cap'
  | 'wallet'
  | 'receipt'
  | 'book'
  | 'coffee'
  | 'aid'
  | 'mosque'
  | 'car'
  | 'wc'
  | 'question'
  | 'info'
  | 'id'
  | 'chat'
  | 'users'
  | 'headset'
  | 'laptop'
  | 'compass'
  | 'list'
  | 'ticket'
  | 'briefcase'
  | 'megaphone'
  | 'package'
  | 'student'
  | 'seal'
  | 'chart'
  | 'sparkle'
  | 'search'
  | 'warning'
  | 'hand'
  | 'lifebuoy'
  | 'flag'

export type Target =
  | { t: 'go'; tab: TabId; screen?: string; params?: Record<string, any> }
  | { t: 'push'; screen: string; params?: Record<string, any> }
  | { t: 'present'; screen: string; params?: Record<string, any> }
  | { t: 'ask'; text: string }
  | { t: 'toast'; title: string; body?: string; tone?: 'success' | 'warning' | 'danger' | 'info' }
  | { t: 'sheet'; screen: string; params?: Record<string, any> }

export interface Act {
  label: string
  icon: IconKey
  to: Target
  primary?: boolean
}

export type Prov =
  | { kind: 'official'; title: string; url: string }
  | { kind: 'demo'; title: string }
  | { kind: 'concept'; title: string }

export type Tone = 'blue' | 'gold' | 'slate' | 'green' | 'red' | 'orange' | 'teal' | 'indigo'

export interface RowItem {
  icon: IconKey
  tone?: Tone
  title: string
  sub?: string
  value?: string
  badge?: { text: string; tone: Tone }
  to?: Target
  en?: string
}

export type Block =
  | { k: 'plan'; building: number; level: number; highlight?: string; selected?: string; route?: Pt[]; caption: string }
  | { k: 'map'; focus: { x: number; y: number; w: number; h: number }; selected?: string; route?: Pt[]; pins?: { x: number; y: number; label?: string; tone?: Tone; kind?: 'pin' | 'dot' }[]; youAreHere?: boolean; caption: string }
  | { k: 'facts'; items: { label: string; value: string; sub?: string }[] }
  | { k: 'steps'; items: { icon: IconKey; text: string }[]; meta?: string }
  | { k: 'rows'; title?: string; items: RowItem[]; prov?: Prov['kind'] }
  | { k: 'contacts'; title?: string; items: { kind: 'phone' | 'email' | 'whatsapp' | 'web'; label: string; value: string }[] }
  | { k: 'progress'; completed: number; inProgress: number; remaining: number; total: number; percent: number; gpa: number }
  | { k: 'fees'; program: string; semester: number; grant: number; pct: string; after: number; atRegistration: number }
  /** fold: start collapsed (title + «عرض البنود») — e.g. final-exam clauses shown «للاطلاع» for a midterm */
  | { k: 'rules'; title: string; items: string[]; prov: Prov['kind']; fold?: boolean }
  /** an official citation (and optionally its verbatim text) */
  | { k: 'quote'; text?: string; doc: string; ref?: string }
  | { k: 'table'; title?: string; head: string[]; rows: string[][]; cols?: string; prov: Prov['kind'] }
  | { k: 'exam'; id: string; countdown: boolean }
  | { k: 'schedule'; weekday: number; isToday: boolean; dateLabel: string }
  | { k: 'notice'; tone: Tone; title?: string; text: string; icon?: IconKey }
  | { k: 'timeline'; title: string; items: { label: string; hijri: string; greg: string }[] }
  | { k: 'hours'; rows: { label: string; value: string }[]; prov: Prov['kind'] }
  | { k: 'capabilities' }
  | { k: 'placeholder'; label: string; value: string }
  | { k: 'tags'; title: string; items: string[] }

export type Entity =
  | { type: 'room'; code: string }
  | { type: 'place'; id: string }
  | { type: 'building'; id: string }
  | { type: 'parking' }
  | { type: 'restroom' }
  | { type: 'mosque' }

export type Intent =
  | 'greeting'
  | 'thanks'
  | 'identity'
  | 'room'
  | 'room-invalid'
  | 'course'
  | 'place'
  | 'building'
  | 'directions'
  | 'parking'
  | 'restroom'
  | 'mosque'
  | 'exam'
  | 'schedule'
  | 'credits'
  | 'gpa'
  | 'fees'
  | 'faq'
  | 'results'
  | 'admission'
  | 'programs'
  | 'registration'
  | 'withdraw'
  | 'attendance'
  | 'events'
  | 'lost'
  | 'contact'
  | 'digital-id'
  | 'need-destination'
  | 'fallback'

export interface Answer {
  intent: Intent
  /** what the assistant "is doing" while the typing indicator shows */
  thinking: string
  /** the direct answer sentence; **bold** segments supported; streamed word-by-word */
  lead: string
  blocks: Block[]
  actions: Act[]
  related: { label: string; icon: IconKey; to: Target }[]
  sources: Prov[]
  followups: string[]
  entity?: Entity
  /** the question was detected as English */
  en?: boolean
}

export interface EngineCtx {
  lastEntity?: Entity
  lastIntent?: Intent
}
