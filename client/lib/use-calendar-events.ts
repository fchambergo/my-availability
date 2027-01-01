"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import { groupEventsByDay, type BusyEvent } from "@/lib/availability"
import { callApi } from "@/lib/browser-api"

export type CalendarStatus =
  | "loading"
  | "connected"
  | "not-connected"
  | "reconnect"
  | "error"

const NO_EVENTS: BusyEvent[] = []

/**
 * Google Calendar events between two moments (ISO timestamps). Loads again
 * whenever the visitor comes back to the page.
 */
export function useCalendarEvents(from: string, to: string) {
  const [status, setStatus] = useState<CalendarStatus>("loading")
  const [events, setEvents] = useState(NO_EVENTS)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const query = new URLSearchParams({ from, to })
        const response = await callApi(`/calendar?${query}`, { signal })
        const result = (await response.json()) as {
          status: "connected" | "not-connected" | "reconnect"
          events?: BusyEvent[]
        }
        if (signal?.aborted) return
        setStatus(result.status)
        // Without an answer, the last known events are the safer guess.
        if (result.events) setEvents(result.events)
      } catch {
        if (!signal?.aborted) setStatus("error")
      }
    },
    [from, to]
  )

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const loadIfVisible = () => {
      if (document.visibilityState === "visible") void load(signal)
    }
    loadIfVisible()
    document.addEventListener("visibilitychange", loadIfVisible, { signal })
    return () => controller.abort()
  }, [load])

  const retry = useCallback(() => {
    setStatus("loading")
    void load()
  }, [load])

  const eventsByDay = useMemo(() => groupEventsByDay(events), [events])
  return { status, eventsByDay, retry }
}
