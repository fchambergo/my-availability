import { betterAuth } from "better-auth"
import { mongodbAdapter } from "better-auth/adapters/mongodb"
import mongoose from "mongoose"

import { supportsTransactions } from "./database.ts"
import { env } from "./env.ts"

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly"

/** Login and accounts. Call it once the database is connected. */
export async function createAuth() {
  const { connection } = mongoose
  return betterAuth({
    appName: "MyAvailability",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    // Uses Mongoose's connection. "usePlural" gives the same collection names as
    // the models: users, sessions, accounts and verifications.
    database: mongodbAdapter(connection.db!, {
      client: connection.getClient(),
      transaction: await supportsTransactions(),
      usePlural: true,
    }),
    emailAndPassword: { enabled: true },
    // Google tokens are only for this server, so the browser cannot ask for them.
    disabledPaths: ["/get-access-token", "/refresh-token"],
    session: {
      // A fixed length, because the client's server-side session check cannot
      // pass a renewed cookie on to the browser.
      expiresIn: 60 * 60 * 24 * 30,
      disableSessionRefresh: true,
    },
    account: {
      encryptOAuthTokens: true,
      // Lets someone who registered with one email connect a calendar from another.
      accountLinking: { allowDifferentEmails: true },
    },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
              prompt: "select_account",
              scope: [CALENDAR_SCOPE],
              // Needed to keep reading the calendar after the first hour.
              accessType: "offline",
            },
          }
        : {},
  })
}

export type Auth = Awaited<ReturnType<typeof createAuth>>
