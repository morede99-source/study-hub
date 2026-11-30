/* ============================================================================
   CAMPUS MODEL — CONCEPTUAL LAYOUT (مخطط تصوري)
   ---------------------------------------------------------------------------
   College and department NAMES are official (bpc.edu.sa). Building numbers
   1 (Administration), 2 (Engineering & IT) and 3 (Pharmacy & Dentistry) match
   the signs in official photos; the official site publishes no campus map,
   so positions, other numbers, floor plans and room numbers are a CONCEPTUAL
   layout created for this prototype. Every screen that shows this data must
   say so (use <ConceptTag/>).

   Room code convention (concept): B F RR  →  building, floor, room
     2111 = Building 2 · First floor (الدور الأول) · Room 11
     1005 = Building 1 · Ground floor (الدور الأرضي) · Room 05
   ========================================================================== */

export type Tone = 'blue' | 'gold' | 'teal' | 'green' | 'indigo' | 'orange' | 'slate' | 'red'

export type RoomKind =
  | 'lecture'
  | 'lab'
  | 'office'
  | 'hall'
  | 'service'
  | 'clinic'
  | 'study'
  | 'cafe'
  | 'prayer'
  | 'library'

export interface Room {
  code: string // "2111"
  building: number
  level: number
  n: number // 1..12 position number on the floor
  name: string // display name, e.g. "قاعة محاضرات" or "معمل الشبكات"
  nameEn?: string
  kind: RoomKind
  capacity?: number
  placeId?: string // when an office/department lives here
  /** plan geometry (floor-plan units) */
  x: number
  y: number
  w: number
  h: number
  row: 'n' | 's'
  door: { x: number; y: number } // point on the corridor edge
}

export interface Floor {
  level: number
  name: string // الدور الأرضي / الدور الأول ...
  short: string // "G" / "1"
  rooms: Room[]
  /** what occupies the south-centre bay: lobby on ground, lounge on upper floors */
  centerSouth: string
}

export interface Building {
  id: string // "b2"
  number: number
  name: string
  short: string
  nameEn: string
  kind: 'college' | 'admin' | 'library' | 'services' | 'clinic'
  tone: Tone
  collegeId?: string
  /** footprint on the campus map (meters, north-up, origin top-left) */
  fp: { x: number; y: number; w: number; d: number }
  /** covered passage through the building (map only) */
  arcade?: { x1: number; x2: number }
  levels: number // number of floors (for 3D extrusion)
  entrance: { x: number; y: number }
  floors: Floor[]
  summary: string
  facilities: string[] // human readable
  hours: string // demo
}

export interface Place {
  id: string
  name: string
  nameEn: string
  building: number
  level: number
  room?: string // room code
  kind: 'office' | 'service' | 'facility' | 'academic' | 'clinic'
  keywords: string[]
  official: boolean // true when the department NAME is published on bpc.edu.sa
  note?: string
}

/* --------------------------- Floor-plan geometry -------------------------- */
// Plan canvas: 360 × 220 units. Corridor runs east–west through the middle.
export const PLAN = {
  W: 360,
  H: 220,
  wall: 8,
  corridorY1: 96,
  corridorY2: 124,
  coreX1: 150,
  coreX2: 210,
  // core (north-centre): stairs + elevator + restrooms
  stairs: { x: 150, y: 8, w: 36, h: 88 },
  elevator: { x: 186, y: 8, w: 24, h: 42 },
  wc: { x: 186, y: 50, w: 24, h: 46 },
  // south-centre bay: lobby (ground) / lounge (upper)
  bay: { x: 150, y: 124, w: 60, h: 88 },
  entranceDoor: { x: 180, y: 212 },
  coreExit: { x: 168, y: 96 }, // where you step out of the stairs into the corridor
  elevatorExit: { x: 198, y: 96 },
}

const WING_W = PLAN.coreX1 - PLAN.wall // 142
const SLOT = WING_W / 3

/** position n (1..12) → rectangle. 01–06 north row west→east, 07–12 south row east→west. */
function slotRect(n: number) {
  const north = n <= 6
  const i = north ? n - 1 : n - 7 // 0..5
  let x: number
  if (north) x = i < 3 ? PLAN.wall + i * SLOT : PLAN.coreX2 + (i - 3) * SLOT
  else x = i < 3 ? PLAN.coreX2 + (2 - i) * SLOT : PLAN.wall + (5 - i) * SLOT
  const y = north ? PLAN.wall : PLAN.corridorY2
  const h = north ? PLAN.corridorY1 - PLAN.wall : PLAN.H - PLAN.wall - PLAN.corridorY2
  const door = { x: x + SLOT / 2, y: north ? PLAN.corridorY1 : PLAN.corridorY2 }
  return { x, y, w: SLOT, h, row: (north ? 'n' : 's') as 'n' | 's', door }
}

const LEVEL_NAMES = ['الدور الأرضي', 'الدور الأول', 'الدور الثاني', 'الدور الثالث']
export const levelName = (l: number) => LEVEL_NAMES[l] ?? `الدور ${l}`
export const levelShort = (l: number) => (l === 0 ? 'G' : String(l))
export const roomCode = (b: number, l: number, n: number) => `${b}${l}${String(n).padStart(2, '0')}`

type RoomSpec = Partial<Pick<Room, 'name' | 'nameEn' | 'kind' | 'capacity' | 'placeId'>>

function makeFloor(b: number, level: number, specs: Record<number, RoomSpec>, defaults: RoomSpec): Floor {
  const rooms: Room[] = []
  for (let n = 1; n <= 12; n++) {
    const s = specs[n] ?? {}
    const r = slotRect(n)
    const kind = s.kind ?? defaults.kind ?? 'lecture'
    rooms.push({
      code: roomCode(b, level, n),
      building: b,
      level,
      n,
      name: s.name ?? defaults.name ?? 'قاعة محاضرات',
      nameEn: s.nameEn ?? defaults.nameEn,
      kind,
      capacity: s.capacity ?? (kind === 'lecture' ? 40 + ((n * 7) % 3) * 5 : kind === 'lab' ? 24 : undefined),
      placeId: s.placeId,
      ...r,
    })
  }
  return { level, name: levelName(level), short: levelShort(level), rooms, centerSouth: level === 0 ? 'المدخل الرئيسي والاستقبال' : 'منطقة جلوس ومذاكرة' }
}

const lecture: RoomSpec = { name: 'قاعة محاضرات', nameEn: 'Lecture room', kind: 'lecture' }
const office: RoomSpec = { name: 'مكاتب أعضاء هيئة التدريس', nameEn: 'Faculty offices', kind: 'office' }

/* --------------------------------- Buildings ------------------------------ */
export const BUILDINGS: Building[] = [
  {
    id: 'b1',
    number: 1,
    name: 'المبنى الرئيسي للإدارة',
    short: 'مبنى الإدارة',
    nameEn: 'Main Administration Building',
    kind: 'admin',
    tone: 'slate',
    fp: { x: 180, y: 548, w: 160, d: 46 },
    arcade: { x1: 248, x2: 272 },
    levels: 3,
    entrance: { x: 260, y: 596 },
    summary: 'يضم إدارات خدمة الطلاب: القبول والمنح، الشؤون التعليمية، الإدارة المالية وشؤون الطلاب.',
    facilities: ['الاستقبال وخدمة العملاء', 'مصعد', 'دورات مياه', 'منطقة انتظار'],
    hours: 'الأحد – الخميس · 8:00 ص – 2:30 م',
    floors: [
      makeFloor(1, 0, {
        1: { name: 'الاستقبال وخدمة العملاء', nameEn: 'Reception & Customer Service', kind: 'service', placeId: 'reception' },
        2: { name: 'إدارة القبول والمنح', nameEn: 'Admission & Grants', kind: 'office', placeId: 'admissions' },
        3: { name: 'الشؤون التعليمية — التسجيل', nameEn: 'Educational Affairs — Registration', kind: 'office', placeId: 'registration' },
        4: { name: 'قاعة اجتماعات', nameEn: 'Meeting room', kind: 'hall' },
        5: { name: 'الإدارة المالية', nameEn: 'Finance Department', kind: 'office', placeId: 'finance' },
        6: { name: 'الإدارة المالية — الصندوق', nameEn: 'Finance — Cashier', kind: 'service', placeId: 'finance-cashier' },
        7: { name: 'شؤون الطلاب', nameEn: 'Student Affairs', kind: 'office', placeId: 'student-affairs' },
        8: { name: 'الشكاوى والمقترحات', nameEn: 'Complaints & Suggestions', kind: 'service', placeId: 'complaints' },
        9: { name: 'المفقودات والمعثورات', nameEn: 'Lost & Found', kind: 'service', placeId: 'lost-found' },
        10: { name: 'أرشيف الوثائق', nameEn: 'Records archive', kind: 'office' },
        11: { name: 'مكتب التوجيه للطلاب الجدد', nameEn: 'New Student Orientation', kind: 'service', placeId: 'orientation' },
        12: { name: 'مكاتب إدارية', nameEn: 'Administrative offices', kind: 'office' },
      }, office),
      makeFloor(1, 1, {
        1: { name: 'وحدة الاختبارات', nameEn: 'Examinations Unit', kind: 'office', placeId: 'exams-unit' },
        2: { name: 'الدعم الفني', nameEn: 'IT Support', kind: 'service', placeId: 'it-support' },
        3: { name: 'التعلم الإلكتروني', nameEn: 'E-Learning', kind: 'office', placeId: 'elearning' },
        4: { name: 'المعامل والتجهيزات', nameEn: 'Labs & Equipment', kind: 'office', placeId: 'labs-dept' },
        5: { name: 'قاعة التدريب', nameEn: 'Training room', kind: 'hall' },
        6: { name: 'مكاتب إدارية', nameEn: 'Administrative offices', kind: 'office' },
        7: { name: 'الجودة والتطوير', nameEn: 'Quality & Development', kind: 'office', placeId: 'quality' },
        8: { name: 'خدمات المجتمع', nameEn: 'Community Services', kind: 'office', placeId: 'community' },
        9: { name: 'إدارة الوعي الفكري', nameEn: 'Intellectual Awareness', kind: 'office', placeId: 'awareness' },
        10: { name: 'مكاتب إدارية', nameEn: 'Administrative offices', kind: 'office' },
        11: { name: 'مكاتب إدارية', nameEn: 'Administrative offices', kind: 'office' },
        12: { name: 'غرفة الخوادم', nameEn: 'Server room', kind: 'service' },
      }, office),
      makeFloor(1, 2, {
        1: { name: 'مكتب المشرف العام', nameEn: 'General Supervisor', kind: 'office' },
        2: { name: 'قاعة مجلس الكليات', nameEn: 'Council hall', kind: 'hall' },
        7: { name: 'الإدارة العليا', nameEn: 'Executive offices', kind: 'office' },
      }, { name: 'مكاتب إدارية', nameEn: 'Administrative offices', kind: 'office' }),
    ],
  },
  {
    id: 'b2',
    number: 2,
    name: 'كلية الهندسة وتقنية المعلومات',
    short: 'الهندسة',
    nameEn: 'College of Engineering & Information Technology',
    kind: 'college',
    collegeId: 'eit',
    tone: 'blue',
    fp: { x: 40, y: 388, w: 132, d: 52 },
    levels: 3,
    entrance: { x: 106, y: 442 },
    summary: 'قاعات ومعامل أقسام الهندسة المعمارية، الأمن السيبراني، هندسة الحاسب، الهندسة الكهربائية، وهندسة الوقاية والحماية من الحريق.',
    facilities: ['معامل حاسب', 'معمل الشبكات', 'معمل الأمن السيبراني', 'مصعد', 'دورات مياه', 'منطقة مذاكرة'],
    hours: 'الأحد – الخميس · 7:30 ص – 4:00 م',
    floors: [
      makeFloor(2, 0, {
        1: { name: 'معمل الدوائر الكهربائية', nameEn: 'Electric Circuits Lab', kind: 'lab' },
        2: { name: 'معمل الإلكترونيات', nameEn: 'Electronics Lab', kind: 'lab' },
        3: { name: 'الإرشاد الأكاديمي — الهندسة', nameEn: 'Academic Advising — EIT', kind: 'office', placeId: 'advising-eit' },
        4: { name: 'معمل الحاسب 1', nameEn: 'Computer Lab 1', kind: 'lab' },
        5: { name: 'معمل الحاسب 2', nameEn: 'Computer Lab 2', kind: 'lab' },
        6: { name: 'معمل الوقاية من الحريق', nameEn: 'Fire Protection Lab', kind: 'lab' },
      }, lecture),
      makeFloor(2, 1, {
        1: { name: 'معمل الشبكات', nameEn: 'Networks Lab', kind: 'lab' },
        2: { name: 'معمل الأمن السيبراني', nameEn: 'Cybersecurity Lab', kind: 'lab' },
        3: { name: 'معمل الأنظمة المدمجة', nameEn: 'Embedded Systems Lab', kind: 'lab' },
        11: { name: 'قاعة محاضرات', nameEn: 'Lecture room', kind: 'lecture', capacity: 48 },
      }, lecture),
      makeFloor(2, 2, {
        1: { name: 'عمادة الكلية', nameEn: "Dean's office", kind: 'office', placeId: 'dean-eit' },
        2: { name: 'مكاتب أعضاء هيئة التدريس', nameEn: 'Faculty offices', kind: 'office' },
        3: { name: 'مكاتب أعضاء هيئة التدريس', nameEn: 'Faculty offices', kind: 'office' },
        4: { name: 'مرسم العمارة', nameEn: 'Architecture studio', kind: 'lab' },
        5: { name: 'مرسم العمارة 2', nameEn: 'Architecture studio 2', kind: 'lab' },
      }, lecture),
    ],
  },
  {
    id: 'b3',
    number: 3,
    name: 'كلية الصيدلة وطب الأسنان',
    short: 'الصيدلة وطب الأسنان',
    nameEn: 'College of Dentistry & Pharmacy',
    kind: 'college',
    collegeId: 'pd',
    tone: 'teal',
    fp: { x: 40, y: 214, w: 132, d: 54 },
    levels: 3,
    entrance: { x: 106, y: 270 },
    summary: 'قاعات ومعامل برامج دكتور الصيدلة وبكالوريوس الصيدلة وبرنامج طب الأسنان.',
    facilities: ['معامل الصيدلانيات', 'معمل الكيمياء الصيدلية', 'معامل المحاكاة السنية', 'مصعد', 'دورات مياه'],
    hours: 'الأحد – الخميس · 7:30 ص – 4:00 م',
    floors: [
      makeFloor(3, 0, {
        1: { name: 'معمل الكيمياء الصيدلية', nameEn: 'Pharmaceutical Chemistry Lab', kind: 'lab' },
        2: { name: 'معمل الصيدلانيات', nameEn: 'Pharmaceutics Lab', kind: 'lab' },
        3: { name: 'الإرشاد الأكاديمي — الصيدلة وطب الأسنان', nameEn: 'Academic Advising — PD', kind: 'office', placeId: 'advising-pd' },
      }, lecture),
      makeFloor(3, 1, {
        1: { name: 'معمل المحاكاة السنية', nameEn: 'Dental Simulation Lab', kind: 'lab' },
        2: { name: 'معمل الأدوية والسموم', nameEn: 'Pharmacology & Toxicology Lab', kind: 'lab' },
      }, lecture),
      makeFloor(3, 2, { 1: { name: 'عمادة الكلية', nameEn: "Dean's office", kind: 'office' } }, office),
    ],
  },
  {
    id: 'b4',
    number: 4,
    name: 'كلية العلوم الطبية التطبيقية',
    short: 'العلوم الطبية التطبيقية',
    nameEn: 'College of Applied Medical Sciences',
    kind: 'college',
    collegeId: 'ams',
    tone: 'green',
    fp: { x: 348, y: 214, w: 132, d: 54 },
    levels: 3,
    entrance: { x: 414, y: 270 },
    summary: 'قاعات ومعامل أقسام التمريض، العلاج الطبيعي، وإدارة المعلومات الصحية.',
    facilities: ['معمل مهارات التمريض', 'معمل العلاج الطبيعي', 'مصعد', 'دورات مياه'],
    hours: 'الأحد – الخميس · 7:30 ص – 4:00 م',
    floors: [
      makeFloor(4, 0, {
        1: { name: 'معمل مهارات التمريض', nameEn: 'Nursing Skills Lab', kind: 'lab' },
        2: { name: 'معمل العلاج الطبيعي', nameEn: 'Physiotherapy Lab', kind: 'lab' },
        3: { name: 'الإرشاد الأكاديمي — العلوم الطبية', nameEn: 'Academic Advising — AMS', kind: 'office', placeId: 'advising-ams' },
      }, lecture),
      makeFloor(4, 1, { 1: { name: 'معمل المعلومات الصحية', nameEn: 'Health Information Lab', kind: 'lab' } }, lecture),
      makeFloor(4, 2, { 1: { name: 'عمادة الكلية', nameEn: "Dean's office", kind: 'office' } }, office),
    ],
  },
  {
    id: 'b5',
    number: 5,
    name: 'كلية العلوم الإدارية والإنسانية',
    short: 'العلوم الإدارية والإنسانية',
    nameEn: 'College of Administrative & Human Sciences',
    kind: 'college',
    collegeId: 'arts',
    tone: 'indigo',
    fp: { x: 348, y: 388, w: 132, d: 52 },
    levels: 2,
    entrance: { x: 414, y: 442 },
    summary: 'قاعات أقسام إدارة الأعمال، المحاسبة، إدارة الموارد البشرية، والحقوق.',
    facilities: ['قاعة المحاكمة الصورية', 'معمل الحاسب', 'دورات مياه', 'مصعد'],
    hours: 'الأحد – الخميس · 7:30 ص – 4:00 م',
    floors: [
      makeFloor(5, 0, {
        1: { name: 'قاعة المحاكمة الصورية', nameEn: 'Moot court', kind: 'hall' },
        2: { name: 'معمل الحاسب', nameEn: 'Computer Lab', kind: 'lab' },
        3: { name: 'الإرشاد الأكاديمي — العلوم الإدارية', nameEn: 'Academic Advising — AHS', kind: 'office', placeId: 'advising-arts' },
      }, lecture),
      makeFloor(5, 1, { 1: { name: 'عمادة الكلية', nameEn: "Dean's office", kind: 'office' } }, lecture),
    ],
  },
  {
    id: 'b6',
    number: 6,
    name: 'المكتبة المركزية',
    short: 'المكتبة',
    nameEn: 'Central Library',
    kind: 'library',
    tone: 'gold',
    fp: { x: 200, y: 96, w: 120, d: 58 },
    levels: 2,
    entrance: { x: 260, y: 156 },
    summary: 'مصادر التعلم وقاعات المذاكرة الفردية والجماعية وخدمات البحث.',
    facilities: ['قاعات مذاكرة جماعية', 'منطقة هادئة', 'أجهزة بحث', 'مصعد', 'دورات مياه'],
    hours: 'الأحد – الخميس · 8:00 ص – 4:00 م',
    floors: [
      makeFloor(6, 0, {
        1: { name: 'الإعارة والاستقبال', nameEn: 'Circulation desk', kind: 'service', placeId: 'library' },
        2: { name: 'قاعة المراجع', nameEn: 'Reference hall', kind: 'library' },
        3: { name: 'أجهزة البحث', nameEn: 'Search terminals', kind: 'library' },
        4: { name: 'الدوريات', nameEn: 'Periodicals', kind: 'library' },
      }, { name: 'قاعة اطلاع', nameEn: 'Reading hall', kind: 'library' }),
      makeFloor(6, 1, {
        1: { name: 'مركز البحث العلمي', nameEn: 'Scientific Research Center', kind: 'office', placeId: 'research' },
        2: { name: 'غرفة مذاكرة جماعية', nameEn: 'Group study room', kind: 'study' },
        3: { name: 'غرفة مذاكرة جماعية', nameEn: 'Group study room', kind: 'study' },
        4: { name: 'منطقة هادئة', nameEn: 'Quiet zone', kind: 'study' },
      }, { name: 'غرفة مذاكرة', nameEn: 'Study room', kind: 'study' }),
    ],
  },
  {
    id: 'b7',
    number: 7,
    name: 'مركز الخدمات الطلابية',
    short: 'الخدمات الطلابية',
    nameEn: 'Student Services Center',
    kind: 'services',
    tone: 'orange',
    fp: { x: 300, y: 300, w: 92, d: 44 },
    levels: 2,
    entrance: { x: 300, y: 330 },
    summary: 'الكافتيريا، العيادة الطبية، الأندية الطلابية، ومكتب التخطيط المهني والتوجيه.',
    facilities: ['كافتيريا', 'عيادة الإسعافات الأولية', 'مصلى', 'مكتب التخطيط المهني والتوجيه'],
    hours: 'الأحد – الخميس · 7:00 ص – 4:00 م',
    floors: [
      makeFloor(7, 0, {
        1: { name: 'الكافتيريا', nameEn: 'Cafeteria', kind: 'cafe', placeId: 'cafeteria' },
        2: { name: 'الكافتيريا', nameEn: 'Cafeteria', kind: 'cafe' },
        3: { name: 'العيادة الطبية', nameEn: 'Medical clinic', kind: 'clinic', placeId: 'clinic' },
        4: { name: 'مصلى', nameEn: 'Prayer room', kind: 'prayer' },
        7: { name: 'منطقة جلوس', nameEn: 'Lounge', kind: 'study' },
      }, { name: 'منطقة خدمات', nameEn: 'Services area', kind: 'service' }),
      makeFloor(7, 1, {
        1: { name: 'الأندية الطلابية', nameEn: 'Student clubs', kind: 'service', placeId: 'clubs' },
        2: { name: 'مكتب التخطيط المهني والتوجيه', nameEn: 'Career Planning & Guidance', kind: 'office', placeId: 'career' },
        3: { name: 'قاعة الأنشطة', nameEn: 'Activities hall', kind: 'hall', placeId: 'activities-hall' },
      }, { name: 'غرفة أنشطة', nameEn: 'Activity room', kind: 'service' }),
    ],
  },
  {
    id: 'b8',
    number: 8,
    name: 'العيادات التعليمية لطب الأسنان',
    short: 'عيادات الأسنان',
    nameEn: 'Dental Teaching Clinics',
    kind: 'clinic',
    collegeId: 'pd',
    tone: 'red',
    fp: { x: 40, y: 92, w: 120, d: 50 },
    levels: 2,
    entrance: { x: 100, y: 144 },
    summary: 'عيادات تدريب طلاب طب الأسنان ومنطقة استقبال المراجعين.',
    facilities: ['استقبال المراجعين', 'عيادات تعليمية', 'غرفة تعقيم', 'مصعد'],
    hours: 'الأحد – الخميس · 8:00 ص – 3:00 م',
    floors: [
      makeFloor(8, 0, { 1: { name: 'استقبال المراجعين', nameEn: 'Patient reception', kind: 'service', placeId: 'dental-clinics' }, 2: { name: 'غرفة التعقيم', nameEn: 'Sterilization', kind: 'service' } }, { name: 'عيادة تعليمية', nameEn: 'Teaching clinic', kind: 'clinic' }),
      makeFloor(8, 1, {}, { name: 'عيادة تعليمية', nameEn: 'Teaching clinic', kind: 'clinic' }),
    ],
  },
]

/* ------------------------------ Campus features --------------------------- */
export const CAMPUS = {
  W: 520,
  H: 760,
  address: 'طريق الملك عبدالعزيز، بريدة، منطقة القصيم',
  spineX: 260,
  gates: [
    { id: 'g1', name: 'البوابة الرئيسية', x: 260, y: 742, road: 'طريق الملك عبدالعزيز' },
    { id: 'g2', name: 'البوابة الغربية', x: 8, y: 330, road: 'طريق خدمة' },
  ],
  parking: [
    { id: 'p1', name: 'مواقف الطلاب (P1)', x: 36, y: 630, w: 170, d: 84, stalls: 14 },
    { id: 'p2', name: 'مواقف الزوار (P2)', x: 314, y: 630, w: 170, d: 84, stalls: 14 },
    { id: 'p3', name: 'مواقف أعضاء هيئة التدريس (P3)', x: 360, y: 92, w: 124, d: 60, stalls: 10 },
  ],
  mosque: { id: 'mosque', name: 'جامع الكليات', x: 400, y: 520, w: 64, d: 64 },
  plaza: { x: 214, y: 180, w: 92, d: 360 },
  greens: [
    { x: 200, y: 360, w: 84, d: 140 },
    { x: 40, y: 290, w: 132, d: 76 },
    { x: 348, y: 460, w: 40, d: 60 },
    { x: 40, y: 466, w: 132, d: 60 },
  ],
  /** "you are here" default for demo routing */
  youAreHere: { x: 150, y: 660, label: 'مواقف الطلاب (P1)' },
}

/* ---------------------------------- Places -------------------------------- */
export const PLACES: Place[] = [
  { id: 'reception', name: 'الاستقبال وخدمة العملاء', nameEn: 'Reception', building: 1, level: 0, room: '1001', kind: 'service', keywords: ['استقبال', 'خدمة العملاء', 'استفسار', 'reception', 'help desk'], official: false },
  { id: 'admissions', name: 'إدارة القبول والمنح', nameEn: 'Admission & Grants', building: 1, level: 0, room: '1002', kind: 'office', keywords: ['القبول', 'المنح', 'تسجيل جديد', 'admission', 'grants', 'scholarship'], official: true },
  { id: 'registration', name: 'الشؤون التعليمية', nameEn: 'Educational Affairs', building: 1, level: 0, room: '1003', kind: 'office', keywords: ['التسجيل', 'الشؤون التعليمية', 'الحذف والإضافة', 'سجل', 'registration', 'registrar'], official: true },
  { id: 'finance', name: 'الإدارة المالية', nameEn: 'Finance Department', building: 1, level: 0, room: '1005', kind: 'office', keywords: ['المالية', 'الرسوم', 'سداد', 'دفع', 'فواتير', 'محاسبة', 'finance', 'fees', 'payment', 'accounts'], official: false },
  { id: 'finance-cashier', name: 'الإدارة المالية — الصندوق', nameEn: 'Cashier', building: 1, level: 0, room: '1006', kind: 'service', keywords: ['الصندوق', 'سداد', 'cashier'], official: false },
  { id: 'student-affairs', name: 'شؤون الطلاب', nameEn: 'Student Affairs', building: 1, level: 0, room: '1007', kind: 'office', keywords: ['شؤون الطلاب', 'شئون الطلاب', 'خطابات', 'تعريف', 'student affairs'], official: false },
  { id: 'complaints', name: 'الشكاوى والمقترحات', nameEn: 'Complaints & Suggestions', building: 1, level: 0, room: '1008', kind: 'service', keywords: ['شكوى', 'شكاوى', 'مقترح', 'complaint'], official: false },
  { id: 'lost-found', name: 'المفقودات والمعثورات', nameEn: 'Lost & Found', building: 1, level: 0, room: '1009', kind: 'service', keywords: ['مفقودات', 'ضايع', 'فقدت', 'lost', 'found'], official: false },
  { id: 'orientation', name: 'مكتب توجيه الطلاب الجدد', nameEn: 'New Student Orientation', building: 1, level: 0, room: '1011', kind: 'service', keywords: ['طالب جديد', 'مستجد', 'توجيه', 'orientation'], official: false },
  { id: 'exams-unit', name: 'وحدة الاختبارات', nameEn: 'Examinations Unit', building: 1, level: 1, room: '1101', kind: 'office', keywords: ['الاختبارات', 'جداول الاختبارات', 'اعذار', 'exams'], official: false },
  { id: 'it-support', name: 'الدعم الفني', nameEn: 'IT Support', building: 1, level: 1, room: '1102', kind: 'service', keywords: ['الدعم الفني', 'كلمة المرور', 'حساب', 'ايميل', 'IT', 'support', 'password'], official: false },
  { id: 'elearning', name: 'التعلم الإلكتروني', nameEn: 'E-Learning', building: 1, level: 1, room: '1103', kind: 'office', keywords: ['التعلم الإلكتروني', 'بلاك بورد', 'blackboard', 'lms', 'e-learning'], official: true },
  { id: 'labs-dept', name: 'المعامل والتجهيزات', nameEn: 'Labs & Equipment', building: 1, level: 1, room: '1104', kind: 'office', keywords: ['المعامل', 'التجهيزات', 'labs'], official: true },
  { id: 'quality', name: 'الجودة والتطوير', nameEn: 'Quality & Development', building: 1, level: 1, room: '1107', kind: 'office', keywords: ['الجودة', 'التطوير', 'quality'], official: true },
  { id: 'community', name: 'خدمات المجتمع', nameEn: 'Community Services', building: 1, level: 1, room: '1108', kind: 'office', keywords: ['خدمات المجتمع', 'تطوع', 'community'], official: true },
  { id: 'awareness', name: 'إدارة الوعي الفكري', nameEn: 'Intellectual Awareness', building: 1, level: 1, room: '1109', kind: 'office', keywords: ['الوعي الفكري', 'awareness'], official: true },
  { id: 'library', name: 'المكتبة المركزية', nameEn: 'Central Library', building: 6, level: 0, room: '6001', kind: 'facility', keywords: ['المكتبة', 'كتب', 'مذاكرة', 'إعارة', 'library', 'books'], official: true },
  { id: 'research', name: 'مركز البحث العلمي', nameEn: 'Scientific Research Center', building: 6, level: 1, room: '6101', kind: 'office', keywords: ['البحث العلمي', 'أبحاث', 'research'], official: true },
  { id: 'advising-eit', name: 'الإرشاد الأكاديمي — كلية الهندسة', nameEn: 'Academic Advising — EIT', building: 2, level: 0, room: '2003', kind: 'academic', keywords: ['الإرشاد الأكاديمي', 'المرشد', 'advisor', 'advising'], official: false },
  { id: 'dean-eit', name: 'عمادة كلية الهندسة وتقنية المعلومات', nameEn: 'Dean — EIT', building: 2, level: 2, room: '2201', kind: 'office', keywords: ['عميد', 'عمادة', 'dean'], official: false },
  { id: 'advising-pd', name: 'الإرشاد الأكاديمي — الصيدلة وطب الأسنان', nameEn: 'Academic Advising — PD', building: 3, level: 0, room: '3003', kind: 'academic', keywords: ['الإرشاد الأكاديمي', 'advising'], official: false },
  { id: 'advising-ams', name: 'الإرشاد الأكاديمي — العلوم الطبية التطبيقية', nameEn: 'Academic Advising — AMS', building: 4, level: 0, room: '4003', kind: 'academic', keywords: ['الإرشاد الأكاديمي', 'advising'], official: false },
  { id: 'advising-arts', name: 'الإرشاد الأكاديمي — العلوم الإدارية والإنسانية', nameEn: 'Academic Advising — AHS', building: 5, level: 0, room: '5003', kind: 'academic', keywords: ['الإرشاد الأكاديمي', 'advising'], official: false },
  { id: 'cafeteria', name: 'الكافتيريا', nameEn: 'Cafeteria', building: 7, level: 0, room: '7001', kind: 'facility', keywords: ['كافتيريا', 'مطعم', 'أكل', 'قهوة', 'cafeteria', 'food', 'coffee'], official: false },
  { id: 'clinic', name: 'العيادة الطبية', nameEn: 'Medical Clinic', building: 7, level: 0, room: '7003', kind: 'clinic', keywords: ['عيادة', 'إسعاف', 'طبيب', 'clinic', 'first aid'], official: false },
  { id: 'clubs', name: 'الأندية الطلابية', nameEn: 'Student Clubs', building: 7, level: 1, room: '7101', kind: 'service', keywords: ['الأندية', 'نادي', 'أنشطة', 'clubs'], official: false },
  { id: 'career', name: 'مكتب التخطيط المهني والتوجيه', nameEn: 'Career Planning & Guidance', building: 7, level: 1, room: '7102', kind: 'office', keywords: ['التدريب', 'تدريب تعاوني', 'وظائف', 'career', 'internship'], official: false },
  { id: 'activities-hall', name: 'قاعة الأنشطة', nameEn: 'Activities Hall', building: 7, level: 1, room: '7103', kind: 'facility', keywords: ['فعاليات', 'ورش', 'events'], official: false },
  { id: 'dental-clinics', name: 'العيادات التعليمية لطب الأسنان', nameEn: 'Dental Teaching Clinics', building: 8, level: 0, room: '8001', kind: 'clinic', keywords: ['عيادات الأسنان', 'علاج أسنان', 'dental clinic'], official: false },
  { id: 'mosque', name: 'جامع الكليات', nameEn: 'Mosque', building: 0, level: 0, kind: 'facility', keywords: ['جامع', 'مسجد', 'صلاة', 'mosque', 'prayer'], official: false },
]

/* --------------------------------- Lookups -------------------------------- */
export const buildingByNumber = (n: number) => BUILDINGS.find((b) => b.number === n)
export const buildingById = (id: string) => BUILDINGS.find((b) => b.id === id)
export const placeById = (id: string) => PLACES.find((p) => p.id === id)

const ROOM_INDEX = new Map<string, Room>()
BUILDINGS.forEach((b) => b.floors.forEach((f) => f.rooms.forEach((r) => ROOM_INDEX.set(r.code, r))))
export const ALL_ROOMS: Room[] = [...ROOM_INDEX.values()]
export const roomByCode = (code: string) => ROOM_INDEX.get(String(code).trim())
export const floorOf = (r: Room) => buildingByNumber(r.building)!.floors.find((f) => f.level === r.level)!

/** Parse a 4-digit code and explain why it's not on the plan (for helpful empty states). */
export function explainCode(code: string): { ok: true; room: Room } | { ok: false; reason: string } {
  const r = roomByCode(code)
  if (r) return { ok: true, room: r }
  if (!/^\d{4}$/.test(code)) return { ok: false, reason: 'رقم القاعة يتكون من 4 أرقام، مثل 2111.' }
  const b = buildingByNumber(Number(code[0]))
  if (!b) return { ok: false, reason: `لا يوجد مبنى رقم ${code[0]} في المخطط.` }
  const lvl = Number(code[1])
  if (!b.floors.some((f) => f.level === lvl)) return { ok: false, reason: `${b.short}: لا يوجد دور رقم ${lvl}.` }
  return { ok: false, reason: `أرقام القاعات في كل دور من 01 إلى 12.` }
}

/* ------------------------------- Wayfinding ------------------------------- */
export interface Pt {
  x: number
  y: number
}
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
const plen = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0)

/** Campus walking path (meters) from a start point to a building entrance, along the central spine. */
export function campusPath(to: Building, from: Pt = CAMPUS.youAreHere): Pt[] {
  const sx = CAMPUS.spineX
  const e = to.entrance
  const pts: Pt[] = [from]
  // step onto the spine at the start's latitude
  pts.push({ x: sx, y: from.y })
  // walk along the spine to the entrance latitude (+ a little set-back from the facade)
  const approachY = e.y + (e.y > from.y ? -10 : 10)
  const yLane = Math.min(Math.max(approachY, 180), 720)
  pts.push({ x: sx, y: yLane })
  pts.push({ x: e.x, y: yLane })
  pts.push(e)
  // drop duplicate consecutive points
  return pts.filter((p, i) => i === 0 || dist(p, pts[i - 1]) > 0.5)
}

/** Plan-unit → meters (concept scale: 360 units ≈ 90 m) */
export const PLAN_M_PER_UNIT = 0.25

export interface Directions {
  room: Room
  building: Building
  floor: Floor
  campus: Pt[]
  plan: Pt[] // on the destination floor
  campusMeters: number
  indoorMeters: number
  totalMeters: number
  minutes: number
  steps: { icon: 'walk' | 'door' | 'stairs' | 'elevator' | 'turn-right' | 'turn-left' | 'straight' | 'pin'; text: string }[]
  side: 'right' | 'left'
  doorIndex: number
}

const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس']

/** Full directions to a room: campus leg + indoor leg + plain-language steps (Arabic). */
export function directionsTo(code: string, opts: { accessible?: boolean; from?: Pt } = {}): Directions | null {
  const room = roomByCode(code)
  if (!room) return null
  const building = buildingByNumber(room.building)!
  const floor = floorOf(room)
  const campus = campusPath(building, opts.from)
  const campusMeters = Math.round(plen(campus))

  // indoor start: lobby door on ground floor; stairs/elevator exit on upper floors
  const viaElevator = !!opts.accessible
  const start: Pt = room.level === 0 ? { x: PLAN.entranceDoor.x, y: PLAN.entranceDoor.y } : viaElevator ? PLAN.elevatorExit : PLAN.coreExit
  const corridorY = (PLAN.corridorY1 + PLAN.corridorY2) / 2
  const plan: Pt[] = [start, { x: start.x, y: corridorY }, { x: room.door.x, y: corridorY }, room.door]
  const indoorUnits = plen(plan) + (room.level > 0 ? PLAN.H * 0.55 : 0) // ground-floor lobby → core walk
  const indoorMeters = Math.round(indoorUnits * PLAN_M_PER_UNIT + room.level * 12)
  const totalMeters = campusMeters + indoorMeters
  const minutes = Math.max(1, Math.round(totalMeters / 75 + room.level * 0.4)) // ~1.25 m/s

  // orientation: arriving from the core you face SOUTH; from the lobby you face NORTH.
  const facingSouth = room.level > 0
  const goingEast = room.door.x > start.x
  // facing south: east is on your LEFT. facing north: east is on your RIGHT.
  const turn: 'right' | 'left' = facingSouth ? (goingEast ? 'left' : 'right') : goingEast ? 'right' : 'left'
  // walking east, north row is on the LEFT; walking west, north row is on the RIGHT
  const side: 'right' | 'left' = goingEast ? (room.row === 'n' ? 'left' : 'right') : room.row === 'n' ? 'right' : 'left'
  // door order on that side between start and target
  const sameSide = floor.rooms.filter((r) => r.row === room.row && (goingEast ? r.door.x > start.x && r.door.x <= room.door.x : r.door.x < start.x && r.door.x >= room.door.x))
  const doorIndex = Math.max(1, sameSide.length)
  const sideAr = side === 'right' ? 'يمينك' : 'يسارك'
  const turnAr = turn === 'right' ? 'يميناً' : 'يساراً'

  const steps: Directions['steps'] = []
  steps.push({ icon: 'walk', text: `من ${opts.from ? 'موقعك' : CAMPUS.youAreHere.label} اتجه عبر الممشى الرئيسي إلى ${building.short === building.name ? building.name : `مبنى ${building.number} — ${building.name}`} (${campusMeters} م تقريباً).` })
  steps.push({ icon: 'door', text: `ادخل من المدخل الرئيسي لمبنى ${building.number}.` })
  if (room.level > 0) {
    steps.push(
      viaElevator
        ? { icon: 'elevator', text: `اعبر البهو إلى المصعد مقابل المدخل واصعد إلى ${floor.name}.` }
        : { icon: 'stairs', text: `اعبر البهو إلى الدرج مقابل المدخل واصعد إلى ${floor.name} (أو استخدم المصعد المجاور).` },
    )
    steps.push({ icon: turn === 'right' ? 'turn-right' : 'turn-left', text: `عند الخروج إلى الممر اتجه ${turnAr}.` })
  } else {
    steps.push({ icon: turn === 'right' ? 'turn-right' : 'turn-left', text: `من البهو ادخل الممر واتجه ${turnAr}.` })
  }
  steps.push({ icon: 'pin', text: `${room.kind === 'office' || room.kind === 'service' ? room.name : `القاعة ${room.code}`} على ${sideAr} — الباب ${ORD[doorIndex - 1] ?? doorIndex}.` })

  return { room, building, floor, campus, plan, campusMeters, indoorMeters, totalMeters, minutes, steps, side, doorIndex }
}

/** Directions to a building only (campus leg). */
export function directionsToBuilding(b: Building, from?: Pt) {
  const campus = campusPath(b, from)
  const meters = Math.round(plen(campus))
  return { campus, meters, minutes: Math.max(1, Math.round(meters / 75)) }
}

export const KIND_LABEL: Record<RoomKind, string> = {
  lecture: 'قاعة محاضرات',
  lab: 'معمل',
  office: 'مكتب',
  hall: 'قاعة',
  service: 'خدمة',
  clinic: 'عيادة',
  study: 'مذاكرة',
  cafe: 'كافتيريا',
  prayer: 'مصلى',
  library: 'مكتبة',
}
