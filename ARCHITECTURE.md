# VeriFlow architecture

## Overview

The browser talks only to the Next.js app. Next.js serves the pages and forwards `/api` requests to FastAPI. FastAPI owns accounts, sessions, verification submits, and application reads. Postgres stores users, sessions, and applications.

```mermaid
flowchart LR
  Browser["Browser or WebView"]
  Next["Next.js UI and /api proxy"]
  API["FastAPI"]
  DB["Postgres"]
  Browser --> Next
  Next --> API
  API --> DB
```

`frontend/pyapi` is a copy of `backend/` so the published frontend folder still contains the Python API. Local development can run `backend/` directly.

## Runtime pieces

| Piece | Role |
| --- | --- |
| `frontend/src/app` | Pages for sign-in, the onboarding flow, and saved applications |
| `frontend/src/App.tsx` | Step state, theme, language, draft restore, and submit result handling |
| `frontend/src/components` | Forms, camera capture, review, login, and application list |
| `frontend/src/lib/api.ts` | Browser calls to `/api` |
| `frontend/src/app/api/[...path]/route.ts` | Forwards method, body, cookie, and fetch-site header to FastAPI |
| `frontend/src/server/ensureApi.ts` | Starts FastAPI on `127.0.0.1:3848` if `/api/health` is down |
| `backend/main.py` | Auth, applications, and verify |
| `backend/db.py` | Postgres connection and migration runner |
| `backend/migrations/001_accounts_and_applications.sql` | Schema |
| `sdk-examples/` | WebView hosts for the embed URL |

Local UI: `http://127.0.0.1:3847`. Local API: `http://127.0.0.1:3848`. The browser uses relative `/api` paths, so the same pages work behind the published host.

## Request path

1. A signed-out browser opens `/` and is sent to `/login`.
2. Register or login posts to `/api/auth/register` or `/api/auth/login`.
3. Next.js forwards the request to FastAPI.
4. FastAPI checks the email and password, stores a hash of a new session token, and sets the `veriflow_session` cookie.
5. Later browser calls send that cookie. Next.js copies it to FastAPI. FastAPI looks up the hashed token.
6. Submit posts the form, both JPEG data URLs, byte counts, and an attempt key to `/api/verify`.
7. FastAPI validates the payload, optionally simulates the network profile, and inserts one application row.
8. Your applications reads `/api/applications` and `/api/applications/{id}` for the signed-in user only.

If FastAPI cannot be reached, the proxy returns `502` with `api_unavailable`.

## Data

### users

`id`, `email`, `password_hash`, `created_at`. Email is unique. Passwords are hashed with bcrypt.

### sessions

`token_hash`, `user_id`, `expires_at`. The raw token is only in the cookie. The database stores SHA-256 of that token. Expired sessions are deleted when they are next read.

### applications

`id`, `user_id`, `flow`, `details`, `document_image`, `selfie_image`, byte counts, `status`, `reference`, `risk_band`, `attempt_key`, `created_at`.

`(user_id, attempt_key)` is unique. A retry with the same attempt key returns the existing row instead of inserting a second application.

List responses omit images. The detail response includes them, and only when `user_id` matches the session.

## Validation

The browser validates with Zod and React Hook Form so the person sees field errors before submit. FastAPI validates again:

- Known flow fields, trimmed, within length limits
- Email format and phone digits
- Country or nationality in the supported list
- Document type or role in the allowed set
- Both images are JPEG data URLs within the size limit
- The caller has a valid session

The step machine also refuses to skip ahead. Capture needs completed details and a document photo. Review needs both photos.

## Session and write checks

State-changing API calls refuse a request whose `Sec-Fetch-Site` is present and is not `same-origin` or `none`. If that header is missing, the request must include an `Origin`. The session cookie is HttpOnly and `SameSite=Lax`. On the published host it is also `Secure`.

Register and login allow 12 attempts per email in 15 minutes, then return `429`.

## Submit behavior

`POST /api/verify?simulate=fast|slow|fail_once`

- `fast` saves immediately
- `slow` waits 2.5 seconds, then saves
- `fail_once` returns `503` `simulated_failure` the first time it sees that user and attempt key, then saves on the next call

The browser keeps one attempt key in `sessionStorage` for the current tab. The submit button is disabled while a request is in flight and after a successful save. A failed submit can be retried. The client waits briefly between retries, and after three failures it pauses submits for 12 seconds.

The saved status is always `accepted` in this demo. `risk_band` is `medium` when the document photo is under 8,000 bytes, otherwise `low`. That rule is only a visible result field.

## Browser state

| State | Where |
| --- | --- |
| Session | HttpOnly cookie |
| Form draft, step, theme, language | `localStorage` |
| Captured photos for the draft | `sessionStorage` |
| Submit attempt key | `sessionStorage` |
| Light or dark mode | `localStorage`, or the `mode` query |
| Step events | In-memory list in the page, capped at 80 events. Nothing is sent to a server, and there is no analytics screen. |

Embed mode does not restore a draft. The page still posts `ready`, `step`, `submitted`, and `error` messages to a parent frame on the same origin, and to a Flutter in-app WebView handler when that handler exists.

## Capture

The camera uses `getUserMedia` and needs a secure context. The document camera prefers the rear camera. The selfie camera prefers the front camera and mirrors the preview. Each capture is drawn to a canvas, scaled so the long edge is at most 1280 pixels, and encoded as JPEG under about 280 KB. A file upload goes through the same JPEG path.

## Hosting

The published app is the `frontend` folder. It declares a Postgres database. FastAPI reads `DATABASE_URL`. If that variable is missing on the published host, the API refuses to fall back to the local database.

On startup, and again on an `/api` request, Next.js checks `http://127.0.0.1:3848/api/health`. If the check fails, it installs `frontend/pyapi/requirements.txt` when needed and starts uvicorn from `frontend/pyapi`.

## Tests

- Vitest covers workflow URL parsing, form schema, draft restore, the step machine, and the verify client.
- Playwright covers sign-in redirect, KYC submit with Fail once and Retry, saved applications, and the Hindi KYB embed URL.

## Limits of this design

The API accepts a complete form and two JPEG images and stores them. It does not inspect the photo content. Fail-once memory is kept in the FastAPI process, so a process restart can make Fail once fail again. The in-memory rate limit and circuit breaker are also process-local. That is enough for the demo and is not a production control plane.
