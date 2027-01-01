import { Schema, model } from "mongoose"

/** One logged-in browser. Written by Better Auth. */
const sessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    ipAddress: String,
    userAgent: String,
  },
  { timestamps: true }
)

// MongoDB removes each session once it has expired.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const Session = model("Session", sessionSchema)
