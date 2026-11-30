import { createContext, useContext } from 'react'
import type { Route, TabId } from './store'

export interface RouteCtx {
  route: Route
  tab: TabId | null
  depth: number // index in its stack (0 = root)
  isTop: boolean
  presentation: 'stack' | 'modal' | 'sheet'
}

export const RouteContext = createContext<RouteCtx>({
  route: { key: 'none', name: 'none' },
  tab: null,
  depth: 0,
  isTop: true,
  presentation: 'stack',
})

export const useRoute = () => useContext(RouteContext)
export function useParams<T = Record<string, any>>(): T {
  return (useContext(RouteContext).route.params ?? {}) as T
}

/** Titles of mounted screens, used for iOS-style back labels. */
export const screenTitles = new Map<string, string>()
