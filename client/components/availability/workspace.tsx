"use client"

import { FiltersPanel } from "@/components/availability/filters-panel"
import { MessagePanel } from "@/components/availability/message-panel"
import { MonthCalendar } from "@/components/availability/month-calendar"
import {
  WORKSPACE_LAYOUT,
  WorkspaceSkeleton,
} from "@/components/availability/workspace-skeleton"
import { editDay } from "@/lib/availability"
import { useAvailability, useToday } from "@/lib/use-availability"

export function Workspace({ userId }: { userId: string }) {
  const today = useToday()
  const [settings, update] = useAvailability(userId)

  // "Today" depends on the visitor's time zone, so wait for the browser.
  if (!today) return <WorkspaceSkeleton />

  return (
    <main className={WORKSPACE_LAYOUT}>
      <FiltersPanel today={today} settings={settings} onChange={update} />
      <MonthCalendar
        today={today}
        settings={settings}
        onEditDay={(day, ranges) =>
          update((current) => editDay(current, today, day, ranges))
        }
      />
      <MessagePanel today={today} settings={settings} />
    </main>
  )
}
