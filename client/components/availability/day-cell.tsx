import { PencilSimpleIcon } from "@phosphor-icons/react/ssr"
import { cn } from "cn"

import { formatRange, type TimeRange } from "@/lib/availability"

const MAX_CHIPS = 3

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

/** What a day looks like inside the month: hours on top, number at the bottom. */
export function DayCellContent({
  dayNumber,
  ranges,
  isEdited = false,
  isToday = false,
  isMuted = false,
}: {
  dayNumber: number
  ranges: TimeRange[] | null
  isEdited?: boolean
  isToday?: boolean
  isMuted?: boolean
}) {
  const visible =
    ranges && ranges.length > MAX_CHIPS
      ? ranges.slice(0, MAX_CHIPS - 1)
      : (ranges ?? [])
  const hidden = (ranges?.length ?? 0) - visible.length
  const chipClass = "max-sm:text-[10px] max-sm:leading-3 max-sm:whitespace-normal"

  return (
    <>
      <span className="flex min-h-0 w-full flex-col gap-1 overflow-hidden">
        {visible.map((range) => (
          <HoursChip
            key={range.start}
            variant={isEdited ? "edited" : "usual"}
            className={chipClass}
          >
            {formatRange(range)}
          </HoursChip>
        ))}
        {hidden > 0 && (
          <span className="px-1 text-xs text-body">+{hidden} more</span>
        )}
        {ranges?.length === 0 && (
          <HoursChip variant="unavailable" className={chipClass}>
            Not free
          </HoursChip>
        )}
      </span>
      <span className="flex w-full shrink-0 items-center justify-between pl-1 max-sm:pl-0">
        <span>
          {isEdited && (
            <PencilSimpleIcon className="size-4 text-edited" aria-hidden />
          )}
        </span>
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full text-sm",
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
