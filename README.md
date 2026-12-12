# TicketNest - Event Ticket Booking System

A full-stack event ticket booking app built test-first (red, green, refactor) for the
"TDD Kata: Event Ticket Booking System".

- **Backend**: a REST API where users register, log in, browse and search events, book tickets and
  cancel bookings. Admins create, edit and delete events and add seats.
- **Frontend**: a responsive single-page app for all of the above, with a dark and a light theme.

| | |
| --- | --- |
| Backend | Node 22, TypeScript, Express 5, Prisma 6, PostgreSQL 16, JWT, zod |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS 4, React Router 7 |
| Tests | Jest + supertest (backend), Vitest + React Testing Library (frontend) |

## Contents

1. [Run it locally](#run-it-locally)
2. [Screenshots](#screenshots)
3. [API](#api)
4. [Business rules](#business-rules)
5. [How the code is organised](#how-the-code-is-organised)
6. [Design decisions and trade-offs](#design-decisions-and-trade-offs)
7. [Test report](#test-report)
8. [My AI Usage](#my-ai-usage)
9. [Deployment notes](#deployment-notes)

## Run it locally

You need **Node 22+**, **npm** and **Docker Desktop** (for PostgreSQL).

### 1. Start the databases

From the repository root:

```bash
docker compose up -d
```

This starts two PostgreSQL containers: the development database on port **15432** and a separate
test database on port **15433** (unusual ports on purpose, so they do not clash with a PostgreSQL
you may already have installed).

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # then edit .env: set JWT_SECRET and ADMIN_PASSWORD
npm run db:migrate          # creates the tables
npm run seed                # creates the admin user from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD
npm run seed:events         # optional: adds 8 sample events
npm run dev                 # API on http://localhost:3000
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

Open <http://localhost:5173>. Register a normal user from the UI, or log in as the admin with the
email and password you put in `backend/.env`.

The Vite dev server forwards every `/api` request to the backend (`VITE_BACKEND_URL`, default
`http://localhost:3000`), so there is nothing else to configure.

### Run the tests

```bash
cd backend  && npm test            # unit + integration (needs the test database from step 1)
cd backend  && npm run test:coverage
cd frontend && npm test
cd frontend && npm run test:coverage
```

`npm run test:unit` in `backend` runs only the unit tests and needs no database.

## Screenshots

**Home: upcoming events (dark theme)**

![Home: upcoming events (dark theme)](docs/screenshots/03-events.png)

**The same page in the light theme**

![The same page in the light theme](docs/screenshots/12-light-theme.png)

**Search and filters**

![Search and filters](docs/screenshots/04-search.png)

**Booking confirmation**

![Booking confirmation](docs/screenshots/05-booked.png)

**My bookings, with one cancelled**

![My bookings, with one cancelled](docs/screenshots/07-my-bookings.png)

**Cancel confirmation**

![Cancel confirmation](docs/screenshots/06-cancel-confirm.png)

**Admin: add an event**

![Admin: add an event](docs/screenshots/08-admin.png)

**Admin: edit, delete, add seats**

![Admin: edit, delete, add seats](docs/screenshots/10-admin-list.png)

**A duplicate event code is rejected**

![A duplicate event code is rejected](docs/screenshots/09-admin-duplicate-code.png)

**Log in**

![Log in](docs/screenshots/01-login.png)

**Register**

![Register](docs/screenshots/02-register.png)

**Mobile layout**

![Mobile layout](docs/screenshots/11-mobile.png)

## API

All routes are under `/api`. Everything except register and login needs the header
`Authorization: Bearer <token>`.

| Method | Route | Who | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | anyone | Create an account. Returns `{ user, token }`. |
| POST | `/api/auth/login` | anyone | Log in. Returns `{ user, token }`. |
| GET | `/api/events` | user | Upcoming events (not started yet), soonest first. |
| GET | `/api/events/search` | user | Search by `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPricePaise`, `maxPricePaise`. |
| POST | `/api/events` | admin | Create an event. |
| PUT | `/api/events/:id` | admin | Update an event's details. |
| DELETE | `/api/events/:id` | admin | Delete an event (only if it has no bookings). |
| POST | `/api/events/:id/add-seats` | admin | Add seats: `{ "seats": 50 }`. |
| POST | `/api/events/:id/book` | user | Book tickets: `{ "tickets": 2 }`. |
| GET | `/api/bookings/me` | user | The logged-in user's bookings. |
| POST | `/api/bookings/:id/cancel` | owner | Cancel a booking and give the seats back. |

Errors always have the same shape, with a stable `code` the frontend can rely on:

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats are left for this event." } }
```

| Status | Codes |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_TICKET_COUNT`, `INVALID_SEAT_COUNT` |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `NOT_BOOKING_OWNER` |
| 404 | `NOT_FOUND`, `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND` |
| 409 | `EMAIL_ALREADY_REGISTERED`, `EVENT_CODE_TAKEN`, `EVENT_HAS_BOOKINGS`, `INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`, `BOOKING_ALREADY_CANCELLED` |

## Business rules

- **Event codes are unique**, on create and on update. Codes are trimmed and upper-cased first, so
  `rock-1` and `ROCK-1` are the same code.
- **Ticket count** must be a whole number of at least 1 and not more than the seats left. A request
  for too many is rejected with a clear error and the seat count does not change.
- **Events that have started cannot be booked.**
- **A booking records** the user, the event, the number of tickets, the total price at the moment
  of booking, the time of booking and a status (`confirmed` or `cancelled`). Changing the event's
  price later does not change old bookings.
- **Cancelling** is allowed only for the owner, only before the event starts and only once. The
  seats go back to the event.

## How the code is organised

### Backend (`backend/src`)

```
domain/          plain types and rules: Event, Booking, hasStarted, isValidTicketCount,
                 domain errors, search filter classes. No framework code.
repositories/    interfaces only: what the services need from storage.
services/        the use cases: AuthService, EventService, BookingService.
                 They know nothing about Express or Prisma.
infrastructure/  the real implementations: Prisma repositories, bcrypt, JWT, system clock.
http/            Express routes, controllers, zod validation, auth middleware, one error handler.
composition-root.ts   the single place where everything is wired together.
server.ts        reads the config and starts listening.
```

How this maps to SOLID:

- **Single responsibility**: controllers translate HTTP, services hold business rules, repositories
  talk to the database.
- **Open/closed**: each search filter is a small class (`NameFilter`, `VenueFilter`,
  `CategoryFilter`, `DateRangeFilter`, `PriceRangeFilter`). A new filter is a new class plus one
  line in the factory list; no existing filter changes.
- **Liskov**: tests swap the Prisma repositories for in-memory fakes behind the same interfaces.
- **Interface segregation**: small interfaces such as `EventReader`, `EventWriter`, `SeatInventory`
  instead of one big repository; each service asks only for what it uses.
- **Dependency inversion**: services depend on interfaces (`Clock`, `PasswordHasher`,
  `TokenService`, repositories); the composition root supplies the real ones.

### Frontend (`frontend/src`)

```
api/         typed fetch client; adds the token, turns backend errors into ApiError
auth/        AuthContext: who is logged in, login / register / logout
lib/         pure helpers: booking rules (can I book? can I cancel?), price and date formatting
hooks/       useAsyncData, useEvents, useNow, useTheme
components/  EventCard, BookingCard, SearchFilters, EventForm, Navbar, ThemeToggle, ...
pages/       Login, Register, Events (home), MyBookings, AdminEvents
```

## Design decisions and trade-offs

- **Money is stored as whole paise** (`ticketPricePaise`), never as decimals, so totals are exact.
- **No overselling.** Booking runs in a database transaction, and the seats are taken with one
  conditional `UPDATE ... WHERE seats_available >= tickets`. If two people race for the last seat,
  the database lets exactly one win. There is an integration test that fires many bookings at once
  at one seat; it failed with the first read-then-write version and passes with this one.
- **Cancelling is atomic too**: the status flips with `UPDATE ... WHERE status = 'confirmed'`, so a
  double click cannot return the seats twice.
- **Search filters run in memory** over the list of events. That keeps each filter a tiny, easily
  tested class. For a very large number of events I would push the filters into SQL.
- **`GET /api/events/search` also returns past events** (you asked for a date range, you get it);
  `GET /api/events` shows only upcoming ones. The Book button is disabled for started events.
- **`PUT /api/events/:id` does not change the seat count.** Seats change only through booking,
  cancelling and add-seats, so the number can always be trusted.
- **An event with bookings cannot be deleted** (409 `EVENT_HAS_BOOKINGS`), so nobody's booking
  history disappears.
- **The frontend re-checks nothing it cannot know.** It disables buttons to be helpful, but every
  rule is enforced by the API.
- **Light theme without duplicate styles**: components are written once with the dark palette; the
  light theme re-points the colour variables in `index.css`.

## Test report

Run on 12 December 2026 with `npm run test:coverage` in each folder. This is the real output, shortened to the summary lines.

| | Test suites | Tests | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- | --- | --- |
| Backend (Jest + supertest) | 22 passed | **158 passed** | 95.37% | 88.57% | 96.89% | 96.08% |
| Frontend (Vitest + Testing Library) | 15 passed | **91 passed** | 93.44% | 92.22% | 86.76% | 94.97% |

The backend integration tests run against a real PostgreSQL test database, including a
concurrency test in which many users race for the last seat.

### Backend

```text
PASS integration tests/integration/auth.test.ts
PASS integration tests/integration/bookings.test.ts
PASS integration tests/integration/concurrency.test.ts
PASS integration tests/integration/events.test.ts
PASS unit tests/unit/auth/login.test.ts
PASS unit tests/unit/auth/register.test.ts
PASS unit tests/unit/bookings/book-tickets.test.ts
PASS unit tests/unit/bookings/cancel-booking.test.ts
PASS unit tests/unit/bookings/my-bookings.test.ts
PASS unit tests/unit/bookings/past-events.test.ts
PASS unit tests/unit/bookings/ticket-count.test.ts
PASS unit tests/unit/domain/event-filters.test.ts
PASS unit tests/unit/events/add-seats.test.ts
PASS unit tests/unit/events/create-event.test.ts
PASS unit tests/unit/events/delete-event-with-bookings.test.ts
PASS unit tests/unit/events/delete-event.test.ts
PASS unit tests/unit/events/list-upcoming-events.test.ts
PASS unit tests/unit/events/search-events.test.ts
PASS unit tests/unit/events/update-event.test.ts
PASS unit tests/unit/infrastructure/bcrypt-password-hasher.test.ts
PASS unit tests/unit/infrastructure/config.test.ts
PASS unit tests/unit/infrastructure/jwt-token-service.test.ts

-------------------------------|---------|----------|---------|--------
File                           | % Stmts | % Branch | % Funcs | % Lines
-------------------------------|---------|----------|---------|--------
All files                      |   95.37 |    88.57 |   96.89 |   96.08
 src                           |     100 |     87.5 |     100 |     100
 src/domain                    |     100 |      100 |     100 |     100
 src/http                      |   94.82 |       90 |   88.88 |   94.54
 src/http/controllers          |     100 |      100 |     100 |     100
 src/http/middleware           |   95.45 |    88.88 |     100 |   95.23
 src/http/routes               |     100 |      100 |     100 |     100
 src/http/schemas              |     100 |      100 |     100 |     100
 src/infrastructure            |      90 |    57.14 |     100 |     100
 src/infrastructure/prisma     |   79.71 |    54.54 |   88.88 |   80.95
 src/services                  |   98.91 |    95.83 |     100 |   98.88
-------------------------------|---------|----------|---------|--------
Test Suites: 22 passed, 22 total
Tests:       158 passed, 158 total
```

`src/server.ts` and the seed scripts are left out of coverage: they only start the process.

### Frontend

```text
Test Files  15 passed (15)
Tests  91 passed (91)

-------------------|---------|----------|---------|---------
File               | % Stmts | % Branch | % Funcs | % Lines
-------------------|---------|----------|---------|---------
All files          |   93.44 |    92.22 |   86.76 |   94.97
 src/api           |   74.54 |     90.9 |   36.84 |      74
 src/auth          |   95.83 |       75 |     100 |     100
 src/components    |   96.19 |    93.52 |   98.03 |   98.73
 src/hooks         |   97.22 |      100 |   93.33 |     100
 src/lib           |     100 |    94.44 |     100 |     100
 src/pages         |   95.04 |    89.06 |   86.66 |   95.91
-------------------|---------|----------|---------|---------
```

## My AI Usage

### Tools

- **Claude Code** (Anthropic's coding agent, model Claude Fable 5.2), in the Claude desktop app.
  It was the only AI tool I used.

### How I used it

- I gave Claude the assessment PDF and my constraints (strict TDD, SOLID layering, real PostgreSQL,
  no code copied from other repositories).
- Claude wrote the tests first, ran them to see them fail, committed them, then wrote the
  implementation and committed it once the tests passed. That is why most features appear in the
  history as a `test(...)` commit followed by a `feat(...)` commit, with `refactor(...)` commits in
  between.
- Claude also wrote the Docker setup, the Prisma schema, the seed scripts, the styling and the
  first draft of this README.
- I asked for the visual direction (dark, minimal, soft), the light theme and the booking
  animation, ran the app, and reviewed the result.
- **Every commit Claude worked on carries a `Co-authored-by: Claude` trailer** and a line in the
  commit body saying what the AI did.
- The complete, unedited chat history is in [`prompts/`](prompts/).

### Reflection

> **DRAFT - Harshil: rewrite this part in your own words before submitting.** It must describe
> your real experience. The points below are only prompts for you.

- What worked well: _(for example: seeing each test fail before the code existed made the
  history easy to follow; the concurrency test caught a real overselling bug in the first version)_
- What I had to check or correct myself: _(for example: ...)_
- What I learned / what I would do differently next time: _(for example: ...)_
- Parts of the code I can explain without help, and parts I had to study: _(...)_

## Deployment notes

Not deployed. If you want to host it:

- **Database**: any managed PostgreSQL (Neon, Supabase, Railway). Set `DATABASE_URL`, then run
  `npx prisma migrate deploy` and `npm run seed`.
- **Backend**: `npm run build` then `npm start` on Render / Railway / Fly. Set `JWT_SECRET`,
  `CORS_ORIGIN` (the frontend's address) and the `ADMIN_*` variables as secrets.
- **Frontend**: `npm run build` produces static files in `frontend/dist` (Vercel / Netlify). In
  production the `/api` proxy does not exist, so either serve the frontend behind the same domain
  as the API or add a rewrite rule from `/api/*` to the backend.
