"use client"

import { NumberField } from "@base-ui/react/number-field"
import {
  ArrowCounterClockwiseIcon,
  MinusIcon,
  PlusIcon,
} from "@phosphor-icons/react"

import { CalendarSection } from "@/components/availability/calendar-section"
import { EventChip, HoursChip } from "@/components/availability/day-cell"
import { Panel } from "@/components/availability/panel"
import { TimeSelect } from "@/components/availability/time-select"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  countEditedDays,
  describeSharedDays,
  formatRange,
  MAX_WEEKS,
  MIN_WEEKS,
  moveRange,
  type AvailabilitySettings,
} from "@/lib/availability"
import type { CalendarStatus } from "@/lib/use-calendar-events"

export function FiltersPanel({
  today,
  settings,
  onChange,
  saveFailed,
  onRetrySave,
  calendarStatus,
  onRetryCalendar,
  connectFailed,
}: {
  today: Date
  settings: AvailabilitySettings
  onChange: (
    change: (current: AvailabilitySettings) => AvailabilitySettings
  ) => void
  saveFailed: boolean
  onRetrySave: () => void
  calendarStatus: CalendarStatus
  onRetryCalendar: () => void
  connectFailed: boolean
}) {
  const editedCount = countEditedDays(today, settings)

  function setUsualHours(edge: "start" | "end", value: number) {
    onChange((current) => ({
      ...current,
      usualHours: moveRange(current.usualHours, edge, value),
    }))
  }

  return (
    <Panel aria-labelledby="filters-title" className="xl:w-[264px]">
      <h1 id="filters-title" className="text-lg font-medium">
        Your availability
      </h1>

      {saveFailed && (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-xs text-destructive">
            Your last changes are not saved yet.
          </p>
          <Button variant="outline" size="sm" onClick={onRetrySave}>
            Save again
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="weeks">Weeks to share</Label>
        <NumberField.Root
          id="weeks"
          value={settings.weeks}
          min={MIN_WEEKS}
          max={MAX_WEEKS}
          format={{
            style: "unit",
            unit: "week",
            unitDisplay: "long",
            maximumFractionDigits: 0,
          }}
          locale="en-US"
          onValueChange={(weeks) => {
            if (weeks !== null) {
              onChange((current) => ({ ...current, weeks: Math.round(weeks) }))
            }
          }}
        >
          <NumberField.Group className="flex items-center gap-2">
            <NumberField.Decrement
              aria-label="One week less"
              render={<Button variant="outline" size="icon" />}
            >
              <MinusIcon />
            </NumberField.Decrement>
            <NumberField.Input className="h-[38px] min-w-0 flex-1 rounded-lg border border-input px-3 text-center text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
            <NumberField.Increment
              aria-label="One week more"
              render={<Button variant="outline" size="icon" />}
            >
              <PlusIcon />
            </NumberField.Increment>
          </NumberField.Group>
        </NumberField.Root>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {describeSharedDays(today, settings)}
        </p>
      </div>

      <hr />

      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Label htmlFor="weekends">Include weekends</Label>
          <p className="text-xs text-muted-foreground">Saturdays and Sundays</p>
        </div>
        <Switch
          id="weekends"
          checked={settings.includeWeekends}
          onCheckedChange={(includeWeekends) =>
            onChange((current) => ({ ...current, includeWeekends }))
          }
        />
      </div>

      <hr />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-medium">Usual hours</h2>
          <p className="text-xs text-muted-foreground">
            Used on every day you have not edited
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Label htmlFor="usual-from">From</Label>
            <TimeSelect
              id="usual-from"
              edge="start"
              value={settings.usualHours.start}
              onChange={(value) => setUsualHours("start", value)}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Label htmlFor="usual-to">To</Label>
            <TimeSelect
              id="usual-to"
              edge="end"
              value={settings.usualHours.end}
              onChange={(value) => setUsualHours("end", value)}
            />
          </div>
        </div>
      </div>

      <hr />

      <CalendarSection
        status={calendarStatus}
        connectFailed={connectFailed}
        onRetry={onRetryCalendar}
      />

      <hr />

      <div className="flex flex-col gap-2 text-xs text-body">
        <h2 className="text-sm font-medium text-foreground">
          What the colors mean
        </h2>
        <div className="flex items-center gap-2">
          <HoursChip variant="usual" className="w-[88px]">
            {formatRange(settings.usualHours)}
          </HoursChip>
          Usual hours
        </div>
        <div className="flex items-center gap-2">
          <HoursChip variant="edited" className="w-[88px]">
            11am - 5pm
          </HoursChip>
          Edited day
        </div>
        <div className="flex items-center gap-2">
          <HoursChip variant="unavailable" className="w-[88px]">
            Not free
          </HoursChip>
          Left out of message
        </div>
        <div className="flex items-center gap-2">
          <EventChip className="w-[88px]">1pm Lunch</EventChip>
          Calendar event
        </div>
        <div className="flex items-center gap-2">
          <EventChip isOptional className="w-[88px]">
            3pm Demo
          </EventChip>
          Optional event
        </div>
      </div>

      <Button
        variant="outline"
        size="sm"
        className="mt-auto h-[38px] w-full"
        disabled={editedCount === 0}
        onClick={() => onChange((current) => ({ ...current, editedDays: {} }))}
      >
        <ArrowCounterClockwiseIcon />
        {editedCount === 0
          ? "No edited days"
          : `Reset ${editedCount} edited ${editedCount === 1 ? "day" : "days"}`}
      </Button>
    </Panel>
  )
}
