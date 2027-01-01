import { toNodeHandler } from "better-auth/node"
import express, { type ErrorRequestHandler } from "express"
import { z } from "zod"

import type { Auth } from "./auth.ts"
import { requireUser } from "./require-user.ts"
import { calendarRouter } from "./routes/calendar.ts"
import { settingsRouter } from "./routes/settings.ts"

export function createApp(auth: Auth) {
  const app = express()
  app.disable("x-powered-by")
  app.use(express.json({ limit: "512kb" }))

  app.all("/api/auth/*path", toNodeHandler(auth))
  app.use("/api/settings", requireUser(auth), settingsRouter)
  app.use("/api/calendar", requireUser(auth), calendarRouter(auth))

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" })
  })
  app.use(handleError)
  return app
}

// Express recognises an error handler by its four arguments.
const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }
  if (error instanceof z.ZodError) {
    res.status(400).json({ error: z.prettifyError(error) })
    return
  }
  // Set by express.json() when a body is too large or is not JSON.
  if (error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ error: "The request could not be read" })
    return
  }
  console.error(error)
  res.status(500).json({ error: "Something went wrong" })
}
