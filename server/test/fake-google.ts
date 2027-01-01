type FakeState = {
  events: object[]
  /** When set, the calendar answers with this error instead. */
  calendarError: { status: number; reason: string } | null
  refreshRevoked: boolean
  /** Seconds until new access tokens expire. */
  expiresIn: number
  calendarRequests: URL[]
}

export const google: FakeState = {
  events: [],
  calendarError: null,
  refreshRevoked: false,
  expiresIn: 3600,
  calendarRequests: [],
}

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url")

const realFetch = globalThis.fetch

/** Stands in for Google. The login `code` is the email of who logs in. */
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init)
  const url = new URL(request.url)

  if (url.href === "https://oauth2.googleapis.com/token") {
    const body = new URLSearchParams(await request.text())
    if (body.get("grant_type") === "refresh_token") {
      return google.refreshRevoked
        ? Response.json({ error: "invalid_grant" }, { status: 400 })
        : Response.json({ access_token: "refreshed", expires_in: 3600 })
    }
    const email = body.get("code")!
    return Response.json({
      access_token: "first",
      refresh_token: "refresh",
      expires_in: google.expiresIn,
      scope: "openid email profile",
      id_token: [
        encode({ alg: "RS256", kid: "test" }),
        encode({
          iss: "https://accounts.google.com",
          aud: "client-id",
          sub: `google-${email}`,
          email,
          email_verified: true,
          name: "Priya Shah",
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 3600,
        }),
        "signature",
      ].join("."),
    })
  }

  if (url.host === "www.googleapis.com" && url.pathname.endsWith("/events")) {
    google.calendarRequests.push(url)
    if (google.calendarError) {
      const { status, reason } = google.calendarError
      return Response.json({ error: { errors: [{ reason }] } }, { status })
    }
    // Two pages, to prove that both are read.
    return url.searchParams.has("pageToken")
      ? Response.json({ items: google.events.slice(1) })
      : Response.json({
          items: google.events.slice(0, 1),
          nextPageToken: "second",
        })
  }

  if (url.hostname === "127.0.0.1" || url.hostname === "localhost") {
    return realFetch(input, init)
  }
  throw new Error(`Unexpected request to ${url}`)
}
