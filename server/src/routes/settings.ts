import { Router } from "express"
import { z } from "zod"

import {
  DAY_END,
  MAX_EDITED_DAYS,
  MAX_RANGES_PER_DAY,
  MAX_WEEKS,
  MIN_WEEKS,
  Settings,
  type SettingsDocument,
} from "../models/settings.ts"

const timeRange = z
  .strictObject({
    start: z.number().int().min(0),
    end: z.number().int().max(DAY_END),
  })
  .refine((range) => range.start < range.end, "end must be after start")

/** The fields a user may change. Anything else, such as userId, is refused. */
const settingsPatch = z
  .strictObject({
    weeks: z.number().int().min(MIN_WEEKS).max(MAX_WEEKS),
    includeWeekends: z.boolean(),
    usualHours: timeRange,
    editedDays: z
      .record(z.iso.date(), z.array(timeRange).max(MAX_RANGES_PER_DAY))
      .refine(
        (days) => Object.keys(days).length <= MAX_EDITED_DAYS,
        "too many edited days"
      ),
  })
  .partial()

function toResponse(settings: SettingsDocument) {
  const { weeks, includeWeekends, usualHours, editedDays } = settings
  return { weeks, includeWeekends, usualHours, editedDays }
}

export const settingsRouter = Router()

settingsRouter.get("/", async (_req, res) => {
  const { userId } = res.locals
  // Someone who has not saved anything yet gets the defaults from the model.
  const settings =
    (await Settings.findOne({ userId })) ?? new Settings({ userId })
  res.json(toResponse(settings))
})

settingsRouter.patch("/", async (req, res) => {
  const { userId } = res.locals
  const patch = settingsPatch.parse(req.body)
  const settings = await Settings.findOneAndUpdate(
    { userId },
    {},
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  )
  settings.set(patch)
  // Writes only the changed fields, after checking them against the model.
  await settings.save()
  res.json(toResponse(settings))
})
