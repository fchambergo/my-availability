import assert from "node:assert/strict"
import { test } from "node:test"

import {
  aroundEvents,
  buildMessage,
  editDay,
  getDayAvailability,
  groupEventsByDay,
  type AvailabilitySettings,
  type BusyEvent,
} from "./availability.ts"

const TODAY = new Date(2027, 1, 1) // A Monday
const TUESDAY = new Date(2027, 1, 2)
const SETTINGS: AvailabilitySettings = {
  weeks: 1,
  includeWeekends: false,
  usualHours: { start: 540, end: 1020 },
  editedDays: {},
}

function event(
  id: string,
  start: string,
  end: string,
  extra: Partial<BusyEvent> = {}
): BusyEvent {
  return {
    id,
    title: id,
    isOptional: false,
    isAllDay: false,
    start: new Date(`2027-02-${start}`).toISOString(),
    end: new Date(`2027-02-${end}`).toISOString(),
    ...extra,
  }
}

const standup = event("standup", "02T10:00", "02T11:00")
const social = event("social", "02T14:00", "02T15:00", { isOptional: true })

test("hours go around events", () => {
  const events = groupEventsByDay([standup, social])
  const { ranges } = getDayAvailability(TUESDAY, TODAY, SETTINGS, events)
  assert.deepEqual(ranges, [
    { start: 540, end: 600 },
    { start: 660, end: 840 },
    { start: 900, end: 1020 },
  ])
  assert.match(
    buildMessage("", TODAY, SETTINGS, events),
    /Tuesday \(02\/02\): 9am - 10am, 11am - 2pm, 3pm - 5pm/
  )
})

test("edited hours win over optional events, never over the others", () => {
  const events = groupEventsByDay([standup, social])
  const edited = editDay(
    SETTINGS,
    TODAY,
    TUESDAY,
    [{ start: 540, end: 1020 }],
    events
  )
  const { ranges, isEdited } = getDayAvailability(
    TUESDAY,
    TODAY,
    edited,
    events
  )
  assert.equal(isEdited, true)
  assert.deepEqual(ranges, [
    { start: 540, end: 600 },
    { start: 660, end: 1020 },
  ])
})

test("an edited day gets its time back when the event is cancelled", () => {
  const edited = editDay(
    SETTINGS,
    TODAY,
    TUESDAY,
    [
      { start: 540, end: 600 },
      { start: 660, end: 1080 },
    ],
    groupEventsByDay([standup])
  )
  assert.deepEqual(getDayAvailability(TUESDAY, TODAY, edited, {}).ranges, [
    { start: 540, end: 1080 },
  ])
})

test("usual hours are not kept as an edit", () => {
  const events = groupEventsByDay([standup])
  const ranges = [{ start: 540, end: 1020 }]
  const edited = editDay(SETTINGS, TODAY, TUESDAY, ranges, events)
  assert.deepEqual(edited.editedDays, {})
})

test("short leftovers are not offered", () => {
  assert.deepEqual(
    aroundEvents(
      [{ start: 540, end: 720 }],
      [
        { start: 550, end: 600 },
        { start: 610, end: 660 },
      ]
    ),
    [{ start: 660, end: 720 }]
  )
})

test("all-day and overnight events cover the right days", () => {
  const days = groupEventsByDay([
    event("trip", "02T00:00", "04T00:00", {
      isAllDay: true,
      start: "2027-02-02",
      end: "2027-02-04",
    }),
    event("flight", "04T22:00", "05T06:00"),
    event("until midnight", "09T23:00", "10T00:00"),
    event("no length", "11T10:00", "11T10:00"),
  ])
  assert.deepEqual(
    Object.entries(days).map(([day, [{ start, end }]]) => [day, start, end]),
    [
      ["2027-02-02", 0, 1440],
      ["2027-02-03", 0, 1440],
      ["2027-02-04", 1320, 1440],
      ["2027-02-05", 0, 360],
      ["2027-02-09", 1380, 1440],
    ]
  )
  assert.deepEqual(
    getDayAvailability(TUESDAY, TODAY, SETTINGS, days).ranges,
    []
  )
})
