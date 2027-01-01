import { Router } from "express"
import { z } from "zod"

import type { Auth } from "../auth.ts"
import { getCalendar } from "../google-calendar.ts"

const calendarQuery = z.object({
  from: z.iso.datetime(),
  to: z.iso.datetime(),
})

export function calendarRouter(auth: Auth) {
  const router = Router()

  router.get("/", async (req, res) => {
    const { from, to } = calendarQuery.parse(req.query)
    try {
      res.json(await getCalendar(auth, res.locals.userId, from, to))
    } catch (error) {
      console.error("Could not read Google Calendar:", error)
      res.status(502).json({ error: "Could not read Google Calendar" })
    }
  })

  return router
}
