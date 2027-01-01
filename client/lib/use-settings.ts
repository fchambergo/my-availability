"use client"

import { useCallback, useRef, useState } from "react"

import type { AvailabilitySettings } from "@/lib/availability"
import { callApi } from "@/lib/browser-api"

/** Only what changed, so another open tab does not undo unrelated changes. */
function changedFields(
  before: AvailabilitySettings,
  after: AvailabilitySettings
) {
  return Object.fromEntries(
    Object.entries(after).filter(
      ([key, value]) => value !== before[key as keyof AvailabilitySettings]
    )
  )
}

/** Settings that show changes at once and save them to the account. */
export function useSettings(initial: AvailabilitySettings) {
  const [settings, setSettings] = useState(initial)
  const [saveFailed, setSaveFailed] = useState(false)
  const latest = useRef(initial)
  const saved = useRef(initial)
  const isSaving = useRef(false)

  const save = useCallback(async () => {
    // One request at a time, so an older one can never land last. Changes made
    // meanwhile go out together in the next one.
    if (isSaving.current) return
    isSaving.current = true
    try {
      while (latest.current !== saved.current) {
        const target = latest.current
        await callApi("/settings", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(changedFields(saved.current, target)),
          // Lets the request finish if the page is being closed.
          keepalive: true,
        })
        saved.current = target
      }
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    } finally {
      isSaving.current = false
    }
  }, [])

  const update = useCallback(
    (change: (current: AvailabilitySettings) => AvailabilitySettings) => {
      latest.current = change(latest.current)
      setSettings(latest.current)
      void save()
    },
    [save]
  )

  return { settings, update, saveFailed, retrySave: save }
}
