import "server-only"

import { cache } from "react"

import { fetchApi } from "@/lib/server-api"

export type SessionUser = { id: string; name: string }

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await fetchApi<{
    user: { id: string; name: string; email: string }
  } | null>("/auth/get-session")
  if (!session) return null
  const { id, name, email } = session.user
  return { id, name: name || email }
})
