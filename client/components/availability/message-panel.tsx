"use client"

import { useEffect, useRef, useState } from "react"
import { CheckIcon, CopyIcon } from "@phosphor-icons/react"

import { Panel } from "@/components/availability/panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  buildMessage,
  type AvailabilitySettings,
  type EventsByDay,
} from "@/lib/availability"
import type { CalendarStatus } from "@/lib/use-calendar-events"

export function MessagePanel({
  today,
  settings,
  eventsByDay,
  calendarStatus,
}: {
  today: Date
  settings: AvailabilitySettings
  eventsByDay: EventsByDay
  calendarStatus: CalendarStatus
}) {
  const [name, setName] = useState("")
  // Remembering the text means any later change turns "Copied" off by itself.
  const [copied, setCopied] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const message = buildMessage(name, today, settings, eventsByDay)
  const isCopied = copied === message
  const isChecking = calendarStatus === "loading"
  const mayMissEvents =
    calendarStatus === "error" || calendarStatus === "reconnect"

  useEffect(() => {
    if (copied === null) return
    const timer = setTimeout(() => setCopied(null), 4000)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setFailed(false)
      setCopied(message)
    } catch {
      setFailed(true)
      messageRef.current?.focus()
      messageRef.current?.select()
    }
  }

  return (
    <Panel aria-labelledby="message-title" className="xl:w-[304px]">
      <div className="flex flex-col gap-0.5">
        <h2 id="message-title" className="text-lg font-medium">
          Message to send
        </h2>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {isCopied
            ? "Copied. Paste it into any chat or email"
            : failed
              ? "Copying is blocked. Copy the selected text yourself"
              : "Updates as you change your days"}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="recipient">Who is it for?</Label>
        <Input
          id="recipient"
          value={name}
          placeholder="Name"
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <Label htmlFor="message">Message</Label>
        <Textarea
          ref={messageRef}
          id="message"
          readOnly
          value={message}
          className="min-h-64 flex-1 resize-none text-sm xl:field-sizing-fixed"
        />
      </div>
      {mayMissEvents && (
        <p role="alert" className="text-xs text-destructive">
          We could not check your Google Calendar, so this may offer times when
          you are busy.
        </p>
      )}
      <Button className="w-full" onClick={copy} disabled={isChecking}>
        {isCopied ? <CheckIcon /> : <CopyIcon />}
        {isChecking
          ? "Checking your calendar"
          : isCopied
            ? "Copied"
            : "Copy message"}
      </Button>
    </Panel>
  )
}
