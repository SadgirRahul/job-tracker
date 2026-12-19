# Job Application Tracker

A full-stack MERN app for tracking job and internship applications, from "Applied" through interviews to an offer or rejection.

> **Status:** all planned features are built and tested. See [Known limitations](#known-limitations).

## The problem

When you apply to dozens of roles at once, details get lost in spreadsheets, emails and notes: which stage each application is at, when to follow up, which job description you applied to. This app keeps every application in one place, with its current status, key dates and notes, plus a dashboard that summarizes the search.

## Features

| Feature | Status |
|---|---|
| Register and log in (JWT auth, hashed passwords) | Done |
| Add, view, edit and delete applications | Done |
| Pipeline board: drag a card between Applied, OA, Interview, Offer and Rejected (or use its status menu) | Done |
| Search, filter by status, sort by date | Done |
| Dashboard: response rate, count per status, overdue and upcoming follow-ups | Done |
| Validation on both client and server, with clear error messages | Done |

## Main user workflows

1. A new user registers, then logs in.
2. The user adds an application with company, role, status, applied date, job link and notes.
3. As the application moves forward, the user updates its status and follow-up date.
4. The user searches and filters the list to find applications quickly.
5. The dashboard shows how the search is going overall.

## My role

I chose the idea, directed the work, and decided what went into the app:

- I picked a job application tracker because it solves a real problem for students applying to many roles.
- When the first version felt too basic, I decided to add the pipeline board and the dashboard.
- I ran the Code0 tasks, approved its plans before it changed any code, and sent problems back to be fixed.
- I tried the app as a user. One of my own entries exposed a bug: a follow-up date could be earlier than the applied date.

The code was written with AI tools, as described in [AI development experience](#ai-development-experience-code0).

## Key decisions

| Decision | Why |
|---|---|
| JWT login tokens | The API doesn't need to store sessions. The token only holds the user's id. |
| Every query filters by the logged-in user | Nobody can reach another user's data. Trying returns 404, which doesn't reveal that the record exists. |
| Validation in the form, the API and the database | The form gives quick feedback, and the API and database still protect the data if the form is bypassed. |
| Search, filtering and sorting in the API | The browser only receives what it needs to show. |
| Cards move before the save finishes | The board feels instant. If saving fails, the card goes back and a message appears. |
| The browser's own drag and drop, and CSS bars | No extra libraries to load or maintain. |
| "Overdue" is worked out in the browser | Only the browser knows the user's time zone. |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Axios |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens, bcryptjs |
| Validation | express-validator (API), Mongoose schema rules (database), form checks (client) |
| Security | helmet, CORS limited to the client origin, JSON body size limit |
| Testing | Jest, Supertest, mongodb-memory-server (API); Vitest, React Testing Library (client) |

## Architecture

```mermaid
flowchart LR
    U[Browser] --> C[React client<br/>Vite]
    C -- "HTTP /api (JSON)" --> S[Express API]
    S --> M[Middleware<br/>auth, validation, errors]
    M --> R[Routes → Controllers]
    R --> D[(MongoDB<br/>via Mongoose)]
```

```
job-tracker/
├── client/                 React frontend (Vite)
│   └── src/
│       ├── api/            Axios instance and API calls
│       ├── components/     Reusable UI components
│       ├── context/        Auth state shared across the app
│       ├── hooks/          Shared form and search behaviour
│       ├── pages/          One component per screen
│       ├── test/           Test setup and a fake API for tests
│       └── utils/          Validation, dates, token storage, API errors
├── server/                 Express backend
│   ├── src/
│   │   ├── config/         Database connection
│   │   ├── models/         Mongoose schemas
│   │   ├── controllers/    Request handling and business logic
│   │   ├── routes/         URL → controller mapping
│   │   ├── middleware/     Auth check, error handling
│   │   ├── validators/     Request validation rules
│   │   ├── utils/          Shared helpers
│   │   ├── app.js          Builds the Express app (imported by tests)
│   │   └── server.js       Connects to MongoDB and starts listening
│   └── tests/              API tests
├── docs/screenshots/       Screenshots used in this README
└── CODE0_LOG.md            Notes on Code0 usage during development
```

`app.js` and `server.js` are kept separate so tests can import the app and send requests to it without opening a port or connecting to the real database.

### API endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | No | API and database status |
| POST | `/api/auth/register` | No | Create an account; returns a token and the user |
| POST | `/api/auth/login` | No | Log in; returns a token and the user |
| GET | `/api/auth/me` | Yes | The logged-in user |
| POST | `/api/applications` | Yes | Add an application |
| GET | `/api/applications` | Yes | List your applications. Optional: `?status=`, `?search=` (company or role), `?sort=newest\|oldest` |
| GET | `/api/applications/stats` | Yes | Dashboard numbers: total, count per status, open follow-ups |
| GET | `/api/applications/:id` | Yes | One of your applications |
| PATCH | `/api/applications/:id` | Yes | Change only the fields you send; `""` clears an optional field |
| DELETE | `/api/applications/:id` | Yes | Delete an application |

Routes marked "Yes" need the header `Authorization: Bearer <token>`.

### Error responses

Every error is JSON with a `message`. Validation errors also list each field:

```json
{
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Email is not valid" }]
}
```

| Status | Meaning |
|---|---|
| 400 | Invalid input or malformed JSON |
| 401 | Not logged in, session expired, or wrong email or password |
| 404 | Not found, or it belongs to another user |
| 409 | Email already registered |
| 500 | Unexpected server error (details are logged, not returned) |

## Getting started

### Prerequisites
- Node.js 20 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

### 1. Clone and install
```bash
git clone https://github.com/SadgirRahul/job-tracker.git
cd job-tracker
npm run install:all
```

### 2. Configure environment variables
```bash
cp server/.env.example server/.env
```
Then edit `server/.env`:

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign login tokens |
| `JWT_EXPIRES_IN` | How long a login lasts, e.g. `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS |

### 3. Run in development
```bash
npm run dev
```
This starts the API on http://localhost:4000 and the React app on http://localhost:5173. Vite forwards `/api` requests to the API.

## Testing

```bash
npm test                    # API tests, then client tests
npm test --prefix server    # API tests only
npm test --prefix client    # client tests only
```

The API tests start a throwaway in-memory MongoDB, so they never touch your real data. The first run downloads a MongoDB binary, which takes a minute or two. The test database is pinned to MongoDB 8.0 (the long-term-support line) in `server/package.json`.

Jest runs with Node's `--experimental-vm-modules` flag. The MongoDB driver loads Node's `os` module with a dynamic `import()`, which Jest's sandbox only allows with that flag. Without it the driver sends an empty handshake and MongoDB refuses the connection ("Missing required sub-document 'driver' in the client metadata document").

What the automated tests cover (114 for the API, 35 for the client):

- **Accounts:** registering, logging in, duplicate emails, wrong passwords, and missing, expired or forged tokens
- **Applications:** creating, listing, searching, filtering, sorting, editing and deleting, plus the validation rules
- **Privacy:** one user can't see, count, change or delete another user's applications
- **Pages:** form errors, moving a card and undoing the move if saving fails, the delete confirmation, and the dashboard with no data
- **Dates:** "overdue" and "due today" just before and just after midnight

The main workflows were also run in Microsoft Edge against the real API with a scripted browser: registering, logging in, adding, dragging, editing, deleting, searching and the dashboard, at desktop and phone widths.

## Screenshots / demo

The data shown is made up.

**Pipeline board:** drag a card to another column to change its status.

![Pipeline board with a column for each status](docs/screenshots/board.png)

**Dashboard:** totals, response rate, count per status and follow-ups, with overdue ones first.

![Dashboard with totals, status bars and follow-ups](docs/screenshots/dashboard.png)

**Edit form**

![Pop-up form for editing an application](docs/screenshots/edit.png)

**List view:** search, status filter and sorting.

![List view filtered to interviews](docs/screenshots/list.png)

## AI development experience: Code0

I used Code0 for four development tasks. Full entries, with prompts and screenshots, are in [CODE0_LOG.md](CODE0_LOG.md).

### 1. Tests for the database models
- **Task:** write Jest tests for the User and Application models.
- **How Code0 helped:** it wrote 9 tests covering password hashing, unique emails and the validation rules.
- **What was checked:** a review with Claude Code found that the rejection tests passed for any error, even the wrong one. I sent this back to Code0, which made each test check the specific field or error code.
- **Outcome:** `server/tests/models.test.js`, commit `17d75e2`.

### 2. API to create and list applications
- **Task:** add routes with validation, search, a status filter and sorting.
- **How Code0 helped:** it wrote working routes and 13 tests, and kept each user's data separate.
- **What was checked:** The review found problems the passing tests had missed: dates were silently dropped, a repeated search parameter crashed the request, and a blank job link was rejected. After the fixes, I added an application on the site and tried the search and status filter.
- **Outcome:** Code0's version is commit `ecfabea`. Claude Code made the fixes in `50e23df`.

### 3. API to view, edit and delete an application
- **Task:** add the three routes, and fix a bug that allowed a follow-up date before the applied date.
- **How Code0 helped:** it wrote a plan, which I approved, then the routes, the fix and 50 tests.
- **What was checked:** on the site, I added two applications, edited one and moved another to Interview, and the changes were saved. The review found no bugs. Breaking four of the main rules on purpose made Code0's tests fail each time, as they should. Dragging, editing and deleting also worked in a browser.
- **Outcome:** commit `bfbdaef`.

### 4. Dashboard
- **Task:** add a statistics route and a page with the response rate, a bar for each status, and follow-ups.
- **How Code0 helped:** it planned and built both the API and the page, and pointed out that it couldn't check the phone layout itself.
- **What was checked:** I opened the finished dashboard on the site. The review tested it in a browser at desktop and phone widths, and its numbers matched the board before and after changes.
- **Outcome:** commit `f2757ae`.

### What stood out
- **Passing tests were not enough.** In task 2, all 40 tests passed while the dates were being lost.
- **Detailed prompts gave better results.** Tasks 3 and 4 listed exact rules and edge cases, and their reviews found no bugs. They also used a different AI model, so the prompts may not be the only reason.
- **Free models have limits.** Code0 reached OpenRouter's limit of 50 free requests a day, so tasks 3 and 4 used Claude Code as Code0's AI provider.

### Other AI tools

I also used Claude Code. It wrote the project setup, the models, the login system, the fixes in task 2 and the other pages, including the board. It also reviewed Code0's work and helped with the prompts and this documentation.

## Known limitations

- Login attempts are not rate limited.
- The login token is kept in `localStorage`, so a script injected into the page could read it. An HttpOnly cookie would be safer but needs CSRF protection.
- Logging out only removes the token from the browser; the token itself stays valid until it expires.
- There is no password reset, and email addresses aren't verified.
- The list loads every application at once, with no paging. That is fine for hundreds, but not for many thousands.
- Dragging cards needs a mouse. On phones and with a keyboard, use the status menu on each card.
- Only the current status is stored, not its history, so the response rate can't show how far a rejected application got.

## Future improvements

- Keep a history of status changes, to show how long each stage takes
- Email reminders for follow-ups
- Export applications to CSV
- Limit repeated login attempts, and add password reset
- Deploy the app and run the tests automatically on every push
