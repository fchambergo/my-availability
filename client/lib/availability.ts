import {
  addDays,
  format,
  isSameDay,
  isWeekend,
  parse,
  startOfDay,
} from "date-fns"

/** Minutes from midnight. `end` may be 1440, meaning the end of the day. */
export type TimeRange = { start: number; end: number }

export type AvailabilitySettings = {
  weeks: number
  includeWeekends: boolean
  usualHours: TimeRange
  /**
   * Days the user has edited, keyed by `yyyy-MM-dd`.
   * An empty list means the user is not free that day.
   */
  editedDays: Record<string, TimeRange[]>
}

export const MIN_WEEKS = 1
export const MAX_WEEKS = 26
export const TIME_STEP = 30
export const DAY_END = 24 * 60

/** An event from the server that takes up time. */
export type BusyEvent = {
  id: string
  title: string
  isOptional: boolean
  isAllDay: boolean
  /** yyyy-MM-dd for all-day events (`end` is the day after), else a timestamp. */
  start: string
  end: string
}

/** The part of an event that falls on one day. */
export type DayEvent = TimeRange &
  Pick<BusyEvent, "id" | "title" | "isOptional">

/** Events keyed by `yyyy-MM-dd`, in the visitor's time zone. */
export type EventsByDay = Record<string, DayEvent[]>

export function toDayKey(day: Date) {
  return format(day, "yyyy-MM-dd")
}

export function fromDayKey(key: string) {
  return parse(key, "yyyy-MM-dd", new Date(2000, 0, 1))
}

/** 540 -> "9am", 570 -> "9:30am", 1440 -> "12am" */
export function formatTime(minutes: number) {
  const { hour, minute, period } = timeParts(minutes)
  return minute === 0
    ? `${hour}${period}`
    : `${hour}:${String(minute).padStart(2, "0")}${period}`
}

/** 540 -> "9:00am" */
export function formatTimeLong(minutes: number) {
  const { hour, minute, period } = timeParts(minutes)
  return `${hour}:${String(minute).padStart(2, "0")}${period}`
}

function timeParts(minutes: number) {
  const hour24 = Math.floor(minutes / 60) % 24
  return {
    hour: hour24 % 12 || 12,
    minute: minutes % 60,
    period: hour24 < 12 ? "am" : "pm",
  }
}

export function formatRange(range: TimeRange) {
  return `${formatTime(range.start)} - ${formatTime(range.end)}`
}

/** Sorts ranges and joins the ones that touch or overlap. */
export function normalizeRanges(ranges: TimeRange[]): TimeRange[] {
  const result: TimeRange[] = []
  for (const range of [...ranges].sort((a, b) => a.start - b.start)) {
    const last = result.at(-1)
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end)
    } else {
      result.push({ ...range })
    }
  }
  return result
}

/** Splits events into days, using the browser's time zone for the hours. */
export function groupEventsByDay(events: BusyEvent[]): EventsByDay {
  const days: EventsByDay = {}
  for (const { id, title, isOptional, isAllDay, start, end } of events) {
    const from = isAllDay ? fromDayKey(start) : new Date(start)
    const to = isAllDay ? fromDayKey(end) : new Date(end)
    for (let day = startOfDay(from); day < to; day = addDays(day, 1)) {
      const part = {
        id,
        title,
        isOptional,
        start: from > day ? minutesInto(from) : 0,
        end: to >= addDays(day, 1) ? DAY_END : minutesInto(to),
      }
      if (part.start < part.end) (days[toDayKey(day)] ??= []).push(part)
    }
  }
  for (const list of Object.values(days)) {
    list.sort((a, b) => a.start - b.start || a.end - b.end)
  }
  return days
}

function minutesInto(date: Date) {
  return date.getHours() * 60 + date.getMinutes()
}

/**
 * What is left of `ranges` around the events. Pieces shorter than the smallest
 * slot are dropped, so a gap between two meetings is not offered as free time.
 */
export function aroundEvents(
  ranges: TimeRange[],
  events: TimeRange[]
): TimeRange[] {
  return normalizeRanges(events).reduce(
    (free, event) =>
      free.flatMap((range) => {
        if (event.end <= range.start || event.start >= range.end) return [range]
        return [
          { start: range.start, end: event.start },
          { start: event.end, end: range.end },
        ].filter((piece) => piece.end - piece.start >= TIME_STEP)
      }),
    ranges
  )
}

/**
 * Closes the gaps that only exist because of an event, so an edited day gets
 * the time back if that event is later moved or cancelled.
 */
function withoutEventGaps(ranges: TimeRange[], events: TimeRange[]) {
  const gaps = normalizeRanges(events).filter(
    (event) =>
      ranges.some((range) => range.end === event.start) &&
      ranges.some((range) => range.start === event.end)
  )
  return normalizeRanges([...ranges, ...gaps])
}

/** Moves one edge of a range, pushing the other so start stays before end. */
export function moveRange(
  range: TimeRange,
  edge: "start" | "end",
  value: number
): TimeRange {
  if (edge === "start") {
    return {
      start: value,
      end: range.end > value ? range.end : Math.min(value + 60, DAY_END),
    }
  }
  return {
    start: range.start < value ? range.start : Math.max(value - 60, 0),
    end: value,
  }
}

/** The next free hour after the last range, or null when the day is full. */
export function nextRange(ranges: TimeRange[]): TimeRange | null {
  const lastEnd = Math.max(...ranges.map((range) => range.end))
  if (lastEnd >= DAY_END) return null
  const start = lastEnd + 60 < DAY_END ? lastEnd + 60 : lastEnd
  return { start, end: Math.min(start + 60, DAY_END) }
}

export type DayAvailability = {
  isEdited: boolean
  /** Counted in the message: inside the shared weeks and not a hidden weekend. */
  isShared: boolean
  /** Can be opened and edited. */
  isSelectable: boolean
  /** null when nothing is set for the day, [] when the user is not free. */
  ranges: TimeRange[] | null
  events: DayEvent[]
}

/**
 * Hours go around every event. On a day the user has edited, their own hours
 * win over optional events but never over the others.
 */
export function getDayAvailability(
  day: Date,
  today: Date,
  settings: AvailabilitySettings,
  eventsByDay: EventsByDay
): DayAvailability {
  const date = startOfDay(day)
  const isSelectable =
    date >= startOfDay(today) && (settings.includeWeekends || !isWeekend(date))
  if (!isSelectable) {
    return {
      isEdited: false,
      isShared: false,
      isSelectable: false,
      ranges: null,
      events: [],
    }
  }
  const isShared = date < addDays(startOfDay(today), settings.weeks * 7)
  const edited = settings.editedDays[toDayKey(date)]
  const events = eventsByDay[toDayKey(date)] ?? []
  const hours = edited ?? (isShared ? [settings.usualHours] : null)
  return {
    isEdited: edited !== undefined,
    isShared,
    isSelectable,
    ranges:
      hours &&
      aroundEvents(hours, edited ? events.filter(isRequired) : events),
    events,
  }
}

export function isRequired(event: DayEvent) {
  return !event.isOptional
}

/** Every day the message covers, starting today. */
export function getSharedDays(today: Date, settings: AvailabilitySettings) {
  const start = startOfDay(today)
  return Array.from({ length: settings.weeks * 7 }, (_, i) =>
    addDays(start, i)
  ).filter((day) => settings.includeWeekends || !isWeekend(day))
}

/** Saves a day. Hours that match the usual ones are not kept as an edit. */
export function editDay(
  settings: AvailabilitySettings,
  today: Date,
  day: Date,
  ranges: TimeRange[] | null,
  eventsByDay: EventsByDay
): AvailabilitySettings {
  const editedDays = { ...settings.editedDays }
  const key = toDayKey(day)
  const { isShared, events } = getDayAvailability(
    day,
    today,
    settings,
    eventsByDay
  )
  const next = ranges && withoutEventGaps(ranges, events.filter(isRequired))
  const { usualHours } = settings
  const matchesUsual =
    isShared &&
    next?.length === 1 &&
    next[0].start === usualHours.start &&
    next[0].end === usualHours.end &&
    // Keeping the usual hours over an optional event is a real change.
    !events.some(
      (event) =>
        event.isOptional &&
        event.start < usualHours.end &&
        event.end > usualHours.start
    )

  if (!next || matchesUsual) delete editedDays[key]
  else editedDays[key] = next
  return { ...settings, editedDays }
}

/** Edited days the user can still see and reset. */
export function countEditedDays(today: Date, settings: AvailabilitySettings) {
  return Object.keys(settings.editedDays).filter(
    (key) => getDayAvailability(fromDayKey(key), today, settings, {}).isEdited
  ).length
}

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
]

export function buildMessage(
  name: string,
  today: Date,
  settings: AvailabilitySettings,
  eventsByDay: EventsByDay
) {
  const trimmed = name.trim()
  const greeting = trimmed ? `Hi ${trimmed},` : "Hi,"
  const period =
    settings.weeks === 1
      ? "the next week"
      : `the next ${NUMBER_WORDS[settings.weeks] ?? settings.weeks} weeks`

  const lines = getSharedDays(today, settings).flatMap((day) => {
    const { ranges } = getDayAvailability(day, today, settings, eventsByDay)
    if (!ranges?.length) return []
    return `${format(day, "EEEE (MM/dd)")}: ${ranges.map(formatRange).join(", ")}`
  })

  return lines.length
    ? `${greeting}\nhere's my availability for ${period}:\n${lines.join(",\n")}`
    : `${greeting}\nI'm not available for ${period}.`
}

export function describeSharedDays(
  today: Date,
  settings: AvailabilitySettings
) {
  const days = getSharedDays(today, settings)
  const first = days[0]
  const last = days[days.length - 1]
  const label = (day: Date) => format(day, "EEE, MMM d")
  return isSameDay(first, last)
    ? label(first)
    : `${label(first)} to ${label(last)}`
}
