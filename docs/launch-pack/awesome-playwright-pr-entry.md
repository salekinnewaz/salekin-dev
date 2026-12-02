# awesome-playwright PR — Entry and Description

Target repository: https://github.com/mxschmitt/awesome-playwright
Section: **Reporters** (`README.md`)

The repository is a curated list of awesome tools, utils and projects using
Playwright. It has 1,628 stars and 392 forks, and is CC0-1.0 licensed.

---

## Status: the PR is already open

**A PR for this project already exists and is live:**

| | |
| --- | --- |
| PR | https://github.com/mxschmitt/awesome-playwright/pull/305 |
| Title | `Add playwright-summary-reporter` |
| Branch | `salekinnewaz:add-playwright-summary-reporter` |
| Opened | 2026-11-20 |
| Last activity | 2026-11-25 |
| State | **OPEN**, `MERGEABLE`, merge status `UNSTABLE` |
| Reviews | none yet |
| Review comments | none yet |
| CI | `action_required` — **never ran**, awaiting maintainer approval |

**Do not open a second PR.** A duplicate would be noise for the maintainer and
would likely get one of the two closed.

Everything below is therefore written for the *existing* PR — the entry it
already contains, the description it already has, and what to do if the
maintainer asks for changes.

---

## The entry the PR already contains

This is the line PR #305 adds to `README.md`, in the `## Reporters` section:

```markdown
- [playwright-summary-reporter](https://github.com/salekinnewaz/playwright-summary-reporter) - Zero-dependency custom reporter generating actionable GitHub Actions job summaries with local re-run commands, error classification, and AI debugging prompts.
```

### Position — verified correct

The `## Reporters` section is alphabetical, case-insensitive. The entry
sits between `playwright-smart-reporter` and `playwright-tesults-reporter`,
which is where `playwright-summary-reporter` belongs:

```diff
  - [playwright-smart-reporter](https://www.npmjs.com/package/playwright-smart-reporter) - A feature-rich HTML reporter with stability grades, trend analytics, retry analysis, performance tracking, and optional AI-powered failure analysis.
+ - [playwright-summary-reporter](https://github.com/salekinnewaz/playwright-summary-reporter) - Zero-dependency custom reporter generating actionable GitHub Actions job summaries with local re-run commands, error classification, and AI debugging prompts.
  - [playwright-tesults-reporter](https://github.com/tesults/playwright-tesults-reporter) - A library for uploading test results to Tesults from Playwright.
```

The upstream `README.md` has not changed since the branch was cut, so the
diff still applies cleanly.

---

## The PR description it already has

```markdown
Adds [`playwright-summary-reporter`](https://github.com/salekinnewaz/playwright-summary-reporter) ([npm](https://www.npmjs.com/package/playwright-summary-reporter)) to the Reporters list.

- Zero runtime dependencies (~27 KB packed, TypeScript)
- Writes structured Markdown summaries directly to `GITHUB_STEP_SUMMARY` with per-browser stats, flaky retries, and slowest tests
- Generates `npx playwright test <file:line>` local re-run commands, failure categorization (`Timeout`, `Locator`, `Assertion`, `Runtime`), and ANSI-stripped AI debugging prompts

Verified formatting and ordering against existing entries.
```

Every claim in that description was verified against the live package
(v2.1.1) on 2026-12-02:

| Claim | Verified |
| --- | --- |
| Zero runtime dependencies | ✅ `dependencies` absent; only `fs` and `path` are imported |
| ~27 KB packed | ✅ tarball is 27,786 bytes (100,361 unpacked, 20 files) |
| TypeScript | ✅ ships `dist/*.d.ts` declarations and source maps |
| Per-browser stats, flaky retries, slowest tests | ✅ all three options exist in the reporter |
| `npx playwright test <file:line>` re-run commands | ✅ documented in the README |
| Failure categorization: Timeout, Locator, Assertion, Runtime | ✅ `classifyFailure` in `src/utils.ts` |

Nothing in the description needs correcting.

---

## If the maintainer asks for changes

The repository's `CONTRIBUTING.md` asks contributors to **edit the existing
PR** rather than open a new one. Push to the same branch:

```bash
git push origin add-playwright-summary-reporter
```

That force-pushes nothing — amending is fine here because the PR is yours and
unmerged, and the contribution guide explicitly points contributors at the
amend workflow.

### The three changes most likely to be requested

**1. Drop the AI debugging prompt from the one-liner.** The rest of the
Reporters section is about conventional reporting, and "AI debugging prompts"
is the phrase most likely to read as a gimmick to a maintainer curating a
list. The fallback that keeps the substance:

```markdown
- [playwright-summary-reporter](https://github.com/salekinnewaz/playwright-summary-reporter) - Zero-dependency custom reporter generating actionable GitHub Actions job summaries with local re-run commands and error classification.
```

**2. Switch the link from the repo to npm.** The section is inconsistent —
`playwright-smart-reporter` links to npm, `playwright-ctrf-json-reporter` and
`playwright-opentelemetry` link to the repo. The current repo link is the
better one, because it carries the source, the changelog and the issues, but
if the maintainer prefers consistency with the neighbouring npm entry, this
works:

```markdown
- [playwright-summary-reporter](https://www.npmjs.com/package/playwright-summary-reporter) - Zero-dependency custom reporter generating actionable GitHub Actions job summaries with local re-run commands, error classification, and AI debugging prompts.
```

**3. Tighten the description to match the surrounding style.** The existing
entries are one sentence, third person, describing behaviour:

```markdown
- [playwright-summary-reporter](https://github.com/salekinnewaz/playwright-summary-reporter) - Playwright reporter that writes a Markdown dashboard with per-browser stats, classified failures, and copy-ready re-run commands to the GitHub Actions Job Summary.
```

Any of the three is a one-line edit plus a `git push` to the existing branch.

---

## Why the merge status says `UNSTABLE`

This is **not** a failing check, and it is not a stale branch. Both were
ruled out:

| Check | Result |
| --- | --- |
| Is the branch behind `main`? | **No** — `ahead_by: 2, behind_by: 0` |
| Does the upstream CI pass on this README? | **Yes** — `awesome-lint` reports `✔ Linting` |
| What does the CI run say? | `conclusion: action_required` |

The upstream `.github/workflows/ci.yml` runs `npx -y awesome-lint 'README.md'`
on every PR. The workflow run exists but **never executed**:

```
https://github.com/mxschmitt/awesome-playwright/actions/runs/45631434584
  name:      CI
  event:     pull_request
  actor:     salekinnewaz
  conclusion: action_required
```

`action_required` is GitHub's "Approve and run workflows" gate. It applies to
workflows triggered by a first-time contributor, and it can only be cleared by
someone with write access to the upstream repository. Until a maintainer
clicks the button, the check stays pending and the PR reports `UNSTABLE`.

**So the PR is blocked on one human action, and it is not yours to click.**

### What you can do about it

The PR body already says what the project is, so a maintainer has everything
they need to approve. The only lever available from this side is to make the
request visible — a single comment on the PR. See below.

### Verifying the lint yourself

The upstream CI runs `awesome-lint`, which is available on npm. To check the
README locally:

```bash
git clone https://github.com/salekinnewaz/awesome-playwright.git
cd awesome-playwright
git checkout add-playwright-summary-reporter
npx -y awesome-lint 'README.md'
```

One gotcha: the rule resolves the repository from
`git config --get branch.<name>.remote`, so the checkout needs its upstream
tracking configured or the rule reports "Awesome list must reside in a valid
git repository" regardless of the content. Setting it explicitly:

```bash
git config branch.add-playwright-summary-reporter.remote origin
```

The fork itself has no `awesome` or `awesome-list` GitHub topics, which the
rule also checks — so a local lint run pointed at the *fork* reports two
topic errors that CI will not see, because CI checks out the upstream
repository. Set the remote to the upstream URL to reproduce CI's result
exactly:

```bash
git config branch.add-playwright-summary-reporter.remote upstream
npx -y awesome-lint 'README.md'   # → ✔ Linting
```

---

## Optional: a comment asking for a review

The PR has been open since 2026-11-20 with no activity on it, and its CI run
is stuck at `action_required` because a maintainer has to approve it. A short,
polite comment is normal practice and often gets a stalled PR picked up. It
is low-risk and does not open anything new:

```markdown
Hi — this is still relevant, and the package has since gone to v2.1.1 (the
entry's description still matches the current behaviour). Happy to reword
the entry or switch it to the npm link if that's more consistent with the
rest of the section. Would welcome a review.
```

**This has not been posted.** Posting a comment on someone else's repository
is an external action — say the word and it goes out.
