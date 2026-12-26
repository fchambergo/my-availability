"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"

import {
  fromDayKey,
  parseSettings,
  toDayKey,
  type AvailabilitySettings,
} from "@/lib/availability"

// Availability lives in this browser until the app has a backend. To move it,
// replace this hook; nothing else reads or writes the storage.
const listeners = new Set<() => void>()
const fallback = new Map<string, string>()

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? fallback.get(key) ?? ""
  } catch {
    return fallback.get(key) ?? ""
  }
}

function write(key: string, value: string) {
  fallback.set(key, value)
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage is full or blocked: keep the change for this visit.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function subscribeToDay(listener: () => void) {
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
    subscribeToDay,
    () => toDayKey(new Date()),
    () => null
  )
  return useMemo(() => (key ? fromDayKey(key) : null), [key])
}

export function useAvailability(userId: string) {
  const key = `my-availability:${userId}`
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => ""
  )
  const settings = useMemo(() => parseSettings(raw), [raw])
  const update = useCallback(
    (change: (current: AvailabilitySettings) => AvailabilitySettings) =>
      write(key, JSON.stringify(change(parseSettings(read(key))))),
    [key]
  )
  return [settings, update] as const
}
