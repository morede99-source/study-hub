import { registerSearch, type SearchItem } from '@/lib/search'
import { ProfileScreen } from './ProfileScreen'
import { SettingsScreen } from './SettingsScreen'
import { AboutScreen } from './AboutScreen'

export const profileScreens = {
  profile: ProfileScreen,
  settings: SettingsScreen,
  about: AboutScreen,
}

/* ------------------------------- Smart search ----------------------------- */
registerSearch((): SearchItem[] => [
  {
    id: 'profile:page:profile',
    kind: 'page',
    title: 'حسابي',
    subtitle: 'بياناتي، البطاقة الجامعية والمؤشرات',
    keywords: ['حسابي', 'ملفي', 'بياناتي', 'الرقم الجامعي', 'profile', 'account'],
    action: { tab: 'profile', screen: 'profile' },
    weight: 4,
  },
  {
    id: 'profile:page:settings',
    kind: 'page',
    title: 'الإعدادات',
    subtitle: 'المظهر الداكن، الإشعارات، اللغة وإمكانية الوصول',
    keywords: ['إعدادات', 'اعدادات', 'الوضع الداكن', 'الوضع الليلي', 'داكن', 'فاتح', 'المظهر', 'إشعارات', 'تنبيهات', 'لغة', 'english', 'خط', 'حجم النص', 'settings', 'dark mode'],
    action: { tab: 'profile', screen: 'settings' },
    weight: 5,
  },
  {
    id: 'profile:page:about',
    kind: 'page',
    title: 'عن التطبيق',
    subtitle: 'المصادر الرسمية ومصدر البيانات',
    keywords: ['عن التطبيق', 'المصادر', 'مصدر', 'الإصدار', 'about', 'sources', 'version'],
    action: { tab: 'profile', screen: 'about' },
    weight: 3,
  },
])
