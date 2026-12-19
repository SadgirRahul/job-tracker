# Code0 Development Log

How the Code0 VS Code extension was used while building this project. Each entry separates what I did from what a review with Claude Code found. I also used Claude Code to draft the prompts and to help write this log.

---

## 1. Tests for the User and Application models
- **Date / time:** 19 Dec 2026, about 10:45–11:30
- **Area:** Testing
- **AI provider in Code0:** OpenRouter (free models)
- **What I asked Code0:** Write Jest tests for both models, changing no other file.
- **What Code0 produced or suggested:** 9 tests covering password hashing and hiding, unique emails, and the Application rules.
- **What I verified or changed myself:** I sent the problem described below back to Code0 and asked it for a fix. The testing was done in the Claude Code review.
- **What the Claude Code review found:** the rejection tests passed for any error, even the wrong one. I sent this back to Code0, which made each test check the specific field or error code. Removing the password check (`isModified`) from the User model then made the right test fail: "keeps the password working after changing the name".
- **Outcome:** `server/tests/models.test.js`, commit `17d75e2`. All 27 server tests passed.
- **Screenshots:** [prompt](docs/screenshots/code0/01-model-tests.png), [follow-up fix](docs/screenshots/code0/01-model-tests-fix.png)

## 2. API to create and list applications
- **Date / time:** 19 Dec 2026, about 11:35–12:10
- **Area:** API routes
- **AI provider in Code0:** OpenRouter (free models)
- **What I asked Code0:** Add routes to create and list applications for the logged-in user, with validation, search, status filter, sorting and tests.
- **What Code0 produced or suggested:** Working routes and 13 tests. Users could only see their own applications.
- **What I verified or changed myself:** After the fixes, I used it on the running site: I registered, added an application, searched and filtered by status.
- **What the Claude Code review found:** all tests passed, but the applied and follow-up dates were silently dropped, a repeated search parameter caused a 500 error, and a blank job link was rejected. I planned to have Code0 fix these, but its connection to OpenRouter failed, so Claude Code made the fixes.
- **Outcome:** Code0's version is commit `ecfabea`; the fixes are commit `50e23df`.
- **Screenshot:** [result](docs/screenshots/code0/02-applications-api.png)

## 3. API to view, edit and delete an application
- **Date / time:** 19 Dec 2026, about 17:25–17:40
- **Area:** API routes / bug fix
- **AI provider in Code0:** Claude Code. I switched after reaching OpenRouter's limit of 50 free requests a day ([screenshot](docs/screenshots/code0/openrouter-daily-limit.png)).
- **What I asked Code0:** Add the three routes, make sure users can't reach each other's applications, and reject a follow-up date before the applied date. That bug showed up in an entry I made while trying the app.
- **What Code0 produced or suggested:** A written plan first, then, once I approved it, the routes, the date check and 50 tests.
- **What I verified or changed myself:** I approved Code0's plan before it changed any code. Afterwards I used it on the running site: I added two applications, edited one and moved another to Interview on the board. The changes were saved. Deleting was tested in the Claude Code review.
- **What the Claude Code review found:** no bugs. Breaking four of the main rules on purpose made Code0's tests fail each time, as they should. Dragging, editing and deleting cards in a browser all saved correctly, and a follow-up date before the applied date was refused.
- **Outcome:** commit `bfbdaef`. All 108 server tests passed.
- **Screenshots:** [prompt](docs/screenshots/code0/03-edit-delete-api.png), [reading the code before planning](docs/screenshots/code0/03-edit-delete-api-reading.png)

## 4. Dashboard
- **Date / time:** 19 Dec 2026, about 18:30–18:45
- **Area:** API route / React page
- **AI provider in Code0:** Claude Code
- **What I asked Code0:** Add a statistics route and a dashboard page with the total, response rate, a bar for each status, and follow-ups marked as overdue, due today or upcoming.
- **What Code0 produced or suggested:** A plan, then the route, the page, links in the header, and tests. It said it couldn't check the phone layout itself and asked for that to be checked in a browser.
- **What I verified or changed myself:** I approved Code0's plan before it changed any code, and opened the finished dashboard on the running site. The detailed testing was done in the Claude Code review.
- **What the Claude Code review found:** no bugs. It checked the phone layout in Edge at 360px wide, and nothing scrolled sideways. The total, counts and percentage matched the board before and after cards were moved, edited and deleted.
- **Outcome:** commit `f2757ae`. All 114 server tests and 35 client tests passed.
- **Screenshot:** [result](docs/screenshots/code0/04-dashboard.png)
