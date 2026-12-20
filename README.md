<p align="center">
  <img src="docs/banner.svg" alt="EnvGuard: catch missing environment variables before they break a deploy" width="100%">
</p>

<p align="center">
  <a href="https://envguard.onrender.com"><img alt="Live app" src="https://img.shields.io/badge/live%20app-envguard.onrender.com-0B5D66?style=for-the-badge"></a>
  <a href="https://github.com/pujaa06/ENVGuard/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/pujaa06/ENVGuard/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Tests" src="https://img.shields.io/badge/tests-41%20passing-1e7a4c">
  <img alt="Stack" src="https://img.shields.io/badge/stack-MongoDB%20%7C%20Express%20%7C%20React%20%7C%20Node-16202a">
</p>

# EnvGuard

> **A deploy fails. The cause: a variable that exists in `dev` but was never added to `production`.**
> EnvGuard keeps the *names* of your environment variables for every environment, shows exactly what is missing where, gives your deploy pipeline a one-line check that **stops the release** when something is missing, and **keeps a history of every check** so you can see what ran and why it failed.

| | |
|---|---|
| **Live application** | https://envguard.onrender.com |
| **Source code** | https://github.com/pujaa06/ENVGuard |
| **Demo and extra documents** | [Google Drive folder](https://drive.google.com/drive/folders/1588SG7jiUZAksPe-NC9AqMc1yHj5mT2D?usp=sharing) |
| **Code0 development notes** | [docs/CODE0_NOTES.md](docs/CODE0_NOTES.md) |

**Contents:** [1. Problem](#1-the-problem-and-the-solution) · [2. Features](#2-features-and-user-workflows) · [3. Screenshots](#3-screenshots) · [4. Technologies](#4-technologies-used) · [5. Architecture](#5-application-architecture) · [6. Setup](#6-setup-and-installation) · [7. Run](#7-run-the-application) · [8. Testing and debugging](#8-testing-and-debugging) · [9. Validation and errors](#9-validation-and-error-handling) · [10. Code0](#10-ai-development-experience-code0) · [11. Limitations](#11-known-limitations) · [12. Evaluation map](#12-how-this-project-maps-to-the-evaluation)

---

## 1. The problem and the solution

**The problem.** Teams run the same app in several environments (dev, staging, production). Each one needs the same set of environment variables. When one is forgotten, the deploy breaks or, worse, the app starts and fails later. Comparing `.env` files by hand is slow, and pasting real secrets into a comparison tool is unsafe.

**The solution.** EnvGuard only ever handles variable **names**, never values.

1. A team adds its environments and the names of the variables in each.
2. EnvGuard shows a **key matrix**: every variable against every environment, with missing ones highlighted.
3. A **pipeline check** lets a CI/CD job send its key names before deploying and get a clear pass or fail.
4. Every check is saved to a **check history**, so the team can look back at which deploys were checked, when, and which keys were missing.

**Why it is safe by design.** When you paste a `.env` file, the values are stripped **in your browser** and only key names are sent. The API also rejects anything that looks like `KEY=value`, so even a direct API call cannot store a secret.

---

## 2. Features and user workflows

### Features
- **Accounts:** register and log in with JWT sessions; passwords hashed with bcrypt.
- **Projects and environments:** any number of environments per project (dev, staging, production or your own names).
- **Smart paste:** paste a whole `.env` file; comments, blank lines and `export` prefixes are handled, and a live counter shows how many keys were found and how many lines were skipped.
- **Key matrix:** one row per variable, one column per environment, missing keys flagged in red with a "show only missing keys" filter.
- **Compare two environments:** what is only in A, only in B, and in both.
- **Pipeline check:** `POST /api/check` with a project API key returns **200** when everything is present or **422** with the list of missing keys.
- **Deploy check history:** every pipeline check that reaches a result is saved (environment, pass or fail, missing keys, extra keys, time). `GET /api/projects/:id/checks` returns the latest 20, newest first. A logging failure never changes the pipeline response.
- **CI script:** `scripts/envguard-check.js` wraps the check and exits `0` (go), `1` (stop) or `2` (could not run).
- **API key management:** each project has its own key, which can be rotated at any time.
- **Data isolation:** users can only ever see their own projects and their own check history.

### Core workflows

| Workflow | Steps |
|---|---|
| **Find drift** | Register, create a project, add `dev` and `production` by pasting their `.env` files, read the matrix. |
| **Investigate** | Pick two environments in the compare panel to see exactly which keys differ. |
| **Block a bad deploy** | Copy the project's API key, add one pipeline step that runs `envguard-check.js`, and the release stops when keys are missing. |
| **Audit past deploys** | Call `GET /api/projects/:id/checks` to see the latest 20 checks, which passed, which failed, and what was missing. |
| **Recover from a leaked key** | Press "Create new key"; the old key stops working immediately. |

---

## 3. Screenshots

**Login and sign up**

![Login page](docs/login_page.png)

**Project page: key matrix, environments, compare and pipeline section**

![Project page with the key matrix](docs/screenshot-project.png)

**Automated test results**

![Test results](docs/test_cases.png)

**The pipeline check in a terminal** (real output from my run)

```text
$ node scripts/envguard-check.js production .env.production      # .env.production has DB_URL and API_KEY
EnvGuard: production looks good.                                  # exit code 0, deploy can continue

$ node scripts/envguard-check.js production .env.production      # API_KEY removed from the file
EnvGuard: production is missing 1 key(s): API_KEY                 # exit code 1, deploy is stopped
```

---

## 4. Technologies used

| Layer | Technology | Used for |
|---|---|---|
| Database | **MongoDB** (Atlas) with Mongoose | Users, projects, environments, check logs |
| Backend | **Node.js** + **Express.js** | REST API, validation, error handling |
| Frontend | **React 18** with Vite and React Router | Dashboard, matrix, compare and pipeline UI |
| Auth | JSON Web Tokens, bcryptjs | Sessions and password hashing |
| Testing | Jest, Supertest | Unit and API tests (41) |
| CI | GitHub Actions | Runs tests and the client build on every push |
| Hosting | Render (app) + MongoDB Atlas (database) | One web service serving API and UI |
| AI tooling | Code0 (CodeZero) VS Code extension | See [section 10](#10-ai-development-experience-code0) |

---

## 5. Application architecture

```mermaid
flowchart LR
  U["Developer<br/>React app in the browser"] -->|"/api + JWT"| API
  CI["Deploy pipeline<br/>envguard-check.js"] -->|"POST /api/check<br/>x-api-key"| API
  subgraph R["Render: one web service"]
    API["Express API<br/>Node.js"]
    API --- S["Serves the built React app"]
  end
  API --> DB[("MongoDB Atlas")]
```

### How a pipeline check works

```mermaid
sequenceDiagram
  participant P as Pipeline script
  participant A as Express API
  participant D as MongoDB
  P->>P: read the .env file, keep only key names
  P->>A: POST /api/check (environment, keys) + x-api-key
  A->>D: find project by API key, load the environment
  D-->>A: stored key names
  A->>D: save a CheckLog (failure here is ignored)
  A-->>P: 200 ok, or 422 with the missing keys
  P-->>P: exit 0 (deploy) or exit 1 (stop)
```

### Data model

```mermaid
erDiagram
  USER ||--o{ PROJECT : owns
  PROJECT ||--o{ ENVIRONMENT : has
  PROJECT ||--o{ CHECKLOG : records
  USER {
    string email
    string passwordHash
  }
  PROJECT {
    string name
    string apiKey
  }
  ENVIRONMENT {
    string name
    stringList keys
  }
  CHECKLOG {
    string environment
    boolean ok
    stringList missing
    stringList extra
    date createdAt
  }
```

Names are unique per owner (projects) and per project (environments). Only key **names** are stored, in environments and in check logs.

### Folder structure

```text
ENVGuard/
├─ client/                     React app (Vite)
│  └─ src/
│     ├─ pages/                AuthPage, ProjectsPage, ProjectPage
│     ├─ components/           Matrix, EnvEditor, ComparePanel, PipelinePanel
│     ├─ utils/parseEnv.js     strips values in the browser
│     └─ api.js                every backend call lives here
├─ server/
│  ├─ src/
│  │  ├─ models/               User, Project, Environment, CheckLog
│  │  ├─ controllers/          auth, project, environment, analysis, check
│  │  ├─ routes/               URL to controller wiring
│  │  ├─ middleware/           auth, central error handler, 404
│  │  ├─ utils/                compare.js (pure logic), keys.js (validation)
│  │  ├─ app.js                Express app (no server start, so tests can import it)
│  │  └─ server.js             starts the database connection and the server
│  └─ tests/                   unit tests and API tests
├─ scripts/envguard-check.js   pipeline helper
├─ docs/                       screenshots, banner, Code0 notes
├─ .github/workflows/ci.yml    CI: tests and client build
├─ render.yaml                 hosting configuration
└─ DEPLOY.md                   deployment guide
```

### API reference

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | none | Create an account |
| POST | `/api/auth/login` | none | Log in, receive a token |
| GET | `/api/auth/me` | JWT | Current user |
| GET, POST | `/api/projects` | JWT | List or create projects |
| GET, DELETE | `/api/projects/:id` | JWT | Project with its environments, or delete it |
| POST | `/api/projects/:id/rotate-key` | JWT | Issue a new pipeline API key |
| PUT, DELETE | `/api/projects/:id/environments/:name` | JWT | Create or replace, or delete an environment |
| GET | `/api/projects/:id/matrix` | JWT | Key matrix and missing-key count |
| GET | `/api/projects/:id/compare?a=&b=` | JWT | Compare two environments |
| GET | `/api/projects/:id/checks` | JWT | Latest 20 pipeline checks for the project, newest first |
| POST | `/api/check` | API key | Pipeline pass or fail (also saved to the check history) |
| GET | `/api/health` | none | Health check for uptime monitoring |

Example response of `GET /api/projects/:id/checks`:

```json
[
  { "environment": "production", "ok": false, "missing": ["API_KEY"], "extra": [], "createdAt": "2026-12-20T09:41:12.000Z" },
  { "environment": "production", "ok": true,  "missing": [],          "extra": [], "createdAt": "2026-12-20T09:30:03.000Z" }
]
```

### Design decisions

| Decision | Reason |
|---|---|
| `app.js` and `server.js` are separate | Tests import the app without opening a port or connecting to the real database. |
| `compare.js` is pure functions with no database | The core logic is simple to test and to explain. |
| One central error handler | Every failure becomes `{ "error": "message" }` with the right status code, so the frontend handles errors in one place. |
| Values stripped in the browser and rejected by the API | Secrets never reach the server, even by mistake. |
| One web service serves both API and React build | A single deployment, no CORS problems in production, simpler hosting. |
| 422 for a failed check | A pipeline can stop on the status code alone, and it is distinct from a real server error. |
| Same 404 for "missing" and "not yours" | Does not reveal whether another user's project exists. The check history route follows the same rule. |
| Check logging wrapped in `try/catch` | The history is a nice-to-have. If the database write fails, the pipeline still gets its pass or fail answer. |
| History reuses `getOwnedProject` | The same ownership check protects projects, the matrix, compare and the history, so there is one place to get it right. |

---

## 6. Setup and installation

Requirements: **Node.js 18 or newer** and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works).

```bash
git clone https://github.com/pujaa06/ENVGuard.git
cd ENVGuard
npm install --prefix server
npm install --prefix client
```

Create `server/.env` (a template is in `server/.env.example`):

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_text
PORT=5000
```

Generate a strong secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The server refuses to start, with a clear message, if `MONGO_URI` or `JWT_SECRET` is missing.

---

## 7. Run the application

**Development** (two terminals):

```bash
npm run dev:server     # API on http://localhost:5000
npm run dev:client     # React app on http://localhost:5173
```

Open http://localhost:5173, create an account, add a project and two environments.

**Production style** (one server, as deployed):

```bash
npm run build
npm start              # app and API on http://localhost:5000
```

**Use the pipeline check** (for example as a CI step):

```bash
ENVGUARD_URL=https://envguard.onrender.com \
ENVGUARD_API_KEY=eg_your_project_key \
node scripts/envguard-check.js production .env.production
```

| Exit code | Meaning |
|---|---|
| `0` | Every expected key is present, the deploy can continue |
| `1` | Keys are missing; the script lists them |
| `2` | The check could not run: bad usage, file not found, or an API error such as a wrong key |

**Read the check history** (needs your login token):

```bash
curl -H "Authorization: Bearer <token>" https://envguard.onrender.com/api/projects/<projectId>/checks
```

Only key names ever leave your machine. Deployment steps (Atlas, Render, uptime monitor) are in [DEPLOY.md](DEPLOY.md).

---

## 8. Testing and debugging

### Automated tests: 41 passing

```bash
# Linux or macOS
MONGO_URI_TEST=mongodb://127.0.0.1:27017/envguard_test npm test --prefix server

# Windows PowerShell
$env:MONGO_URI_TEST="mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/envguard_test"; npm test --prefix server
```

The tests use a **separate database** and refuse to run unless its name ends in `_test`, so real data can never be wiped by accident.

| Suite | Tests | What it covers |
|---|---|---|
| `compare.test.js` | 12 | Key comparison, matrix and drift count, pipeline check logic, key validation (rejects values, bad names, non-lists) |
| `api.test.js` | 22 | Register and login errors, duplicate email, token protection, project and environment CRUD, upsert without duplicates, malformed and unknown ids, user isolation, matrix, compare validation, pipeline check (pass, fail, wrong key, unknown environment, rotated key), health check, unknown routes, invalid JSON |
| `environment.test.js` | 4 | Environment names: rejects `Prod!`, `a` and a 31-character name, accepts `staging` |
| `checks.test.js` | 3 | A check creates a log (environment, ok, missing), the list is newest first, another user gets 404 |

GitHub Actions runs the suite against a MongoDB service and builds the client on every push.

I also tested by hand: the full flow in the browser on my laptop, and the pipeline script with passing, failing and missing-file cases.

### Bugs found and fixed

| Problem | How I found it | Fix |
|---|---|---|
| Pipeline script crashed with a raw `ENOENT` stack trace when the `.env` file did not exist | Ran the script before creating `.env.production` | Added an existence check with a clear message and exit code 2 (confirmed in a Code0 review, see [Entry 1](docs/CODE0_NOTES.md)) |
| New environment-name tests failed: `secretOrPrivateKey must have a value` | Ran the suite; 4 of 38 failed | The test file did not set `JWT_SECRET` like the other test file; added one line, 38 of 38 pass ([Entry 2](docs/CODE0_NOTES.md)) |
| The Code0-written history test file had the same missing `JWT_SECRET` line, used variables that did not exist (`project1`, `project2`), used a project key that had just been rotated (so the check would return 401), and its "newest first" test could not tell the order | Read the generated file line by line before running it | Rewrote the file: one project with a known environment, a passing check followed by a failing one, and assertions on `ok` and `missing` to prove the order ([Entry 4](docs/CODE0_NOTES.md)) |
| A missing `JWT_SECRET` would only show up later as a login failure | Ran the server before `server/.env` existed | Startup guard: the server exits at once with `JWT_SECRET is not set` (and a similar message for `MONGO_URI`) |
| First Render build failed: the client's dev tools (Vite) were not installed, because production installs skip dev dependencies | Read the Render build log during deployment | Build script now runs `npm install --prefix client --include=dev`, and Node is pinned to 22 in `render.yaml`. My first attempt had a typo in `package.json` (a duplicated key), fixed in the very next commit |
| Test helper could have wiped a real database if pointed at it | Design review while writing tests | Helper refuses any database whose name does not end in `_test` |

---

## 9. Validation and error handling

| Area | Rule | Response |
|---|---|---|
| Email | Must look like an email | 400 |
| Password | At least 8 characters | 400 |
| Duplicate email, project name or environment | Unique constraints | 409 |
| Project name | 2 to 60 characters | 400 |
| Environment name | 2 to 30 characters: lowercase letters, digits, dashes | 400 |
| Key names | Letters, digits and underscores, not starting with a digit; trimmed, de-duplicated, at most 500; anything like `KEY=value` is rejected | 400 |
| Request body | Valid JSON, at most 100 KB | 400 |
| Malformed database id | Caught and reported cleanly | 400 |
| No or invalid token | Login required | 401 |
| Someone else's project (including its check history) | Same response as "not found" | 404 |
| Unknown API route | JSON error instead of an HTML page | 404 |
| Wrong login | One message for "unknown email" and "wrong password" | 401 |
| Pipeline check | Missing key 401, wrong key 401, unknown environment 404, keys missing 422 | as listed |
| Check history write fails | Ignored on purpose; the pipeline response is not affected | unchanged |
| Unexpected failure | Logged on the server, generic message to the client | 500 |

On the frontend every API error is shown in a clear message, buttons are disabled while saving, and empty states explain what to do next.

---

## 10. AI development experience (Code0)

I used the **Code0 VS Code extension** with OpenRouter's free model. Code0 first writes a **plan** that I read and approve, then works on its **own Git branch**, and asks before running any command outside the plan. I treated every answer as a draft: I ran it, read it, and only kept what I could explain. The full log, with prompts, outputs and my checks, is in **[docs/CODE0_NOTES.md](docs/CODE0_NOTES.md)**.

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | Explain `scripts/envguard-check.js` and make it fail clearly when the file is missing | Read the script, explained the flow and exit codes, found that the missing-file check already existed and made no unnecessary edit | Ran the script with a missing file, a complete file and an incomplete file and checked the messages and exit codes. Noticed its summary missed that code 2 also covers API errors | Error handling confirmed, exit codes documented accurately |
| 2 | Add tests for environment name validation | Planned the work, then wrote a test file in the style of `api.test.js`. It reviewed its own first draft and fixed a broken helper and a fake project id | Ran the suite against my Atlas test database: 4 new tests failed. I traced the error to a missing `JWT_SECRET` line and fixed it | 38 of 38 tests pass and run in CI |
| 3 | Read-only reviews: security issues in `checkController.js`, `buildMatrix` in `compare.js`, and `parseEnv.js` | Answered three short questions without editing files or making a plan | Compared each answer with the code and the README. Kept the real security findings, and rejected the `parseEnv` "bug" because the hyphen rule is deliberate | Two findings added to Known limitations, one false alarm documented |
| 4 | Deploy check history feature across five files | Wrote a five-task plan, then the `CheckLog` model, the safe logging in `checkController.js`, the `checks` handler, the route and a test file | Read every change. The generated test file had four bugs and I rewrote it. The plan's verify command used a wrong folder path, so I ran the tests myself | New route documented, 3 new tests, total 41 |

---

## 11. Known limitations

- EnvGuard tracks key **names** only. It cannot tell whether a value is wrong, only whether a key is missing.
- One owner per project: no team sharing, password reset or email verification yet.
- No rate limiting on the API yet, including the pipeline check endpoint.
- The pipeline API key is the only credential on `/api/check`. Project API keys are stored as plain text so they can be shown again; hashing them (and showing a key only once) would be safer.
- The check history is available through the API only. There is no screen for it in the React app yet.
- Check logs are never deleted and the list is limited to the latest 20 with no paging. A retention rule (for example a TTL index) would stop the collection growing forever.
- Check logs store the key names a pipeline sent as `extra`. They are only strings and the request size is limited to 100 KB, but they are not checked as strictly as stored environment keys.
- CORS is open to all origins in the API; in production the React app is served from the same origin, so it could be restricted.
- The login token is kept in `localStorage`; httpOnly cookies would be safer in a larger app.
- Hosted on free tiers: after a long idle period the first request can take up to a minute while the service wakes up. An uptime monitor on `/api/health` reduces this.
- Environment names are limited to lowercase letters, digits and dashes. Key names with a hyphen are not accepted, because they are not valid in most shells.
- `npm audit` reports warnings in development tools (Jest and similar). They are not part of the deployed runtime.

---

## 12. How this project maps to the evaluation

| Criterion | Where to look |
|---|---|
| **Technical skills and implementation (25%)** | Full MERN stack with JWT auth, a pure-logic comparison core, a pipeline API and CLI, a check history, deployed live: [sections 2, 4, 5](#2-features-and-user-workflows) |
| **Code quality and maintainability (20%)** | Controller / route / model / middleware layers, separated `app.js` and `server.js`, a central error handler, pure functions in `utils/`, one shared ownership check: [section 5](#5-application-architecture) |
| **Problem-solving (15%)** | Values never stored (stripped in the browser and rejected by the API), 422 for pipeline failures, logging that cannot break a deploy, test-database guard: [design decisions](#design-decisions) and [bugs fixed](#bugs-found-and-fixed) |
| **AI tool usage (15%)** | Plans, branches, self-corrections, and the mistakes I caught in Code0's output: [section 10](#10-ai-development-experience-code0) and [docs/CODE0_NOTES.md](docs/CODE0_NOTES.md) |
| **Functionality and testing (10%)** | 41 automated tests, CI, manual checks, live app: [section 8](#8-testing-and-debugging) |
| **GitHub repository and documentation (10%)** | This README, [DEPLOY.md](DEPLOY.md), CI workflow, `.env.example`, no secrets committed |
| **Independent understanding (5%)** | Plain-language design decisions, a documented bug table, and the notes of what I verified and changed myself |

---

<p align="center"><b>Built by V Pujaa</b> · final-year B.Tech CSE (AI/ML), GITAM University, Bengaluru</p>