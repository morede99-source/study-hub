import type { ComponentType } from 'react'
import { homeScreens } from '@/features/home'
import { mapScreens } from '@/features/map'
import { assistantScreens } from '@/features/assistant'
import { examScreens } from '@/features/exams'
import { academicScreens } from '@/features/academic'
import { financeScreens } from '@/features/finance'
import { serviceScreens } from '@/features/services'
import { extraScreens } from '@/features/extras'
import { profileScreens } from '@/features/profile'
import { Lab } from '@/features/_lab'

/** Every navigable screen, by route name. Each feature owns its own map. */
export const screens: Record<string, ComponentType> = {
  ...homeScreens,
  ...mapScreens,
  ...assistantScreens,
  ...examScreens,
  ...academicScreens,
  ...financeScreens,
  ...serviceScreens,
  ...extraScreens,
  ...profileScreens,
  _lab: Lab,
}

// expose screen names for QA tooling (scripts/sweep.mjs)
if (typeof window !== 'undefined') (window as any).__bpcScreens = Object.keys(screens)
