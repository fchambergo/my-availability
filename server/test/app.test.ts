import assert from "node:assert/strict"
import type { AddressInfo } from "node:net"
import { after, beforeEach, test } from "node:test"

import { MongoMemoryReplSet } from "mongodb-memory-server"

const mongo = await MongoMemoryReplSet.create()

Object.assign(process.env, {
  BETTER_AUTH_SECRET: "test-secret-that-is-long-enough-000",
  BETTER_AUTH_URL: "http://localhost:3000",
  GOOGLE_CLIENT_ID: "client-id",
  GOOGLE_CLIENT_SECRET: "client-secret",
  MONGODB_URI: mongo.getUri("test"),
})

const { google } = await import("./fake-google.ts")
const { default: mongoose } = await import("mongoose")
const { createApp } = await import("../src/app.ts")
const { createAuth } = await import("../src/auth.ts")
const { connectDatabase } = await import("../src/database.ts")
const { Account } = await import("../src/models/account.ts")
const { Settings } = await import("../src/models/settings.ts")
const { User } = await import("../src/models/user.ts")

await connectDatabase()
const server = createApp(await createAuth()).listen(0, "127.0.0.1")
await new Promise((resolve) => server.once("listening", resolve))
const { port } = server.address() as AddressInfo

after(async () => {
  server.closeAllConnections()
  server.close()
  await mongoose.disconnect()
  await mongo.stop()
})

/** A browser: keeps cookies between requests. */
class Visitor {
  cookies = new Map<string, string>()

  async request(path: string, method = "GET", body?: unknown) {
    const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
      method,
      redirect: "manual",
      headers: {
        origin: "http://localhost:3000",
        cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "),
        ...(body !== undefined && { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const [name, value] = cookie.split(";")[0]!.split(/=(.*)/s)
      if (value) this.cookies.set(name!, value)
      else this.cookies.delete(name!)
    }
    return response
  }

  register(email: string) {
    return this.request("/auth/sign-up/email", "POST", {
      name: "Sam",
      email,
      password: "correct horse",
    })
  }

  /** Goes to Google and back. Returns where the visitor ends up. */
  async viaGoogle(email: string, path = "/auth/sign-in/social") {
    const start = await this.request(path, "POST", {
      provider: "google",
      callbackURL: "/",
      errorCallbackURL: "/login",
    })
    const url = new URL(((await start.json()) as { url: string }).url)
    const query = new URLSearchParams({
      code: email,
      state: url.searchParams.get("state")!,
    })
    const callback = await this.request(`/auth/callback/google?${query}`)
    return { url, landedOn: callback.headers.get("location")! }
  }

  async calendar() {
    const response = await this.request(
      "/calendar?from=2027-02-01T00:00:00.000Z&to=2027-03-01T00:00:00.000Z"
    )
    return { code: response.status, body: await response.json() }
  }
}

const timed = (id: string, extra: object = {}) => ({
  id,
  summary: id,
  start: { dateTime: "2027-02-02T10:00:00-05:00" },
  end: { dateTime: "2027-02-02T11:00:00-05:00" },
  ...extra,
})

beforeEach(() => {
  Object.assign(google, {
    events: [],
    calendarError: null,
    refreshRevoked: false,
    expiresIn: 3600,
    calendarRequests: [],
  })
})

test("logged-out visitors get nothing", async () => {
  const visitor = new Visitor()
  assert.equal((await visitor.request("/settings")).status, 401)
  assert.equal((await visitor.request("/settings", "PATCH", {})).status, 401)
  assert.equal((await visitor.calendar()).code, 401)
})

test("register, save, log out and log in again", async () => {
  const visitor = new Visitor()
  assert.equal((await visitor.register("sam@example.com")).status, 200)
  const defaults = await (await visitor.request("/settings")).json()
  assert.deepEqual(defaults, {
    weeks: 2,
    includeWeekends: false,
    usualHours: { start: 540, end: 1020 },
    editedDays: {},
  })

  await visitor.request("/settings", "PATCH", { weeks: 6 })
  await visitor.request("/settings", "PATCH", {
    includeWeekends: true,
    editedDays: { "2027-02-10": [] },
  })
  await visitor.request("/auth/sign-out", "POST", {})
  assert.equal((await visitor.request("/settings")).status, 401)

  const wrong = await visitor.request("/auth/sign-in/email", "POST", {
    email: "sam@example.com",
    password: "wrong password",
  })
  assert.equal(wrong.status, 401)
  await visitor.request("/auth/sign-in/email", "POST", {
    email: "sam@example.com",
    password: "correct horse",
  })
  assert.deepEqual(await (await visitor.request("/settings")).json(), {
    ...(defaults as object),
    weeks: 6,
    includeWeekends: true,
    editedDays: { "2027-02-10": [] },
  })
})

test("each user has their own settings", async () => {
  const one = new Visitor()
  const two = new Visitor()
  await one.register("one@example.com")
  await two.register("two@example.com")
  await one.request("/settings", "PATCH", { weeks: 9 })
  const { weeks } = (await (await two.request("/settings")).json()) as {
    weeks: number
  }
  assert.equal(weeks, 2)
})

test("invalid settings are refused", async () => {
  const visitor = new Visitor()
  await visitor.register("invalid@example.com")
  for (const patch of [
    { weeks: 0 },
    { weeks: 27 },
    { usualHours: { start: 600, end: 600 } },
    { editedDays: { tomorrow: [] } },
    { weeks: "6" },
    { usualHours: { start: 540, end: 1020, $where: "1" } },
    { editedDays: { "2027-02-10": [{ start: 600, end: 540 }] } },
    { userId: "someone-else" },
    [],
  ]) {
    const response = await visitor.request("/settings", "PATCH", patch)
    assert.equal(response.status, 400, JSON.stringify(patch))
  }
})

test("a body that is not JSON or is too large is refused", async () => {
  const send = (body: string) =>
    fetch(`http://127.0.0.1:${port}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    })
  assert.equal((await send("{")).status, 400)
  assert.equal((await send(JSON.stringify("x".repeat(600_000)))).status, 413)
})

test("the models guard the database too", async () => {
  const visitor = new Visitor()
  await visitor.register("models@example.com")
  const user = await User.findOne({ email: "models@example.com" })
  assert.ok(user)
  for (const bad of [
    { weeks: 27 },
    { weeks: 1.5 },
    { usualHours: { start: 600, end: 540 } },
    { editedDays: { "2027-02-10": [{ start: 600, end: 540 }] } },
  ]) {
    await assert.rejects(
      new Settings({ userId: user._id, ...bad }).save(),
      { name: "ValidationError" },
      JSON.stringify(bad)
    )
  }
  await visitor.request("/settings", "PATCH", { weeks: 3 })
  await assert.rejects(new Settings({ userId: user._id }).save(), {
    code: 11000,
  })
})

test("expired logins are removed and duplicates are impossible", async () => {
  const describe = async (name: string) =>
    (await mongoose.connection.collection(name).indexes()).map(
      ({ key, unique, expireAfterSeconds }) =>
        [Object.keys(key).join("+"), unique && "unique", expireAfterSeconds]
          .filter((part) => part !== undefined)
          .join(" ")
    )
  const [users, sessions, accounts, verifications, settings] =
    await Promise.all(
      ["users", "sessions", "accounts", "verifications", "settings"].map(
        describe
      )
    )
  assert.deepEqual(users, ["_id", "email unique"])
  assert.deepEqual(sessions!.sort(), [
    "_id",
    "expiresAt 0",
    "token unique",
    "userId",
  ])
  assert.deepEqual(accounts!.sort(), [
    "_id",
    "providerId+accountId unique",
    "userId",
  ])
  assert.deepEqual(verifications!.sort(), ["_id", "expiresAt 0", "identifier"])
  assert.deepEqual(settings, ["_id", "userId unique"])
})

test("Google login asks for the calendar and reads busy events", async () => {
  google.events = [
    timed("meeting"),
    timed("optional", { attendees: [{ self: true, optional: true }] }),
    timed("maybe", {
      attendees: [{ self: true, responseStatus: "tentative" }],
    }),
    timed("someone else is optional", {
      attendees: [{ self: true }, { optional: true }],
    }),
    timed("all day", {
      start: { date: "2027-02-03" },
      end: { date: "2027-02-04" },
    }),
    timed("free", { transparency: "transparent" }),
    timed("declined", {
      attendees: [{ self: true, responseStatus: "declined" }],
    }),
    timed("office", { eventType: "workingLocation" }),
  ]
  const visitor = new Visitor()
  const { url, landedOn } = await visitor.viaGoogle("priya@example.com")
  assert.equal(landedOn, "/")
  assert.match(url.searchParams.get("scope")!, /calendar\.events\.readonly/)
  assert.equal(url.searchParams.get("access_type"), "offline")
  assert.equal(
    url.searchParams.get("redirect_uri"),
    "http://localhost:3000/api/auth/callback/google"
  )

  const { body } = await visitor.calendar()
  const { status, events } = body as {
    status: string
    events: { id: string; isOptional: boolean; isAllDay: boolean }[]
  }
  assert.equal(status, "connected")
  assert.deepEqual(
    events.map((event) => [event.id, event.isOptional, event.isAllDay]),
    [
      ["meeting", false, false],
      ["optional", true, false],
      ["maybe", true, false],
      ["someone else is optional", false, false],
      ["all day", false, true],
    ]
  )
})

test("Google tokens are encrypted and stay on the server", async () => {
  const visitor = new Visitor()
  await visitor.viaGoogle("tokens@example.com")
  const account = await Account.findOne({
    accountId: "google-tokens@example.com",
  })
  assert.ok(account?.accessToken && account.refreshToken)
  assert.notEqual(account.accessToken, "first")
  assert.notEqual(account.refreshToken, "refresh")
  const response = await visitor.request("/auth/get-access-token", "POST", {
    accountId: account.id,
  })
  assert.equal(response.status, 404)
})

test("an expired token is refreshed, a revoked one asks to reconnect", async () => {
  google.expiresIn = 1
  const visitor = new Visitor()
  await visitor.viaGoogle("expired@example.com")
  google.refreshRevoked = true
  assert.deepEqual((await visitor.calendar()).body, { status: "reconnect" })
  google.refreshRevoked = false
  assert.deepEqual((await visitor.calendar()).body, {
    status: "connected",
    events: [],
  })
})

test("Google Calendar problems are told apart", async (t) => {
  const log = t.mock.method(console, "error", () => {})
  const visitor = new Visitor()
  await visitor.viaGoogle("problems@example.com")

  google.calendarError = { status: 403, reason: "insufficientPermissions" }
  assert.deepEqual((await visitor.calendar()).body, { status: "not-connected" })
  google.calendarError = { status: 401, reason: "authError" }
  assert.deepEqual((await visitor.calendar()).body, { status: "reconnect" })
  google.calendarError = { status: 403, reason: "accessNotConfigured" }
  assert.equal((await visitor.calendar()).code, 502)
  assert.match(String(log.mock.calls[0]!.arguments[1]), /Calendar API is off/)
})

test("a password account can connect a Google calendar", async () => {
  const visitor = new Visitor()
  await visitor.register("work@example.com")
  assert.deepEqual((await visitor.calendar()).body, { status: "not-connected" })
  const { landedOn } = await visitor.viaGoogle(
    "personal@example.com",
    "/auth/link-social"
  )
  assert.equal(landedOn, "/")
  assert.deepEqual((await visitor.calendar()).body, {
    status: "connected",
    events: [],
  })
})

test("Google login does not take over a password account", async () => {
  await new Visitor().register("shared@example.com")
  const visitor = new Visitor()
  const { landedOn } = await visitor.viaGoogle("shared@example.com")
  assert.match(landedOn, /\/login\?error=account_not_linked/)
  assert.equal((await visitor.request("/settings")).status, 401)
})
