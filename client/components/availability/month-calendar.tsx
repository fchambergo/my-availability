"use client"

import { useState } from "react"
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react"
import {
  addMonths,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
} from "date-fns"

import { DayCellContent, formatEventTime } from "@/components/availability/day-cell"
import { DayEditor } from "@/components/availability/day-editor"
import { EventCalendar } from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  formatRange,
  getDayAvailability,
  type AvailabilitySettings,
  type DayAvailability,
  type EventsByDay,
  type TimeRange,
} from "@/lib/availability"

// Days draw their own hours through renderMonthCell, so the calendar itself
// has no events to drag, resize or create.
const NO_EVENTS: CalendarEvent[] = []
const NO_INTERACTIONS = { drag: false, resize: false, selectSlot: false }

export function MonthCalendar({
  today,
  month,
  onMonthChange,
  settings,
  eventsByDay,
  onEditDay,
}: {
  today: Date
  month: Date
  onMonthChange: (month: Date) => void
  settings: AvailabilitySettings
  eventsByDay: EventsByDay
  /** `null` puts the day back to its usual hours. */
  onEditDay: (day: Date, ranges: TimeRange[] | null) => void
}) {
  return (
    <section
      aria-labelledby="month-title"
      className="flex h-[720px] min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-card xl:h-auto xl:flex-1"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3">
        <div>
          <h2
            id="month-title"
            aria-live="polite"
            className="text-lg font-medium"
          >
            {format(month, "MMMM yyyy")}
          </h2>
          <p className="text-xs text-muted-foreground">
            Select any day to change its hours
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-[38px]"
            onClick={() => onMonthChange(startOfMonth(today))}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            disabled={month <= startOfMonth(today)}
            onClick={() => onMonthChange(addMonths(month, -1))}
          >
            <CaretLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => onMonthChange(addMonths(month, 1))}
          >
            <CaretRightIcon />
          </Button>
        </div>
      </div>
      <EventCalendar
        className="flex-1"
        events={NO_EVENTS}
        view="month"
        date={month}
        onDateChange={(date) => onMonthChange(startOfMonth(date))}
        weekStartsOn={0}
        fixedWeeks={false}
        interactions={NO_INTERACTIONS}
        enableShortcuts={false}
        classNames={{
          monthView: "border-t-0",
          monthDayHeader: "p-2 leading-4 text-body",
        }}
        todayClassName="border-b-0 bg-transparent"
        renderMonthCell={({ day, isOutside }) => (
          <MonthDay
            day={day}
            isToday={isSameDay(day, today)}
            isOutside={isOutside || !isSameMonth(day, month)}
            availability={getDayAvailability(
              day,
              today,
              settings,
              eventsByDay
            )}
            usualHours={settings.usualHours}
            onEditDay={onEditDay}
          />
        )}
      >
        <EventCalendarContent />
      </EventCalendar>
    </section>
  )
}

function MonthDay({
  day,
  isToday,
  isOutside,
  availability,
  usualHours,
  onEditDay,
}: {
  day: Date
  isToday: boolean
  isOutside: boolean
  availability: DayAvailability
  usualHours: TimeRange
  onEditDay: (day: Date, ranges: TimeRange[] | null) => void
}) {
  const [open, setOpen] = useState(false)
  const { ranges, events, isEdited, isSelectable } = availability

  if (isOutside || !isSelectable) {
    return (
      <div className="flex h-full flex-col justify-between bg-subtle p-1">
        <DayCellContent
          dayNumber={day.getDate()}
          ranges={null}
          isToday={isToday && !isOutside}
          isMuted
        />
      </div>
    )
  }

  const hours = !ranges
    ? "no hours set"
    : ranges.length
      ? ranges.map(formatRange).join(", ")
      : "not free"
  const eventList = events
    .map((event) => `, ${event.title} ${formatEventTime(event)}`)
    .join("")

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`${format(day, "EEEE, MMMM d")}: ${hours}${isEdited ? ", edited" : ""}${eventList}`}
        className="flex h-full w-full cursor-pointer flex-col justify-between p-1 text-left -outline-offset-2 outline-free-border hover:bg-subtle focus-visible:outline-2 data-popup-open:bg-card data-popup-open:outline-2"
      >
        <DayCellContent
          dayNumber={day.getDate()}
          ranges={ranges}
          events={events}
          isEdited={isEdited}
          isToday={isToday}
        />
      </PopoverTrigger>
      <PopoverContent
        sideOffset={8}
        className="max-h-(--available-height) w-[328px] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border p-4 shadow-popover ring-0"
      >
        <DayEditor
          day={day}
          availability={availability}
          usualHours={usualHours}
          onSave={(next) => {
            onEditDay(day, next)
            setOpen(false)
          }}
          onUseUsualHours={() => onEditDay(day, null)}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  )
}
