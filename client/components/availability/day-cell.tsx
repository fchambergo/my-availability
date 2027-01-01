import { CalendarBlankIcon, PencilSimpleIcon } from "@phosphor-icons/react/ssr"
import { cn } from "cn"

import {
  DAY_END,
  formatRange,
  formatTime,
  type DayEvent,
  type TimeRange,
} from "@/lib/availability"

const MAX_LINES = 3

export function HoursChip({
  variant,
  className,
  children,
}: {
  variant: "usual" | "edited" | "unavailable"
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "block truncate rounded-md p-1 text-xs leading-4 font-medium",
        variant === "usual" && "bg-free text-free-foreground",
        variant === "edited" &&
          "border border-free-border bg-free py-[3px] text-free-foreground",
        variant === "unavailable" && "bg-secondary text-body",
        className
      )}
    >
      {children}
    </span>
  )
}

export function EventChip({
  isOptional = false,
  className,
  children,
}: {
  isOptional?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "block truncate rounded-md border border-border-strong px-1 py-[3px] text-xs leading-4 text-body",
        isOptional && "border-dashed",
        className
      )}
    >
      {children}
    </span>
  )
}

export function formatEventTime(event: DayEvent) {
  return event.start === 0 && event.end === DAY_END
    ? "All day"
    : formatRange(event)
}

/** What a day looks like inside the month: hours and events on top, number at the bottom. */
export function DayCellContent({
  dayNumber,
  ranges,
  events = [],
  isEdited = false,
  isToday = false,
  isMuted = false,
}: {
  dayNumber: number
  ranges: TimeRange[] | null
  events?: DayEvent[]
  isEdited?: boolean
  isToday?: boolean
  isMuted?: boolean
}) {
  // Hours come first, but a day with events always shows at least one of them.
  const visible = (ranges ?? []).slice(0, MAX_LINES - (events.length ? 1 : 0))
  const hoursLines = ranges?.length === 0 ? 1 : visible.length
  const visibleEvents = events.slice(0, MAX_LINES - hoursLines)
  const hidden =
    (ranges?.length ?? 0) -
    visible.length +
    events.length -
    visibleEvents.length
  const chipClass = "max-sm:text-[10px] max-sm:leading-3 max-sm:whitespace-normal"

  return (
    <>
      <span className="flex min-h-0 w-full flex-col gap-1 overflow-hidden">
        {visible.map((range) => (
          <HoursChip
            key={range.start}
            variant={isEdited ? "edited" : "usual"}
            className={cn(
              chipClass,
              // Times such as "12:15pm - 5pm" barely fit the narrowest columns.
              formatRange(range).length > 11 &&
                "sm:text-[11px] sm:tracking-tighter"
            )}
          >
            {formatRange(range)}
          </HoursChip>
        ))}
        {ranges?.length === 0 && (
          <HoursChip variant="unavailable" className={chipClass}>
            Not free
          </HoursChip>
        )}
        {visibleEvents.map((event) => (
          <EventChip
            key={event.id}
            isOptional={event.isOptional}
            className="max-sm:hidden"
          >
            {event.start > 0 && `${formatTime(event.start)} `}
            {event.title}
          </EventChip>
        ))}
      </span>
      <span className="flex w-full shrink-0 items-center justify-between pl-1 max-sm:pl-0">
        <span className="flex min-w-0 items-center gap-1 text-xs text-body">
          {isEdited && (
            <PencilSimpleIcon
              className="size-4 shrink-0 text-edited"
              aria-hidden
            />
          )}
          {events.length > 0 && (
            <CalendarBlankIcon
              className="size-3.5 shrink-0 sm:hidden"
              aria-hidden
            />
          )}
          {hidden > 0 && (
            <span className="max-sm:hidden">
              +{hidden}
              {!isEdited && " more"}
            </span>
          )}
        </span>
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full text-sm",
            isMuted && "text-muted-foreground",
            isToday && "bg-primary font-medium text-primary-foreground"
          )}
        >
          {dayNumber}
        </span>
      </span>
    </>
  )
}
