# Job Application Tracker

A full-stack MERN app for tracking job and internship applications, from "Applied" through interviews to an offer or rejection.

> **Status:** in development. Sections marked TODO are filled in as the features are built.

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
git clone <repo-url>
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

TODO: list what the tests cover, and the manual checks done for the main workflows.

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

TODO: after development, summarize how Code0 was used. Pick 3–5 entries from [CODE0_LOG.md](CODE0_LOG.md), and for each one describe:
- the task
- how Code0 helped
- what I verified or changed myself
- the outcome

**Other AI tools:** The initial project setup (folder structure, packages, test configuration) was done with help from Claude Code, which also wrote the Mongoose models (`User.js`, `Application.js`), the auth API (routes, controller, validators, middleware, error handling) and its tests. Code0 built the first version of the create and list routes for applications; Claude Code reviewed them, then fixed and reorganized them (dates, blank fields, list query validation, separate controller and validators, extra tests). Code0 wrote the view, edit and delete routes, and the dashboard (API and page). Claude Code also wrote the login, register and applications pages (including the pipeline board), the client-side auth code and their tests. TODO: add anything else.

## Known limitations

- Login attempts are not rate limited.
- The login token is kept in `localStorage`, so a script injected into the page could read it. An HttpOnly cookie would be safer but needs CSRF protection.
- Logging out only removes the token from the browser; the token itself stays valid until it expires.

TODO: add others as you find them.

## Future improvements

TODO
