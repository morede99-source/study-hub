# BPC CAMPUS — Build conventions

Interactive **frontend-only** iPhone prototype for Buraydah Colleges (كليات بريدة الأهلية).
React 18 + TypeScript + Vite + framer-motion + Phosphor icons. Builds to ONE self-contained HTML file (`../campus/index.html`).
No backend, no network calls, no real payments/auth. Everything simulated locally.

## Run / check
- Dev server (already running for agents): `http://127.0.0.1:5173/`
- Typecheck: `npx tsc --noEmit` (run from `bpc-campus/`)
- Screenshot a screen (393×852 iPhone, unframed): `node scripts/shot.mjs "go=<tab>:<screen>&p=<json>" /path/out.png [--dark] [--full] [--wait=1500] [--click=<css>]`
  - e.g. `node scripts/shot.mjs 'go=map:room&p={"code":"2111"}' out.png --full`
  - modal: `node scripts/shot.mjs 'present=examSession&p={"id":"net"}' out.png`
  - The script prints console/page errors — fix every one you cause.
  - View PNGs with the Read tool. Check BOTH light and `--dark`.
- Component gallery: `go=home:_lab`.

## Architecture
- `src/app/store.ts` — global store + **navigation API** (`nav`):
  - `nav.push(name, params)` / `nav.pop()` / `nav.replace()` — within the current tab's stack.
  - `nav.go(tab, name?, params?)` — cross-feature deep link: switch tab, reset its stack, push screen. Use for links that jump to another area (e.g. "عرض الموقع" → `nav.go('map','room',{code})`).
  - `nav.present(name, params)` / `nav.dismiss()` — full-screen modal (slides up, covers tab bar).
  - `nav.openSheet(name, {title, ...})` / `nav.closeSheet()` — bottom sheet rendering a registered screen (without `<Screen>`; just content).
  - `nav.alert({title, message, actions:[{label, style:'cancel'|'destructive'|'primary', onPress}]})` — iOS alert. Never use window.alert/confirm.
  - `nav.toast({title, body?, tone:'success'|'warning'|'danger'|'info'})` — banner.
  - `useStore(selector)`, `setFlag(key, value)` / `useFlag(key, fallback)` for small per-feature demo state that must survive navigation.
  - Shared exam session: `useStore(s => s.exam)`, `setExam(patch)`, `examRemainingSec(exam)`.
- Tabs: `home | map | exams | assistant | profile` (root screens: `home`, `map`, `exams`, `assistant`, `profile`).
- `src/app/route.tsx` — `useParams<T>()` reads the current screen's params; `useRoute()` gives `{presentation: 'stack'|'modal'|'sheet', depth}`.
- **Each feature owns `src/features/<feature>/`**: its `index.ts` exports a map `{ screenName: Component }`, plus `<feature>.css` (already imported globally). Put feature-only components in the feature folder. Do NOT edit other features' folders, `src/app/*`, `src/ui/*`, `src/styles/*` (except your own feature css), or `src/data/campus.ts` / `studyplan.ts` / `student.ts`, unless your brief says you own them. If you need something from the shared layer that is missing, build it locally in your feature folder.
- Search: features register searchable items in their `index.ts` with `registerSearch(() => SearchItem[])` from `@/lib/search` (rooms/buildings/places are already registered).

## Shared data (read-only for features)
- `@/data/campus` — CONCEPTUAL campus: `BUILDINGS`, `PLACES`, `roomByCode`, `directionsTo(code)` (campus + indoor route + Arabic steps + meters/minutes), `buildingByNumber`, `placeById`, `levelName`, `explainCode`. Room code `BFRR`: 2111 = building 2, floor 1 (الدور الأول), room 11.
- `@/data/studyplan` — OFFICIAL Computer Engineering plan (162 CH) + demo progress: `studentPlan()`, `progress()`, `currentCourses()`, `courseByCode`, `PROGRAM`, `PLAN_SOURCE`, `ELECTIVES`, `OPTION_A/B`.
- `@/data/student` — DEMO student Murad: `STUDENT`, `PROGRESS`, `SCHEDULE`, `classesOn(weekday)`, `studyDay()`, `sessionTimes()`, `upcomingExams()`, `examById(id)` (exam `net` = COE351 شبكات الحاسب, always "today", room 2111).
- `@/lib/time` — `fmtTime`, `fmtTimeLong`, `fmtDayMonth`, `fmtWeekday`, `fmtFull`, `fmtHijri`, `fmtRelative`, `fmtDuration`, `fmtClock`, `fmtSAR`, `greeting`, `today(h,m,dayOffset)`, `demoExamStart()`.
- `@/lib/arabic` — `normalize`, `tokens`, `extractRoomCodes`.
- Shared visuals: `@/components/CampusMap` (`CampusMapSVG` props: selected, route, youAreHere, pins, labels, dim, onBuildingPress), `@/components/FloorPlan` (`FloorPlanSVG`, `ZoomableFloorPlan` props: building, level, highlight, route, selected, onRoomPress, compact, accessible).
- Official research notes (verified facts with source URLs): `/tmp/claude-0/-home-user-study-hub/55f8ae5d-3d2a-5959-85d0-66fdd9af398f/scratchpad/research/*.md` (programs, studyplan, contacts, finance, calendar_rules, campus). Use them. Never invent official facts.

## UI kit (`@/ui`) — always use it before writing custom UI
`Screen` (title, large title, back button, compact bar on scroll, `trailing`, `footer`, `titleAccessory`, `subtitle`, `compact`, `bleed`, `fixed`, `transparentBar`), `ListGroup`/`ListRow` (inset grouped iOS lists, icon tiles, chevrons), `SectionHeader`, `KeyValue`, `Button` (filled|tinted|gray|plain|destructive|gold|glass; lg|md|sm), `IconButton`, `SegmentedControl`, `Chip`, `Toggle`, `SearchField`, `Field`, `Card`, `Pass` (Wallet-style gradient card: blue|slate|gold|night), `IconTile`, `Badge`, `StatusDot`, `Notice`, `ProgressBar`, `Ring`, `ActivityRings`, `Avatar`, `EmptyState`, `Skeleton`, `Sheet`, `TypingDots`, `BpcLogo` (official logo), `BrandArc`, `BookStroke`, `Pressable` (wrap every custom tappable), hooks `useNow`, `useInterval`, `useTimeout`, `useFakeLoad`.
Classes: `.t-large .t-title1 .t-title2 .t-title3 .t-headline .t-body .t-callout .t-subhead .t-footnote .t-caption`, `.ink-2 .ink-3 .c-tint .c-gold .c-green .c-red`, `.w5 .w6 .w7 .num .ltr .en`, layout `.row .col .stack .grow .between .wrap .grid-2 .grid-3 .hscroll .pad`. Inputs: `.input .textarea .select`.

## Design rules (non-negotiable)
1. **Arabic-first, RTL**. All copy in Arabic (Saudi-friendly, clear; light colloquial only where the brief uses it, e.g. «وش تحتاج اليوم؟»). Course codes/room numbers in Western digits. English only for official English names, wrapped with `className="en"`.
2. **Colors only via tokens** (`var(--tint)`, `var(--gold)`, `var(--ink-2)`, `var(--surface)`, `var(--separator)`…). No hard-coded hex except white on passes. Every screen must look right in light AND dark.
3. Brand: tint blue (logo book stroke), gold (logo arc — progress, countdowns, highlights), slate neutrals. Gold is an accent, not a background (except `Pass tone="gold"` sparingly). Max ~2 accent hues per screen + semantic colors.
4. Native iOS grammar: large titles, inset grouped lists, sheets, segmented controls, 16px gutters, generous spacing. Cards by role: `Pass` only for hero moments (next exam, ID, tuition summary); `ListGroup` for lists; `Card` for content blocks. Don't wrap everything in identical cards.
5. **No dead buttons.** Every tappable thing does something meaningful: navigates, opens a sheet, toggles state, shows a toast explaining the simulated result.
6. **Data provenance** — always visible where relevant: `<OfficialTag/>` for facts from bpc.edu.sa (put source in `source` prop), `<DemoTag/>` for illustrative data, `<ConceptTag/>` for campus layout/room numbers. Missing official data (e.g. bank IBAN) shows a placeholder «بانتظار اعتماد البيانات الرسمية» — never invent.
7. Motion: subtle, native-feeling. Use framer-motion for entering lists (short stagger ≤ 40ms, y: 8 → 0), springs for toggles/sheets. No gratuitous animation; respect reduced motion (MotionConfig handles framer).
8. Icons: `@phosphor-icons/react` (regular/duotone/fill weights). No emoji as icons.
9. Text never clipped or overflowing horizontally at 393px width. Long Arabic labels wrap or ellipsize deliberately.
10. Accessibility: buttons have labels (aria-label for icon-only), contrast ok in both themes.

## Quality bar
Looks like a commercial iOS app designed by Apple-level designers for a Saudi university. Before finishing: typecheck clean, screenshot every screen you built in light + dark, fix anything that looks off (spacing, alignment, overflow, empty areas, inconsistent radii), and make sure every interaction works.
