"use client"

import { useMemo, useSyncExternalStore } from "react"

import { fromDayKey, toDayKey } from "@/lib/availability"

function subscribe(listener: () => void) {
  const timer = setInterval(listener, 60_000)
  document.addEventListener("visibilitychange", listener)
  return () => {
    clearInterval(timer)
    document.removeEventListener("visibilitychange", listener)
  }
}

/** Today in the visitor's time zone, or null while rendering on the server. */
export function useToday() {
  const key = useSyncExternalStore(
    subscribe,
    () => toDayKey(new Date()),
    () => null
  )
  return useMemo(() => (key ? fromDayKey(key) : null), [key])
}
