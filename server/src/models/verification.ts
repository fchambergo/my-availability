import { Schema, model } from "mongoose"

/** Short-lived secrets, such as the state of a Google login in progress. */
const verificationSchema = new Schema(
  {
    identifier: { type: String, required: true, index: true },
    value: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
)

// MongoDB removes each entry once it has expired.
verificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const Verification = model("Verification", verificationSchema)
