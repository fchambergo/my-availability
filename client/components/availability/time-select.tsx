"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DAY_END, formatTimeLong, TIME_STEP } from "@/lib/availability"

const TIMES = Array.from({ length: DAY_END / TIME_STEP + 1 }, (_, i) => ({
  value: i * TIME_STEP,
  label: formatTimeLong(i * TIME_STEP),
}))
const START_TIMES = TIMES.slice(0, -1)
const END_TIMES = TIMES.slice(1)

export function TimeSelect({
  edge,
  value,
  onChange,
  id,
  label,
}: {
  edge: "start" | "end"
  value: number
  onChange: (value: number) => void
  id?: string
  /** Names the field when there is no visible label. */
  label?: string
}) {
  const steps = edge === "start" ? START_TIMES : END_TIMES
  // Hours around a calendar event can fall between the usual steps.
  const times = steps.some((time) => time.value === value)
    ? steps
    : [...steps, { value, label: formatTimeLong(value) }].sort(
        (a, b) => a.value - b.value
      )
  return (
    <Select
      items={times}
      value={value}
      onValueChange={(next) => next !== null && onChange(next)}
    >
      <SelectTrigger id={id} aria-label={label} className="w-full min-w-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-64">
        {times.map((time) => (
          <SelectItem key={time.value} value={time.value}>
            {time.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
