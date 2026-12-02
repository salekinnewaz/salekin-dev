# awesome-playwright PR — Entry and Description

Target repository: https://github.com/mxschmitt/awesome-playwright
Section: **Reporters** (`README.md`)

The repository is a curated list of awesome tools, utils and projects using
Playwright. It has 1,628 stars and 392 forks, and is CC0-1.0 licensed. It is
actively maintained — the last upstream commit was 2026-11-17, and 31 pull
requests are currently open.

The upstream repository also ships a `review-prs` skill that encodes the
maintainer's own decision criteria. This document audits PR #305 against it —
see [Audit against the maintainers' own review criteria](#audit-against-the-maintainers-own-review-criteria).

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

**4. Cite the download count in the PR body.** The body's strongest asset is
unused. Criterion 3 asks the reviewer for "some adoption (stars/downloads/users)
or clear credibility", and the repo has **0 GitHub stars** but **707 npm
downloads in November 2026**. One added line answers the criterion directly:

```markdown
707 npm downloads in November 2026 (98 in the last week), MIT, zero runtime
dependencies.
```

This is an edit to the PR description, not to the README, so it does not touch
the diff a maintainer has to review.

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

`action_required` is GitHub's approval gate for workflows run from a public
fork. Per GitHub's documentation, a maintainer with write access must open
the pull request, review the changes (especially anything under
`.github/workflows/`), and click **Approve workflows to run**. The gate is
commonly hit by first-time contributors.

Every run on this branch shows the same thing — `action_required`, never a
failure:

```
https://github.com/mxschmitt/awesome-playwright/actions/runs/45631434584
  name:       CI
  event:      pull_request
  actor:      salekinnewaz
  conclusion: action_required
```

**So the PR is blocked on one human action, and it is not yours to click.**

Note also that the run expires. GitHub's documentation notes that runs left
awaiting approval for more than 30 days are marked failed — which does not
change the outcome here, because the approval has to happen either way, but
it means a stalled PR needs a nudge rather than patience.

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

## Audit against the maintainers' own review criteria

The upstream repository now carries a `review-prs` skill at
`.claude/skills/review-prs/`, added in commit `1307ee9` ("review-prs skill:
add author reputation check and double-check step", #298). It encodes the
maintainer's actual decision process in
`references/review-criteria.md` — eleven numbered criteria the maintainer
applies to every open PR.

This is the most useful document on the repository for a contributor, because
it is the standard the PR will actually be judged against. Here is where PR
#305 stands against it, checked on 2026-12-02.

| # | Criterion | Verdict | Evidence |
| --- | --- | --- | --- |
| 1 | In scope — Playwright-first | ✅ Pass | A Playwright `Reporter` implementation; imports only `@playwright/test` types |
| 2 | Category fit — Reporters | ✅ Pass | Lands in `## Reporters`, the correct section |
| 3 | Quality & maturity | ⚠️ Weak | 0 GitHub stars, 707 npm downloads in November, repo created 2026-11-19 |
| 4 | Neutrality — no marketing | ✅ Pass | Description is factual and matches sibling tone (see below) |
| 5 | Ethics / ToS | ✅ Pass | No scraping, CAPTCHA-bypass or stealth tooling |
| 6 | Licensing | ✅ Pass | MIT, publicly accessible, npm package public |
| 7 | Duplication | ✅ Pass | No equivalent zero-dependency GitHub-summary reporter is listed |
| 8 | Clean formatting | ✅ Pass | Alphabetical position correct; `awesome-lint` reports `✔ Linting` |
| 9 | Evidence check | ✅ Pass | Repo README confirms every claim; both links return 200 |
| 10 | Author reputation | ⚠️ Weak | 1 follower, 0 stars, 0 merged PRs elsewhere; account 2025-03-04 |
| 11 | Outcome | — | Rules out of scope, closed-SaaS and ethics are all clear |

### Criterion 4 — neutrality, checked against the siblings

The upstream entries in `## Reporters` describe behaviour in one factual
sentence. The submitted description does the same, and its length sits in the
middle of the range:

| Entry | Description length |
| --- | --- |
| `playwright-smart-reporter` | 237 chars |
| `kinora` | 230 chars |
| `playwright-opentelemetry` | 214 chars |
| **`playwright-summary-reporter`** | **203 chars** |
| `playwright-ctrf-json-reporter` | 163 chars |
| `allure-playwright` | 160 chars |

The submitted text is shorter than most of its neighbours and reads like them.
It avoids every phrase the criteria call out — no "AI-powered", no
"revolutionary", no "best", no "enterprise-grade", no pricing.

### The two weak criteria

Criteria 3 and 10 are the honest weak points, and they are the same weakness:
the project and the account are both young and both small.

- The `playwright-summary-reporter` repo was created **2026-11-19** and has
  **0 GitHub stars**.
- npm shows **707 downloads in November 2026** (98 in the week of 2026-11-24) —
  a real signal for a package two weeks old, but small.
- The GitHub account was created **2025-03-04**, has **1 follower**, **0 stars**
  across 9 owned repos, and **0 merged PRs** to other people's repositories.
- Against the criteria's own tiers, the account is **Established** (older than
  a year, with genuine OSS history) but not *Well-known*.

The criteria say reputation "informs borderline calls; it never overrides
scope, closed-SaaS, or ethics rules" — and none of those three rules are
in question here. The scope, licensing and formatting are all clean. The
description above is deliberately short and factual, which is the criterion
that a maintainer can actually act on.

One lever does exist and it is the strongest evidence available: **707 monthly
downloads is real adoption.** The PR body leads with "zero runtime
dependencies" but does not cite the download count. Adding it gives the
maintainer the one number that answers criterion 3 directly.

### One thing the fork should fix, and it is not the PR

The `salekinnewaz/awesome-playwright` fork has **no GitHub topics**, while
upstream carries `awesome`, `awesome-list`, `browser-automation`,
`playwright`, `puppeteer`, `testing` and `tests`. The `awesome-github` rule
in `awesome-lint` checks for those topics, so a local lint run pointed at the
fork reports topic errors that CI never sees — CI checks out the upstream
repository, where the topics are present.

This is worth fixing regardless of the PR, because the fork is the public
face of the contribution. The fix is one command:

```bash
gh repo edit salekinnewaz/awesome-playwright --add-topic awesome --add-topic awesome-list --add-topic playwright --add-topic testing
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
