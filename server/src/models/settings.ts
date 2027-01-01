import { Schema, model, type InferSchemaType } from "mongoose"

export const MIN_WEEKS = 1
export const MAX_WEEKS = 26
export const DAY_END = 24 * 60
export const MAX_RANGES_PER_DAY = 48
export const MAX_EDITED_DAYS = 2000

const wholeNumber = {
  validator: Number.isInteger,
  message: "{PATH} must be a whole number",
}

/** Minutes from midnight. `end` may be 1440, meaning the end of the day. */
const timeRangeSchema = new Schema(
  {
    start: { type: Number, required: true, min: 0, validate: wholeNumber },
    end: { type: Number, required: true, max: DAY_END, validate: wholeNumber },
  },
  { _id: false }
)

timeRangeSchema.pre("validate", function () {
  if (this.start >= this.end) {
    this.invalidate("end", "end must be after start")
  }
})

/**
 * What a user has chosen to share. One per user, and kept apart from the user
 * so that login data and app data do not mix.
 */
const settingsSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    weeks: {
      type: Number,
      required: true,
      min: MIN_WEEKS,
      max: MAX_WEEKS,
      validate: wholeNumber,
      default: 2,
    },
    includeWeekends: { type: Boolean, required: true, default: false },
    usualHours: {
      type: timeRangeSchema,
      required: true,
      default: () => ({ start: 9 * 60, end: 17 * 60 }),
    },
    /**
     * Days with their own hours, keyed by yyyy-MM-dd. An empty list means not
     * free that day. Kept inside the settings because they are always read
     * together and there are never many.
     */
    editedDays: {
      type: Map,
      of: [timeRangeSchema],
      required: true,
      default: () => new Map(),
      validate: {
        validator: (days: Map<string, unknown>) => days.size <= MAX_EDITED_DAYS,
        message: "too many edited days",
      },
    },
  },
  { timestamps: true }
)

export type SettingsDocument = InferSchemaType<typeof settingsSchema>

export const Settings = model("Settings", settingsSchema)
