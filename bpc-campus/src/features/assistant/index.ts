import { registerSearch } from '@/lib/search'
import { AssistantScreen } from './AssistantScreen'
import { AssistantAbout, AssistantExamples, AssistantSources } from './sheets'

export const assistantScreens = {
  assistant: AssistantScreen,
  /* sheet contents (nav.openSheet) */
  assistantExamples: AssistantExamples,
  assistantAbout: AssistantAbout,
  assistantSources: AssistantSources,
}

registerSearch(() => [
  {
    id: 'page:assistant',
    kind: 'page',
    title: 'مساعد كليات بريدة',
    subtitle: 'اسأل عن القاعات والإدارات والاختبارات والرسوم',
    keywords: ['المساعد', 'مساعد ذكي', 'اسأل', 'سؤال', 'محادثة', 'assistant', 'chat', 'ai'],
    action: { tab: 'assistant', screen: 'assistant' },
    weight: 4,
  },
])
