# MyAvailability client

Next.js frontend for picking the hours you are free and copying them as a message.

## Run it

1. `npm install`
2. `cp .env.example .env.local`
3. Set `BETTER_AUTH_SECRET` to the output of `openssl rand -base64 32`.
4. In the Google Cloud Console, create an OAuth client ID of type "Web application" with the
   redirect URI `http://localhost:3000/api/auth/callback/google`. Put its ID and secret in `.env.local`.
5. `npm run dev`, then open http://localhost:3000.

When you deploy, set the same variables on the host, change `BETTER_AUTH_URL` to the live address and
add `<live address>/api/auth/callback/google` as a redirect URI in Google.

## Where things are

- `app/login`, `app/page.tsx`: the login page and the main page.
- `components/availability`: the filters, calendar, day editor and message.
- `components/reui`, `components/ui`: ReUI and shadcn components, themed in `app/globals.css`.
- `lib/availability.ts`: the rules for which hours apply to a day, and the message text.
- `lib/use-availability.ts`: saves availability in this browser, per user. Replace this to use a backend.
- `lib/auth.ts`: Google login with Better Auth. Sessions are encrypted cookies, so there is no database.
