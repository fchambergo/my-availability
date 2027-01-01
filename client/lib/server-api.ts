import "server-only"

import { headers } from "next/headers"

/** Where the API runs. The browser reaches it through /api (next.config.ts). */
const API_URL = process.env.API_URL || "http://127.0.0.1:4000"

/** Calls the API as the visitor who asked for the page. */
export async function fetchApi<T>(path: string): Promise<T> {
  const incoming = await headers()
  const forwarded = new Headers()
  for (const name of ["cookie", "x-forwarded-for"]) {
    const value = incoming.get(name)
    if (value) forwarded.set(name, value)
  }
  const response = await fetch(`${API_URL}/api${path}`, { headers: forwarded })
  if (!response.ok) throw new Error(`The API answered ${response.status}`)
  return response.json()
}
