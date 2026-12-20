# Code0 (CodeZero) development notes

This is the working log of how I used the Code0 VS Code extension while building EnvGuard.
Every entry follows the same five points the assessment asks for: what I asked, what Code0
did, what I verified myself, what I changed or rejected, and the final outcome.

## How Code0 worked in my setup

| Topic | What happened |
|---|---|
| Provider | Code0 defaulted to GitHub Copilot, which needs the Copilot CLI. It was not installed, so every request failed. I switched the AI provider to **OpenRouter (free, auto model)** inside Code0 and it worked straight away. |
| Workflow | Code0 does not edit files immediately. It first **writes a plan**, which I read and approve in the Code0 panel. Only then does it create tasks and write code. |
| Branches | Code0 works on its own Git branch (for example `code0/envguard-env-name-tests`), so `main` stays untouched until I review and merge. |
| Command safety | When Code0 wanted to run a command that was not in the approved plan, it asked me first. I cancelled commands that pointed at a local MongoDB I do not have, and never used "Allow always". |
| Limits | The free OpenRouter tier allows 50 requests a day. A task that writes code uses many requests (planning, reading files, writing, retrying), so I kept prompts short and exact. |

**My rule for every task:** Code0 produces a draft, and I only keep what I have run and can explain.

---

## Entry 1: Explain the pipeline script and check its error handling

**Area:** application understanding, debugging
**Files:** `scripts/envguard-check.js`

**What I asked**
> Explain how scripts/envguard-check.js works, then make it show a clear error if the file doesn't exist.

**What Code0 did**
- Read the script, the Git state and recent commits.
- Explained the flow: read key names from a `.env` file, send them to `POST /api/check`, and exit with a code the pipeline can act on (`0` pass, `1` keys missing, `2` usage or other error).
- Found that a missing-file check **already existed** (`fs.existsSync`, message `EnvGuard: file not found`, exit code 2), so it made **no edit** and said so. It also noticed that `render.yaml` had an unrelated uncommitted change and left it alone.

**Why this was useful**
Earlier, running the script with a missing `.env.production` crashed with a raw Node `ENOENT` stack trace. I had added the existence check after that, and Code0 confirmed it was in place rather than inventing a second change. It also gave me a clear explanation of the exit codes, which I use in the README.

**What I verified myself**
- Ran the script with a file that does not exist and confirmed the clear message and exit code `2` (`echo $LASTEXITCODE` in PowerShell).
- Ran it with a valid file against my local server: it passed (`exit 0`) when the keys were complete and failed (`exit 1`, "missing 1 key(s): API_KEY") when one was removed.

**What I noticed that Code0 did not**
Code0 summarised exit code `2` as "usage error or file not found". In the script, `2` is also returned for API errors such as a wrong API key. The summary was incomplete, so the README documents all three meanings.

**Outcome**
Confirmed the error handling works, understood the exit codes, and avoided an unnecessary code change.

---

## Entry 2: Tests for environment name validation

**Area:** testing, debugging
**Files:** `server/tests/environment.test.js`

**What I asked**
> Add Jest tests in server/tests for environment name validation in environmentController.js. Cover invalid names like "Prod!", "a", and a name over 30 characters, plus one valid name. Follow the style in api.test.js.

**What Code0 did**
1. Read `environmentController.js`, `api.test.js`, `projectRoutes.js` and `helpers.js`.
2. Tried to write the file directly and was **blocked**, because no plan was approved. It then wrote a plan (goal, files, steps, risks, undo) and waited for me.
3. After I approved the plan and pressed **Run all**, it wrote a first draft, then **reviewed its own draft** and found two mistakes: a helper using `this.token()` inside an arrow function, and a fake project id (`123`) that would be rejected before the name was ever validated. It rewrote the file with a real project created through the API.
4. It tried to run the tests, but there was no local MongoDB on my machine. It reported honestly that verification was blocked instead of claiming success.

**Why this was useful**
Code0 found the area that had no tests (environment name rules: 2 to 30 characters, lowercase letters, digits and dashes), matched the style of the existing tests, and caught two of its own mistakes before I did.

**What I verified myself**
- Ran the full suite against my own MongoDB Atlas database named `envguard_test` (the test helper refuses to run on any database whose name does not end in `_test`).
- Result: **34 passed, 4 failed**. All four failures were the new tests, with the error `secretOrPrivateKey must have a value`.

**What I changed**
Reading the error, I found the cause: the new file did not set `process.env.JWT_SECRET = 'test_secret'` at the top, as `api.test.js` does. Without it, registering a user could not create a login token, so no project was created and `res.body.project` was `undefined`. I added that one line myself.

**Outcome**
`Tests: 38 passed, 38 total` (12 unit, 22 API, 4 environment-name). The tests are merged into `main` and run in CI on every push.

---

## Summary

| # | Task | Type | Result |
|---|---|---|---|
| 1 | Explain the pipeline script and its error handling | Understanding, debugging | Confirmed existing handling, documented exit codes, spotted an incomplete summary |
| 2 | Tests for environment name validation | Testing | 4 new tests, 2 AI mistakes self-corrected, 1 missing line fixed by me, 38 of 38 passing |