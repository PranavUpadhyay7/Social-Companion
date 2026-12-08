# SceneMates

SceneMates is a Next.js nightlife discovery and social matching app. Events, groups and the landing page are public. Clubbers, profiles, matches, private media and chat require a registered Google account.

## Local setup

SceneMates needs Node.js 20.19 or newer (`.nvmrc` pins 24). Mongoose, the
MongoDB driver and `sharp` do not run on Node 18.

Install dependencies and create the local environment file:

```bash
npm install
cp .env.example .env.local
openssl rand -base64 32
```

Copy the generated value into `AUTH_SECRET` in `.env.local`. Do not paste it into source files or commit it.

Create a Google OAuth web client and add these local URLs:

- Authorized JavaScript origin: `http://localhost:3000`
- Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`

Then set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` in `.env.local`, start MongoDB, and run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Register once on the auth page, then use the login action with that same Google account on later visits.

## MongoDB data

`MONGODB_URI` defaults to `mongodb://127.0.0.1:27017/scenemates` in local development. The application stores:

- Auth.js users and minimal Google account linkage
- SceneMates profile fields and private GridFS media
- Vibed With records, conversations and messages
- Persistent groups, memberships and trusted event-attendance choices
- Confirmed-attendee event rooms whose messages expire 48 hours after the event date

Google passwords are never available to SceneMates. Provider access, refresh and ID tokens are removed before an account record is stored. Browser sessions use signed, HTTP-only cookies, and API authorization is derived from the server session rather than a user ID supplied by the client.

## Security notes

- Never commit `.env.local`, OAuth credentials, database connection strings or `AUTH_SECRET`.
- Use a separate OAuth client and database user for production.
- Use HTTPS in production and replace the local Google origin and callback with the exact production URLs.
- Give the production MongoDB user only the permissions this application needs.
- Profile uploads are type, signature, size and count checked before being stored. Photos are shrunk in the browser first; videos are sent as they are, so hosts with a request size limit (about 4.5 MB on Vercel) will refuse larger ones.
- Every photo (profile uploads and event covers) is re-encoded on the server with `sharp` before it is stored, which removes EXIF data such as GPS location. Videos are stored as uploaded and can still carry location metadata.
- iPhone HEIC photos are converted to JPEG in the browser when picked (Safari natively, other browsers with the `heic-to` converter, loaded only then). The server only ever accepts JPEG, PNG and WebP.
- Each stored photo also gets a small copy (600 px long side, WebP) for avatars and lists, served with `?size=thumb`. Photos stored before this get theirs on first request.
- Request bodies must declare a `Content-Length`; chunked bodies without one are refused (411) so the size limits cannot be bypassed.
- Promoters cannot publish their own events. Publishing needs the venue's approval and a platform review (a `platform_admin` role). The owner can click through those steps only when `ENABLE_DEMO_DATA=true`.
- New accounts start with only their Google name and photo, and are left out of Clubbers until the member has entered their own age (18+), a bio and a photo.
- The in-memory API rate limiter counts signed-in users by account and others by network address. It is suitable for local development. Replace it with a shared Redis-backed limiter before running multiple production instances.

Run the project checks with:

```bash
npm run check
```

Demo profiles and sample conversations are disabled by default. Set
`ENABLE_DEMO_DATA=true` only for an explicit local showcase; never enable it in
production.

“Going” is not a self-declared state. It is accepted only when the authenticated
member has a paid ticket or a confirmed guest-list entry. Event-community access
uses the same server-side rule.
