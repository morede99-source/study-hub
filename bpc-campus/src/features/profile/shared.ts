import { nav, setFlag, store, useFlag } from '@/app/store'

export const APP_NAME = 'BPC CAMPUS'
/** One version label for every screen (About, Settings, Profile, More). */
export const APP_VERSION = 'نموذج أولي 0.1'
export const APP_VERSION_SHORT = 'v0.1'
export const TAGLINE = 'كل ما تحتاجه في رحلتك الجامعية، في مكان واحد.'

/** The prototype has no authentication — explain instead of signing out. */
export function signOut() {
  nav.alert({
    title: 'تسجيل الخروج',
    message: 'هذا نموذج أولي للعرض: لا يوجد تسجيل دخول حقيقي، وبيانات الطالب «مراد» تجريبية. في الإصدار الفعلي يتم الدخول بالحساب الجامعي الموحّد وتُحفظ الجلسة بأمان على الجهاز.',
    actions: [
      { label: 'إعادة عرض المقدمة', onPress: () => nav.replayIntro() },
      { label: 'حسناً', style: 'cancel' },
    ],
  })
}

/* ---------------------------- Settings (demo) ----------------------------- */
export type NotifKey = 'exams' | 'classes' | 'fees' | 'services' | 'events' | 'digest'
export const NOTIF_DEFAULTS: Record<NotifKey, boolean> = {
  exams: true,
  classes: true,
  fees: true,
  services: true,
  events: false,
  digest: true,
}
const NOTIF_FLAG = 'settings.notif'
export const useNotifPrefs = () => useFlag<Record<NotifKey, boolean>>(NOTIF_FLAG, NOTIF_DEFAULTS)
export function setNotifPref(k: NotifKey, v: boolean) {
  const cur = (store.get().flags[NOTIF_FLAG] as Record<NotifKey, boolean> | undefined) ?? NOTIF_DEFAULTS
  setFlag(NOTIF_FLAG, { ...cur, [k]: v })
}

export const LARGE_TEXT_FLAG = 'settings.largeText'
export const BOLD_TEXT_FLAG = 'settings.boldText'
