"use client"

import { useState } from "react"
import { GoogleLogoIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import type { CalendarStatus } from "@/lib/use-calendar-events"

const DESCRIPTIONS: Record<CalendarStatus, string> = {
  loading: "Checking your events",
  connected: "Connected. Your hours go around your events",
  "not-connected": "Connect it to keep your hours clear of events",
  reconnect: "Google needs your permission again",
  error: "We could not load your events",
}

/** Google Calendar connection, inside the filters. */
export function CalendarSection({
  status,
  connectFailed,
  onRetry,
}: {
  status: CalendarStatus
  /** The visitor just came back from Google without a connection. */
  connectFailed: boolean
  onRetry: () => void
}) {
  const [connecting, setConnecting] = useState<"idle" | "pending" | "failed">(
    connectFailed ? "failed" : "idle"
  )
  const needsPermission = status === "not-connected" || status === "reconnect"

  async function connect() {
    setConnecting("pending")
    // On success the browser leaves for Google, so the button stays pending.
    const { error } = await authClient
      .linkSocial({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/?calendar=failed",
        // Google only hands out lasting access when it asks for consent.
        additionalParams: { prompt: "consent select_account" },
      })
      .catch((error: unknown) => ({ error }))
    if (error) setConnecting("failed")
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-sm font-medium">Google Calendar</h2>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {DESCRIPTIONS[status]}
        </p>
      </div>
      {needsPermission && (
        <Button
          variant="outline"
          size="sm"
          className="h-[38px] w-full"
          onClick={connect}
          disabled={connecting === "pending"}
        >
          <GoogleLogoIcon aria-hidden />
          {status === "reconnect" ? "Reconnect" : "Connect calendar"}
        </Button>
      )}
      {status === "error" && (
        <Button
          variant="outline"
          size="sm"
          className="h-[38px] w-full"
          onClick={onRetry}
        >
          Try again
        </Button>
      )}
      {connecting === "failed" && (
        <p role="alert" className="text-xs text-destructive">
          We could not connect that Google account. It may belong to another
          login here.
        </p>
      )}
    </div>
  )
}
