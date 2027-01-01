# MyAvailability client

Next.js frontend for picking the hours you are free and copying them as a message.

## Run it

1. Set up and start the API first: see [../server/README.md](../server/README.md).
2. `npm install`
3. `npm run dev`, then open http://localhost:3000.

The browser only talks to this app. `next.config.ts` passes `/api` on to the server at
`http://127.0.0.1:4000`. Set `API_URL` to change that. It is read when the app is built, so
set it before `npm run build` too.

## Where things are

- `app/login`, `app/register`, `app/page.tsx`: the login and register pages and the main page.
- `components/availability`: the filters, calendar, day editor and message.
- `components/reui`, `components/ui`: ReUI and shadcn components, themed in `app/globals.css`.
- `lib/availability.ts`: the rules for which hours apply to a day, how they go around calendar
  events, and the message text. Tested by `npm test`.
- `lib/use-settings.ts`: shows changes at once and saves them to the server.
- `lib/use-calendar-events.ts`: loads Google Calendar events from the server.
