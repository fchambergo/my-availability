"use client"

import { useState } from "react"
import { addWeeks, endOfMonth, max, startOfMonth } from "date-fns"

import { FiltersPanel } from "@/components/availability/filters-panel"
import { MessagePanel } from "@/components/availability/message-panel"
import { MonthCalendar } from "@/components/availability/month-calendar"
import {
  WORKSPACE_LAYOUT,
  WorkspaceSkeleton,
} from "@/components/availability/workspace-skeleton"
import {
  editDay,
  MAX_WEEKS,
  type AvailabilitySettings,
} from "@/lib/availability"
import { useCalendarEvents } from "@/lib/use-calendar-events"
import { useSettings } from "@/lib/use-settings"
import { useToday } from "@/lib/use-today"

export function Workspace({
  initialSettings,
  connectFailed,
}: {
  initialSettings: AvailabilitySettings
  connectFailed: boolean
}) {
  const today = useToday()
  // "Today" depends on the visitor's time zone, so wait for the browser.
  if (!today) return <WorkspaceSkeleton />
  return (
    <LoadedWorkspace
      today={today}
      initialSettings={initialSettings}
      connectFailed={connectFailed}
    />
  )
}

function LoadedWorkspace({
  today,
  initialSettings,
  connectFailed,
}: {
  today: Date
  initialSettings: AvailabilitySettings
  connectFailed: boolean
}) {
  const [month, setMonth] = useState(() => startOfMonth(today))
  const { settings, update, saveFailed, retrySave } =
    useSettings(initialSettings)
  // Covers every week that can be shared, and further when looking ahead.
  const calendar = useCalendarEvents(
    today.toISOString(),
    max([addWeeks(today, MAX_WEEKS), endOfMonth(month)]).toISOString()
  )

  return (
    <main className={WORKSPACE_LAYOUT}>
      <FiltersPanel
        today={today}
        settings={settings}
        onChange={update}
        saveFailed={saveFailed}
        onRetrySave={retrySave}
        calendarStatus={calendar.status}
        onRetryCalendar={calendar.retry}
        connectFailed={connectFailed}
      />
      <MonthCalendar
        today={today}
        month={month}
        onMonthChange={setMonth}
        settings={settings}
        eventsByDay={calendar.eventsByDay}
        onEditDay={(day, ranges) =>
          update((current) =>
            editDay(current, today, day, ranges, calendar.eventsByDay)
          )
        }
      />
      <MessagePanel
        today={today}
        settings={settings}
        eventsByDay={calendar.eventsByDay}
        calendarStatus={calendar.status}
      />
    </main>
  )
}
