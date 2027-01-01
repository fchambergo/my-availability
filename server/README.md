# MyAvailability server

The API behind the client: accounts, saved settings and Google Calendar. It uses Express, Mongoose
with MongoDB, and Better Auth for logging in. It needs Node 24 or later and has no build step.

## Run it

1. Have MongoDB running. Either start a local one (`brew services start mongodb-community`) or create
   a cluster on MongoDB Atlas.
2. `npm install`
3. `cp .env.example .env`, then fill it in. `MONGODB_URI` is the address of the database.
4. In the Google Cloud Console:
   - **APIs & Services > Library**: turn on the **Google Calendar API**.
   - **Google Auth Platform > Data Access**: add the scope
     `https://www.googleapis.com/auth/calendar.events.readonly`.
   - **Google Auth Platform > Audience**: while the app is in testing, add everyone who will log in
     as a test user.
   - **Credentials**: the OAuth client needs the redirect URI
     `http://localhost:3000/api/auth/callback/google`.
5. `npm run dev`. The API listens on http://127.0.0.1:4000, and the client passes `/api` on to it.

Collections and indexes are created on the first start.

`npm test` runs against a temporary MongoDB and a stand-in for Google. The first run downloads that
MongoDB. To use an installed one instead: `MONGOMS_SYSTEM_BINARY=$(which mongod) npm test`.

## Database

The models are in `src/models`. `users` is the centre, and everything else points to it with `userId`.

| Collection | One document is | Important fields | Indexes |
| --- | --- | --- | --- |
| `users` | a person | `name`, `email`, `emailVerified`, `image` | unique `email` |
| `accounts` | a way to log in: password or Google | `userId`, `providerId`, `accountId`, hashed `password`, encrypted tokens | unique `providerId` + `accountId`; `userId` |
| `sessions` | a logged-in browser | `userId`, `token`, `expiresAt` | unique `token`; `userId`; removed at `expiresAt` |
| `verifications` | a Google login in progress | `identifier`, `value`, `expiresAt` | `identifier`; removed at `expiresAt` |
| `settings` | what a person shares | `userId`, `weeks`, `includeWeekends`, `usualHours`, `editedDays` | unique `userId` |

All of them also have `createdAt` and `updatedAt`. A `settings` document looks like this, with hours
in minutes from midnight:

```js
{
  userId: ObjectId("..."),
  weeks: 2,
  includeWeekends: false,
  usualHours: { start: 540, end: 1020 },      // 9am - 5pm
  editedDays: {
    "2027-02-02": [{ start: 660, end: 1020 }], // 11am - 5pm
    "2027-02-10": []                           // not free
  }
}
```

Better Auth writes the first four collections itself. It shares Mongoose's connection, but it checks
its own data, so validators and hooks added to those four models do not run when someone registers or
logs in. Their indexes always apply. `settings` goes through Mongoose completely.

## API

Everything except `/api/auth` needs a login.

| Request | What it does |
| --- | --- |
| `/api/auth/*` | Register, log in, log out and connect Google (Better Auth) |
| `GET /api/settings` | Weeks to share, include weekends, usual hours and edited days |
| `PATCH /api/settings` | Saves the fields that are sent |
| `GET /api/calendar?from&to` | Events that take up time, from each connected account's main calendar |

Events are read from Google each time and never stored. Google tokens are encrypted in the database.

## Before other people use it

- Set `MONGODB_URI` to a hosted database, `BETTER_AUTH_URL` to the client's live address, and
  `HOST=0.0.0.0` if the host needs it.
- Google must verify the app for the calendar scope. Until then only test users can log in, and
  Google ends their calendar permission after 7 days.
- There is no email service yet, so there is no "forgot password" and emails are not confirmed.
