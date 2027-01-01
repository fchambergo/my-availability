import { Schema, model } from "mongoose"

/** Someone with an account. Created by Better Auth when they register. */
const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    emailVerified: { type: Boolean, required: true, default: false },
    /** Profile picture address, from Google. */
    image: String,
  },
  { timestamps: true }
)

export const User = model("User", userSchema)
