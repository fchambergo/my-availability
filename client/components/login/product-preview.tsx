import { CaretLeftIcon, CaretRightIcon, CopyIcon } from "@phosphor-icons/react/ssr"
import { cn } from "cn"
import { addDays } from "date-fns"

import { DayCellContent } from "@/components/availability/day-cell"
import {
  buildMessage,
  getDayAvailability,
  type AvailabilitySettings,
} from "@/lib/availability"

const TODAY = new Date(2027, 1, 1)
const FIRST_DAY = new Date(2027, 0, 31)
const SAMPLE: AvailabilitySettings = {
  weeks: 2,
  includeWeekends: false,
  usualHours: { start: 540, end: 1020 },
  editedDays: {
    "2027-02-02": [{ start: 660, end: 1020 }],
    "2027-02-04": [
      { start: 600, end: 720 },
      { start: 840, end: 1080 },
    ],
    "2027-02-10": [],
    "2027-02-12": [{ start: 540, end: 780 }],
  },
}
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MESSAGE = buildMessage("Priya", TODAY, SAMPLE, {})

/** A picture of the app for the login page. Nothing in it is interactive. */
export function ProductPreview() {
  return (
    <div
      aria-hidden
      className="relative hidden w-[760px] shrink-0 overflow-hidden bg-secondary select-none xl:block"
    >
      <div className="absolute top-20 left-20 flex h-[860px] w-[760px] flex-col overflow-hidden rounded-xl border bg-card shadow-card">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="text-lg font-medium">February 2027</p>
            <p className="text-xs text-muted-foreground">
              Select any day to change its hours
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-border-strong px-3 py-2 text-sm font-semibold">
              Today
            </span>
            <span className="rounded-lg border bg-subtle p-[9px] text-muted-foreground">
              <CaretLeftIcon className="size-4" />
            </span>
            <span className="rounded-lg border border-border-strong p-[9px]">
              <CaretRightIcon className="size-4" />
            </span>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b text-xs font-medium text-body">
          {WEEKDAYS.map((name) => (
            <span key={name} className="p-2">
              {name}
            </span>
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-5">
          {Array.from({ length: 35 }, (_, i) => {
            const day = addDays(FIRST_DAY, i)
            const { ranges, isEdited, isSelectable } = getDayAvailability(
              day,
              TODAY,
              SAMPLE,
              {}
            )
            const isMuted = !isSelectable || day.getMonth() !== 1
            return (
              <div
                key={i}
                className={cn(
                  "flex min-w-0 flex-col justify-between p-1",
                  i % 7 !== 6 && "border-r",
                  i < 28 && "border-b",
                  isMuted && "bg-subtle"
                )}
              >
                <DayCellContent
                  dayNumber={day.getDate()}
                  ranges={isMuted ? null : ranges}
                  isEdited={isEdited}
                  isToday={i === 1}
                  isMuted={isMuted}
                />
              </div>
            )
          })}
        </div>
      </div>
      <div className="absolute top-[472px] left-[400px] flex h-[404px] w-[304px] flex-col gap-4 rounded-xl border bg-card p-4 shadow-popover">
        <div className="flex min-h-0 flex-1 flex-col gap-2 text-sm">
          <p className="font-medium">Message</p>
          <p className="flex-1 overflow-hidden rounded-lg border border-input p-3 whitespace-pre-line">
            {MESSAGE}
          </p>
        </div>
        <span className="flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-base font-semibold text-primary-foreground">
          <CopyIcon className="size-4" />
          Copy message
        </span>
      </div>
    </div>
  )
}
