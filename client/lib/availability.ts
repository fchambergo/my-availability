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

export const DEFAULT_SETTINGS: AvailabilitySettings = {
  weeks: 2,
  includeWeekends: false,
  usualHours: { start: 9 * 60, end: 17 * 60 },
  editedDays: {},
}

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
}

export function getDayAvailability(
  day: Date,
  today: Date,
  settings: AvailabilitySettings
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
    }
  }
  const isShared = date < addDays(startOfDay(today), settings.weeks * 7)
  const edited = settings.editedDays[toDayKey(date)]
  return {
    isEdited: edited !== undefined,
    isShared,
    isSelectable,
    ranges: edited ?? (isShared ? [settings.usualHours] : null),
  }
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
  ranges: TimeRange[] | null
): AvailabilitySettings {
  const editedDays = { ...settings.editedDays }
  const key = toDayKey(day)
  const next = ranges && normalizeRanges(ranges)
  const shared = getDayAvailability(day, today, {
    ...settings,
    editedDays: {},
  }).isShared
  const matchesUsual =
    next?.length === 1 &&
    next[0].start === settings.usualHours.start &&
    next[0].end === settings.usualHours.end

  if (!next || (matchesUsual && shared)) delete editedDays[key]
  else editedDays[key] = next
  return { ...settings, editedDays }
}

/** Edited days the user can still see and reset. */
export function countEditedDays(today: Date, settings: AvailabilitySettings) {
  return Object.keys(settings.editedDays).filter(
    (key) => getDayAvailability(fromDayKey(key), today, settings).isEdited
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
  settings: AvailabilitySettings
) {
  const trimmed = name.trim()
  const greeting = trimmed ? `Hi ${trimmed},` : "Hi,"
  const period =
    settings.weeks === 1
      ? "the next week"
      : `the next ${NUMBER_WORDS[settings.weeks] ?? settings.weeks} weeks`

  const lines = getSharedDays(today, settings).flatMap((day) => {
    const { ranges } = getDayAvailability(day, today, settings)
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

function isTimeRange(value: unknown): value is TimeRange {
  if (typeof value !== "object" || value === null) return false
  const { start, end } = value as Record<string, unknown>
  return (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    (start as number) >= 0 &&
    (end as number) <= DAY_END &&
    (start as number) < (end as number)
  )
}

/** Reads saved settings, falling back to defaults for anything malformed. */
export function parseSettings(raw: string | null): AvailabilitySettings {
  if (!raw) return DEFAULT_SETTINGS
  try {
    const saved = JSON.parse(raw) as Partial<AvailabilitySettings>
    const weeks = saved.weeks
    return {
      weeks:
        typeof weeks === "number" &&
        Number.isInteger(weeks) &&
        weeks >= MIN_WEEKS &&
        weeks <= MAX_WEEKS
          ? weeks
          : DEFAULT_SETTINGS.weeks,
      includeWeekends: saved.includeWeekends === true,
      usualHours: isTimeRange(saved.usualHours)
        ? saved.usualHours
        : DEFAULT_SETTINGS.usualHours,
      editedDays: Object.fromEntries(
        Object.entries(saved.editedDays ?? {}).filter(
          ([key, ranges]) =>
            /^\d{4}-\d{2}-\d{2}$/.test(key) &&
            Array.isArray(ranges) &&
            ranges.every(isTimeRange)
        )
      ),
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}
