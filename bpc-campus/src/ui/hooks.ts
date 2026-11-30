import { useEffect, useRef, useState } from 'react'

/** Re-render every `ms` milliseconds and return the current time. */
export function useNow(ms = 1000): Date {
  const [n, setN] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setN(new Date()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return n
}

export function useInterval(fn: () => void, ms: number | null) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (ms == null) return
    const id = window.setInterval(() => ref.current(), ms)
    return () => window.clearInterval(id)
  }, [ms])
}

export function useTimeout(fn: () => void, ms: number | null) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (ms == null) return
    const id = window.setTimeout(() => ref.current(), ms)
    return () => window.clearTimeout(id)
  }, [ms])
}

/** Simulated network latency for loading states (skeletons) — 0 in reduced-motion. */
export function useFakeLoad(ms = 650): boolean {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const id = window.setTimeout(() => setLoading(false), reduce ? 0 : ms)
    return () => window.clearTimeout(id)
  }, [ms])
  return loading
}
