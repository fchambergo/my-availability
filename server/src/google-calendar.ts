import type { Auth } from "./auth.ts"
import { Account } from "./models/account.ts"

/** An event that takes up time. Free and declined events are left out. */
export type BusyEvent = {
  id: string
  title: string
  /** The person is an optional guest, or answered "Maybe". */
  isOptional: boolean
  isAllDay: boolean
  /** yyyy-MM-dd for all-day events (`end` is the day after), else a timestamp. */
  start: string
  end: string
}

export type CalendarResult =
  | { status: "connected"; events: BusyEvent[] }
  | { status: "not-connected" }
  /** Google no longer accepts the saved permission. */
  | { status: "reconnect" }

type GoogleEvent = {
  id: string
  status?: string
  summary?: string
  eventType?: string
  transparency?: string
  start?: { date?: string; dateTime?: string }
  end?: { date?: string; dateTime?: string }
  attendees?: { self?: boolean; optional?: boolean; responseStatus?: string }[]
}

type GoogleError = {
  error?: { errors?: { reason?: string }[] }
}

/** Google refused, and asking the person for permission again would fix it. */
class PermissionError extends Error {
  status: "not-connected" | "reconnect"

  constructor(status: "not-connected" | "reconnect") {
    super(status)
    this.status = status
  }
}

export function toBusyEvent(event: GoogleEvent): BusyEvent | null {
  const me = event.attendees?.find((attendee) => attendee.self)
  const start = event.start?.date ?? event.start?.dateTime
  const end = event.end?.date ?? event.end?.dateTime
  if (
    !start ||
    !end ||
    event.status === "cancelled" ||
    event.transparency === "transparent" ||
    event.eventType === "workingLocation" ||
    event.eventType === "birthday" ||
    me?.responseStatus === "declined"
  ) {
    return null
  }
  return {
    id: event.id,
    title: event.summary?.trim() || "Busy",
    isOptional: me?.optional === true || me?.responseStatus === "tentative",
    isAllDay: event.start?.date !== undefined,
    start,
    end,
  }
}

async function getAccessToken(auth: Auth, accountId: string, userId: string) {
  try {
    const { accessToken } = await auth.api.getAccessToken({
      body: { accountId, userId },
    })
    return accessToken
  } catch (error) {
    const cause = (error as { cause?: { error?: unknown } }).cause
    if (cause?.error === "invalid_grant") throw new PermissionError("reconnect")
    throw error
  }
}

async function listEvents(accessToken: string, from: string, to: string) {
  const events: BusyEvent[] = []
  let pageToken: string | undefined
  do {
    const url = new URL(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events"
    )
    url.search = new URLSearchParams({
      timeMin: from,
      timeMax: to,
      // Turns repeating events into one entry per date.
      singleEvents: "true",
      maxResults: "2500",
      fields:
        "nextPageToken,items(id,status,summary,eventType,transparency,start,end,attendees(self,optional,responseStatus))",
      ...(pageToken && { pageToken }),
    }).toString()

    const response = await fetch(url, {
      headers: { authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as GoogleError
      const reason = body.error?.errors?.[0]?.reason
      if (response.status === 401) throw new PermissionError("reconnect")
      if (reason === "insufficientPermissions") {
        throw new PermissionError("not-connected")
      }
      if (reason === "accessNotConfigured") {
        throw new Error(
          "The Google Calendar API is off. Turn it on in the Google Cloud Console under APIs & Services > Library."
        )
      }
      throw new Error(`Google Calendar answered ${response.status} ${reason}`)
    }

    const page = (await response.json()) as {
      items?: GoogleEvent[]
      nextPageToken?: string
    }
    for (const item of page.items ?? []) {
      const event = toBusyEvent(item)
      if (event) events.push(event)
    }
    pageToken = page.nextPageToken
  } while (pageToken)
  return events
}

/** Reads the main calendar of every Google account the user has connected. */
export async function getCalendar(
  auth: Auth,
  userId: string,
  from: string,
  to: string
): Promise<CalendarResult> {
  const accounts = await Account.find({ userId, providerId: "google" })
    .select("_id")
    .lean()
  if (!accounts.length) return { status: "not-connected" }

  try {
    const lists = await Promise.all(
      accounts.map(async ({ _id }) =>
        listEvents(await getAccessToken(auth, String(_id), userId), from, to)
      )
    )
    return { status: "connected", events: lists.flat() }
  } catch (error) {
    if (error instanceof PermissionError) return { status: error.status }
    throw error
  }
}
