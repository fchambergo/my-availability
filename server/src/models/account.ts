import { Schema, model } from "mongoose"

/**
 * One way for a user to log in: a password ("credential") or Google. A user
 * can have several. Written by Better Auth.
 */
const accountSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    providerId: { type: String, required: true },
    /** The user's id at the provider. */
    accountId: { type: String, required: true },
    /** Hashed. Only for password accounts. */
    password: String,
    /** Encrypted, like the refresh token. Only for Google accounts. */
    accessToken: String,
    refreshToken: String,
    idToken: String,
    accessTokenExpiresAt: Date,
    refreshTokenExpiresAt: Date,
    scope: String,
  },
  { timestamps: true }
)

// A Google account can only belong to one user.
accountSchema.index({ providerId: 1, accountId: 1 }, { unique: true })

export const Account = model("Account", accountSchema)
