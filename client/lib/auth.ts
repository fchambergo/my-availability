import "server-only"

import { betterAuth } from "better-auth"

// No `database` on purpose: sessions live in an encrypted, http-only cookie,
// so this frontend can run without a backend.
export const auth = betterAuth({
  appName: "MyAvailability",
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
})
