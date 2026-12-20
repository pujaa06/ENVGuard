# Code0 (CodeZero) development notes

This is the working log of how I used the Code0 VS Code extension while building EnvGuard.
Every entry follows the same five points the assessment asks for: what I asked, what Code0
did, what I verified myself, what I changed or rejected, and the final outcome.

## How Code0 worked in my setup

| Topic | What happened |
|---|---|
| Provider | Code0 defaulted to GitHub Copilot, which needs the Copilot CLI. It was not installed, so every request failed. I switched the AI provider to **OpenRouter (free, auto model)** inside Code0 and it worked straight away. When the free quota ran out I tried Copilot again, got the same error, and went back to OpenRouter the next time. |
| Workflow | Code0 does not edit files immediately. It first **writes a plan**, which I read and approve in the Code0 panel. Only then does it create tasks and write code. |
| Branches | Code0 works on its own Git branch (`code0/envguard-env-name-tests`, `code0/envguard-deploy-check-history`), so `main` stays untouched until I review and merge. |
| Command safety | When Code0 wanted to run a command that was not in the approved plan, it asked me first. I declined commands that pointed at a local MongoDB I do not have, and never used "Allow always". |
| Verification gate | After each task Code0 runs the plan's verify command. If it fails, it warns that the work is **not covered by the plan's definition of finished**. I only committed after reading the diff myself, and I ran the real test command on my own machine. |
| Read-only questions | For "explain this file" or "review this file" prompts I added "do not edit files and do not make a plan". Code0 respected that every time. |
| Limits | The free OpenRouter tier allows 50 requests a day. A task that writes code uses many requests (planning, reading files, writing, retrying), and I hit the limit once. I kept prompts short and exact. Once the provider also returned a "DEGRADED function" error and I had to run the last task again. |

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

## Entry 3: Three read-only code reviews

**Area:** security review, application understanding
**Files:** `server/src/controllers/checkController.js`, `server/src/utils/compare.js`, `client/src/utils/parseEnv.js`

For these I added "Do not edit files and do not make a plan" to each prompt. Code0 read the file and answered in the chat, nothing else changed.

### 3a. Security review of the check endpoint

**What I asked**
> Read server/src/controllers/checkController.js. List any security problems in at most 5 short bullets.

**What Code0 did**
Gave five bullets: no rate limiting, the `x-api-key` header as the only credential, a 404 that reveals whether an environment exists, no validation of the environment name format, and request keys passed to `checkAgainst` unchecked.

**What I decided**
| Code0 finding | My decision |
|---|---|
| No rate limiting on `/api/check` | **Kept.** Real. Added to Known limitations. |
| API key is the only credential | **Kept.** Real, and the keys are stored as plain text so they can be shown again. Added to Known limitations. |
| 404 reveals an environment exists | **Low risk.** The caller already holds that project's API key, so it can only learn about its own project. |
| No environment name format check | **Low risk.** The name is only used to look up a stored environment, and names are validated when they are created. |
| Keys passed unchecked, "injection" risk | **Hardening note, not a bug.** Keys are only compared as strings and never executed. The same thought led me to note that check logs store the names a pipeline sends, so the README now says this. |

**Outcome**
Two findings went into the README's Known limitations, and I kept the other three as short notes rather than fixing things that are not broken.

### 3b. `buildMatrix` in `compare.js`

**What I asked**
> Explain the buildMatrix function in server/src/utils/compare.js in simple words, under 120 words.

**What Code0 did**
Explained that it collects every unique key from all environments, sorts them, builds one row per key showing which environments have it, and counts "drifting" keys (present in some environments but not all).

**What I verified myself**
Compared the explanation with `compare.test.js` (matrix and drift count tests) and with what the matrix on the project page shows. It matched, so I reused the wording in my own explanation of the project.

### 3c. `parseEnv.js`

**What I asked**
> Explain client/src/utils/parseEnv.js in simple words, under 120 words. Then list 3 tricky lines it handles correctly and 1 line it might get wrong.

**What Code0 did**
Explained that it runs in the browser, drops blank and comment lines, strips a leading `export`, keeps only the text before the first `=`, validates the name against a pattern and returns the sorted unique keys plus a count of skipped lines. Its three "tricky lines" were the `export` strip, the split at the first `=`, and the name pattern check.

**What I rejected**
Code0 said a hyphenated key such as `MY-KEY` "might be wrong" to skip. I rejected this: the rule is deliberate and matches the server's validation (letters, digits and underscores, not starting with a digit), because hyphenated names are not valid variable names in most shells. I added a sentence about it to the README limitations so the choice is visible.

**Outcome**
Three correct explanations I can repeat in my own words, one security list I triaged, and one false alarm I documented.

---

## Entry 4: Deploy check history feature

**Area:** feature development, testing
**Files:** `server/src/models/CheckLog.js`, `server/src/controllers/checkController.js`, `server/src/controllers/analysisController.js`, `server/src/routes/projectRoutes.js`, `server/tests/checks.test.js`

**What I asked**
> In server/, add a deploy check history feature. Create a `CheckLog` mongoose model (project ref, environment string, ok boolean, missing [String], extra [String], with timestamps). In `checkController.js`, after computing the result, save a `CheckLog`. A logging failure must not break the response. Add `GET /api/projects/:id/checks` that returns the latest 20 logs for a project the logged-in user owns, newest first. Put the handler in `analysisController.js` and wire it in `projectRoutes.js`. Add `server/tests/checks.test.js` in the style of `api.test.js` (start with `process.env.JWT_SECRET = 'test_secret'`). Test: a check creates a log, the list is newest first, and another user gets 404. Only touch those files. Keep the plan under 15 lines.

I wrote the prompt this long on purpose: the free tier has a daily request limit, so one exact prompt is cheaper than several corrections.

**What Code0 did**
1. Read six files and the auth middleware, then wrote a plan. Its first two attempts to submit the plan were rejected by Code0's own schema check (missing task titles). The third attempt worked. It also opened one duplicate work item by accident and told me to ignore it.
2. I approved the plan and pressed **Run all**. It created five tasks and did them in order:
   - `CheckLog` model with `{ timestamps: true }`.
   - In `checkController.js`: `CheckLog.create(...)` inside a `try/catch` that ignores errors, so the pipeline always gets its 200 or 422.
   - In `analysisController.js`: a `checks` handler that uses the existing `getOwnedProject`, sorts by `createdAt` descending and limits to 20.
   - In `projectRoutes.js`: `router.get('/:id/checks', analysis.checks)` behind the auth middleware.
   - `checks.test.js` with three tests.
3. One edit failed with "no match to replace". Code0 re-read the file and applied a smaller edit instead of guessing.

**Why this was useful**
The feature touches a model, two controllers, a route and a test file, and Code0 kept to the five files I named. It reused `getOwnedProject`, so the history has the same "not yours is a 404" behaviour as the rest of the API.

**What went wrong with verification**
Code0 marked each task as "verification did not pass". There were two causes, and neither was a bug in the feature:
- The plan's command started with `cd pujaa06/envguard`, which is not a folder on my machine (my project is in `D:\envguard`), so Windows answered "The system cannot find the path specified".
- When Code0 tried the tests another way, there was no local MongoDB, so the database connection timed out. The older suites failed the same way for the same reason.

So Code0's own run proved nothing about the new code. I read the diff of every task, committed them to the feature branch, and then ran the real tests myself against my Atlas `envguard_test` database.

**What I found and changed**
Reading the generated `checks.test.js`, I found four problems and rewrote the file:
1. It did **not** start with `process.env.JWT_SECRET = 'test_secret'`, even though my prompt asked for it. This is the same mistake as in Entry 2.
2. The "newest first" test used variables called `project1` and `project2`, but the file declared `proj1` and `proj2`, so it would crash with a `ReferenceError`.
3. The first test called `rotate-key` and then used the key from before the rotation. A rotated key stops working, so the check would return 401 and no log would be created.
4. The "newest first" test created two checks with the same environment name and only compared that name, so it could never tell whether the order was right.

The new version creates one project with a `production` environment (`DB_URL`, `API_KEY`), runs a **passing** check, waits a few milliseconds, then runs a **failing** check with `API_KEY` missing. It asserts that the first item in the list has `ok: false` and `missing: ['API_KEY']`, and the second has `ok: true`. The 404 test creates two users and calls the route as the second one. I also checked that the file starts with the `JWT_SECRET` line.

**Outcome**
- Feature complete: every check that reaches a result is saved, a logging error is swallowed, and `GET /api/projects/:id/checks` returns the latest 20 for the owner only.
- Tests: `Tests: 41 passed, 41 total` (12 unit, 22 API, 4 environment-name, 3 check history).
- README updated: API table, data model, sequence diagram, folder structure, test table, limitations.
- Known gaps, listed in the README: no screen for the history in the React app yet, and no retention rule for old logs.

---

## Summary

| # | Task | Type | Result |
|---|---|---|---|
| 1 | Explain the pipeline script and its error handling | Understanding, debugging | Confirmed existing handling, documented exit codes, spotted an incomplete summary |
| 2 | Tests for environment name validation | Testing | 4 new tests, 2 AI mistakes self-corrected, 1 missing line fixed by me, 38 of 38 passing |
| 3 | Three read-only reviews (security, `buildMatrix`, `parseEnv`) | Security review, understanding | Triaged 5 security findings (2 kept, 3 noted as low risk), 1 false alarm rejected |
| 4 | Deploy check history feature (5 files) | Feature, testing | Feature built by Code0, 4 bugs in its test file fixed by me, 41 of 41 passing |

### What I learned about working with Code0
- It is good at reading a codebase, matching an existing style and following "only touch these files".
- It repeats the same mistake across tasks (the missing `JWT_SECRET` line appeared in Entry 2 and again in Entry 4), so I now check for it first.
- Its verify step is only as good as the command in the plan. A wrong folder path made every task look failed, so I check the command before approving a plan.
- Its security and code reviews are a useful first list, not a verdict. Some points were real and some were not, and deciding which was my job.