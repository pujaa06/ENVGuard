# EnvGuard

**Catch missing environment variables before they break a deploy.**

A lot of failed deployments come from one boring cause: a variable that exists in `dev` but was
never added to `production`. EnvGuard lets a team record the **names** of the variables in each
environment, shows what is missing where, and gives deploy pipelines a one-line check that fails
the build when keys are missing.

> Live app: **ADD YOUR LIVE URL HERE**
> Demo video / screenshots: see [Screenshots](#screenshots)

## Why it is safe
EnvGuard never stores values. When you paste a `.env` file, the values are stripped **in your
browser** and only key names are sent. The API also rejects anything that looks like `KEY=value`.

## Features
- Sign up and log in (JWT, passwords hashed with bcrypt)
- Projects with any number of environments (dev, staging, production, or your own)
- Paste a `.env` file or a list of names; comments and `export` lines are handled
- **Key matrix**: every key against every environment, with missing keys highlighted
- Compare any two environments (only in A, only in B, in both)
- **Pipeline check**: `POST /api/check` with a project API key returns pass (200) or fail (422) with the list of missing keys
- Ready-made script for CI: `scripts/envguard-check.js` (exit code 0 or 1)
- API key rotation, input validation, consistent JSON errors, per-user data isolation

## Technologies
MongoDB + Mongoose, Express.js, React 18 (Vite, React Router), Node.js, JWT, bcryptjs, Jest + Supertest, GitHub Actions (CI), Render + MongoDB Atlas (hosting).

## Architecture
```
Browser (React)  --/api-->  Express  -->  MongoDB
                              |
 Deploy pipeline --/api/check-+   (authenticated by project API key)
```
```
envguard/
  client/                 React app (Vite)
    src/pages            Auth, Projects, Project detail
    src/components       Matrix, EnvEditor, ComparePanel, PipelinePanel
    src/utils/parseEnv.js  strips values in the browser
    src/api.js           every backend call lives here
  server/
    src/models           User, Project, Environment
    src/controllers      the logic for each route
    src/routes           URL -> controller wiring
    src/middleware       auth, error handler, 404
    src/utils            compare.js (pure logic), keys.js (validation)
    tests                unit tests + API tests
  scripts/envguard-check.js   pipeline helper
```
Design choices worth knowing:
- `app.js` and `server.js` are separate so tests can use the app without starting a server.
- The comparison logic (`utils/compare.js`) is pure functions with no database, so it is easy to test.
- One central error handler turns every error into `{ "error": "message" }` with the right status code.
- In production Express also serves the built React app, so the whole thing deploys as one service.

### Data model
| Collection | Fields |
|---|---|
| User | email (unique), passwordHash |
| Project | owner, name (unique per owner), apiKey |
| Environment | project, name (unique per project), keys[] (names only) |

### API
| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Create account / log in |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/projects` | List / create projects |
| GET, DELETE | `/api/projects/:id` | Project with environments / delete |
| POST | `/api/projects/:id/rotate-key` | New pipeline API key |
| PUT, DELETE | `/api/projects/:id/environments/:name` | Create or replace / delete an environment |
| GET | `/api/projects/:id/matrix` | Key matrix and missing-key count |
| GET | `/api/projects/:id/compare?a=&b=` | Compare two environments |
| POST | `/api/check` | Pipeline check (header `x-api-key`) |
| GET | `/api/health` | Health check |

## Setup
You need Node.js 18+ and a MongoDB database (local or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/YOUR_USERNAME/envguard.git
cd envguard
npm install --prefix server
npm install --prefix client
```
Create `server/.env` (see `server/.env.example`):
```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_text
PORT=5000
```

## Run it
Two terminals:
```bash
npm run dev:server     # API on http://localhost:5000
npm run dev:client     # React app on http://localhost:5173
```
Open http://localhost:5173.

Production-style (one server):
```bash
npm run build
npm start              # app and API on http://localhost:5000
```

## Use it in a pipeline
```bash
ENVGUARD_URL=https://your-app.onrender.com \
ENVGUARD_API_KEY=eg_your_project_key \
node scripts/envguard-check.js production .env.production
```
Exit code `0` = go ahead. Exit code `1` = keys are missing, the script lists them. Only key names leave your machine.

## Tests
Tests use a **separate** database, and refuse to run unless its name ends in `_test`.
```bash
# Linux / macOS
MONGO_URI_TEST=mongodb://127.0.0.1:27017/envguard_test npm test
# Windows PowerShell
$env:MONGO_URI_TEST="mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/envguard_test"; npm test
```
34 tests cover: comparison logic, key validation, registration and login errors, project and
environment CRUD, access isolation between users, malformed ids, the matrix, compare, and the pipeline check (pass, fail, wrong key, rotated key). CI runs them on every push.

## Deploying
See [DEPLOY.md](DEPLOY.md) (MongoDB Atlas + Render, with an uptime monitor to keep it awake).

## Screenshots
![Project page](docs/screenshot-project.png)

ADD MORE: login page, a failing pipeline run in the terminal, mobile view.

## Known limitations
- Only key names are tracked. EnvGuard cannot tell if a value is wrong, only if a key is missing.
- No password reset, email verification or team sharing yet (one owner per project).
- No rate limiting on the API yet.
- The login token is kept in `localStorage`; httpOnly cookies would be safer for a larger app.
- On a free host the first request after idle time can be slow.
- Environment names are lowercase letters, numbers and dashes only.

## AI development experience (Code0)

> WRITE THIS SECTION YOURSELF from `docs/CODE0_NOTES.md`. Only describe what you really did.

How I used Code0 overall: _(2 to 3 sentences in your own words)_

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|------|------------------|------------------------|---------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
