import { fromNodeHeaders } from "better-auth/node"
import type { RequestHandler } from "express"

import type { Auth } from "./auth.ts"

declare global {
  namespace Express {
    interface Locals {
      /** Set by requireUser. */
      userId: string
    }
  }
}

/** Lets logged-in people through, and answers 401 to everyone else. */
export function requireUser(auth: Auth): RequestHandler {
  return async (req, res, next) => {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    })
    if (!session) {
      res.status(401).json({ error: "Not logged in" })
      return
    }
    res.locals.userId = session.user.id
    res.set("Cache-Control", "no-store")
    next()
  }
}
