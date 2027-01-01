"use client"

import { useState } from "react"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { PlusIcon, TrashIcon, XIcon } from "@phosphor-icons/react"
import { format } from "date-fns"

import { EventChip, formatEventTime } from "@/components/availability/day-cell"
import { TimeSelect } from "@/components/availability/time-select"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { PopoverDescription, PopoverTitle } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import {
  aroundEvents,
  formatRange,
  isRequired,
  moveRange,
  nextRange,
  normalizeRanges,
  type DayAvailability,
  type TimeRange,
} from "@/lib/availability"

/** Popover body. It mounts on open, so edits start from the saved day. */
export function DayEditor({
  day,
  availability,
  usualHours,
  onSave,
  onUseUsualHours,
  onClose,
}: {
  day: Date
  availability: DayAvailability
  usualHours: TimeRange
  onSave: (ranges: TimeRange[]) => void
  onUseUsualHours: () => void
  onClose: () => void
}) {
  const [initialRanges] = useState(availability.ranges ?? [usualHours])
  const [ranges, setRanges] = useState(initialRanges)
  const { events } = availability
  const isFree = ranges.length > 0
  const extraRange = isFree ? nextRange(ranges) : null
  const chosen = normalizeRanges(ranges)
  const saved = aroundEvents(chosen, events.filter(isRequired))
  const isCut = JSON.stringify(saved) !== JSON.stringify(chosen)

  function changeRange(index: number, edge: "start" | "end", value: number) {
    setRanges((current) =>
      current.map((range, i) =>
        i === index ? moveRange(range, edge, value) : range
      )
    )
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        // Days after the shared weeks start empty, so saving them is a change.
        if (ranges === initialRanges && availability.ranges) onClose()
        else onSave(ranges)
      }}
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <PopoverTitle className="text-base">
            {format(day, "EEEE, MMM d")}
          </PopoverTitle>
          <PopoverDescription className="text-xs">
            {availability.isShared
              ? "Only changes this day"
              : "After the weeks you are sharing"}
          </PopoverDescription>
        </div>
        <PopoverPrimitive.Close
          aria-label="Close"
          render={<Button variant="outline" size="icon" />}
        >
          <XIcon />
        </PopoverPrimitive.Close>
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="free-this-day">I am free this day</Label>
        <Switch
          id="free-this-day"
          checked={isFree}
          onCheckedChange={(checked) => setRanges(checked ? [usualHours] : [])}
        />
      </div>

      {isFree && (
        <div className="flex flex-col items-start gap-2">
          {ranges.map((range, index) => (
            <div key={index} className="flex w-full items-center gap-2">
              <TimeSelect
                edge="start"
                label={`Start time ${index + 1}`}
                value={range.start}
                onChange={(value) => changeRange(index, "start", value)}
              />
              <span className="text-sm text-muted-foreground">to</span>
              <TimeSelect
                edge="end"
                label={`End time ${index + 1}`}
                value={range.end}
                onChange={(value) => changeRange(index, "end", value)}
              />
              <Button
                variant="outline"
                size="icon"
                aria-label={`Remove hours ${index + 1}`}
                onClick={() =>
                  setRanges((current) => current.filter((_, i) => i !== index))
                }
              >
                <TrashIcon />
              </Button>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            disabled={!extraRange}
            onClick={() =>
              extraRange && setRanges((current) => [...current, extraRange])
            }
          >
            <PlusIcon />
            Add more hours
          </Button>
        </div>
      )}

      {events.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">On your calendar</h3>
          <ul className="flex max-h-36 flex-col gap-1 overflow-y-auto">
            {events.map((event) => (
              <li key={event.id}>
                <EventChip isOptional={event.isOptional}>
                  {formatEventTime(event)} {event.title}
                  {event.isOptional && " (optional)"}
                </EventChip>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            {events.some((event) => event.isOptional)
              ? "You can set hours over optional events."
              : "Your hours go around these events."}
          </p>
        </div>
      )}

      {isCut && (
        <p role="status" className="text-xs text-body">
          {saved.length
            ? `Around your events, this becomes ${saved.map(formatRange).join(", ")}.`
            : "Your events take up all of these hours, so you will show as not free."}
        </p>
      )}

      <hr />

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-[38px] flex-1"
          onClick={() => {
            onUseUsualHours()
            onClose()
          }}
        >
          {availability.isShared ? "Use usual hours" : "Clear this day"}
        </Button>
        <Button type="submit" size="sm" className="h-[38px] flex-1">
          Save day
        </Button>
      </div>
    </form>
  )
}
