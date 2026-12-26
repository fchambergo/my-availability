import "server-only"

import { cache } from "react"
import { headers } from "next/headers"

import { auth } from "@/lib/auth"

export type SessionUser = { id: string; name: string; image: string | null }

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return null
  const { id, name, email, image } = session.user
  return { id, name: name || email, image: image ?? null }
})
