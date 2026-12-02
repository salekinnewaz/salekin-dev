# Reddit Posts — r/Playwright and r/QualityAssurance

Two separate posts, because the subreddits want different things and a
cross-posted post reads as a cross-post.

| Subreddit | Angle | Link |
| --- | --- | --- |
| r/Playwright | The tool: a Playwright reporter | npm package + GitHub repo |
| r/QualityAssurance | The engineering problem: CI failure triage | the blog post |

**Both are Show & Tell posts.** The title says what the thing is and what it
does; the body leads with the problem, not with the author.

---

## ⚠️ Check the rules before posting

Reddit blocks anonymous requests from this environment, so the live rule
pages could not be read while writing this. **Open both rule pages in a
browser and read them before posting:**

- https://www.reddit.com/r/Playwright/ — sidebar, "Rules" section
- https://www.reddit.com/r/QualityAssurance/ — sidebar, "Rules" section

Two things to confirm specifically:

1. **Is there a self-promotion rule?** r/Playwright has historically been
   strict about it — anything that reads as "here is my product" gets removed.
   The posts below are written to lead with the *engineering problem* rather
   than the product, which is the shape that survives. Confirm before posting.
2. **Is there a designated self-promo thread?** Some subreddits run a
   monthly or weekly megathread where self-promotion belongs. If one exists,
   post there instead of to the subreddit feed, and use the thread's rules
   (often "no more than one link per post", "title format", etc.).

Do not skip this. A removed post costs the account a submission and the
post never appears in a search result.

---

## Post 1 — r/Playwright

**Title:**

```
[Show & Tell] I built a zero-dependency Playwright reporter that writes a Markdown dashboard into the GitHub Actions Job Summary
```

**Body:**

```
The default Playwright reporters print to the terminal. In CI, the terminal is
a wall of text you have to scroll, and the useful bit — which test failed, on
which browser, with what error — is buried in it.

I built a custom reporter that writes a Markdown dashboard to
GITHUB_STEP_SUMMARY instead. Per-browser pass counts, a proportional health
bar, a Mermaid pie chart, failures classified as Assertion / Timeout /
Locator / Runtime, the slowest N tests, a copy-ready re-run command for just
the failed specs, and a collapsible AI debugging prompt.

Two design decisions worth mentioning:

1. Zero runtime dependencies. Only Node built-ins (fs, path). A reporter
   every consumer installs shouldn't drag a tree into their dependency graph
   that they then have to audit and upgrade.

2. Retries are counted once, using the test's final outcome. This took me two
   rewrites to get right, because the naive implementation double-counts a
   test that failed then passed on retry, and the totals stop reconciling —
   Total !== Passed + Failed + Flaky + Skipped. That invariant is the thing
   the whole report is trusted on, so it's now enforced.

Not affiliated with Playwright/Microsoft — just a user of it.

Source: https://github.com/salekinnewaz/playwright-summary-reporter
npm: https://www.npmjs.com/package/playwright-summary-reporter

There's also an interactive playground that renders the report without
installing anything: https://salekin-dev.vercel.app

Feedback welcome, especially on the output format — if your CI renders
GITHUB_STEP_SUMMARY in a way I'm not handling, tell me.
```

---

## Post 2 — r/QualityAssurance

This subreddit is about the QA process rather than the tooling, so the post
leads with the problem and the reporter is the answer to it, not the subject.

**Title:**

```
[Show & Tell] How do you triage a failed Playwright run in CI? We built a reporter that writes the triage into the job summary
```

**Body:**

```
I've been trying to work out what "failure triage" should actually mean for
our pipeline, and I keep landing on the same thing: the first thing a person
needs when a pipeline goes red is a short list of *what broke*, with enough
detail to act on and none of the noise.

For us that meant changing where the report lands. The terminal output is
where Playwright puts it by default, and a CI log is the worst possible
reading experience — you're scrolling, you're colour-blind to the ANSI codes,
and the summary is 400 lines above the actual error.

So we wrote a custom reporter that writes Markdown to GITHUB_STEP_SUMMARY.
The job page opens on a table: status, pass rate, per-browser breakdown.
Failures are classified (Assertion / Timeout / Locator / Runtime) so you can
tell a broken selector from a genuinely slow page. There's a copy-ready
re-run command scoped to just the failed specs, so triage is one paste rather
than a search through the log.

The part I'd especially like feedback on: the AI debugging prompt. It bundles
the failures, the browser, the durations and the error messages into one
collapsible block you can paste into Copilot or Claude. I've found it useful
for the "why is this failing on Safari but not Chromium" class of question,
where the context you need is spread across several log lines. But I can see
the argument that it's a step too far.

How is everyone else handling this? Do you parse the CI log, keep a separate
dashboard, or is there a tool that already does this well?

Details and source: https://salekin-dev.vercel.app/blog/zero-dependency-playwright-summary-reporter
```

---

## Posting checklist

- [ ] Read both subreddits' rules in a browser
- [ ] Check for a self-promotion megathread in each
- [ ] Post to r/Playwright and r/QualityAssurance on **different days** — same
      week looks like a campaign
- [ ] Do not cross-post the same body to both. They are deliberately
      different angles on the same work.
- [ ] After posting, check the post is live and not removed
- [ ] Reply to every comment within a few hours — a dead post in the
      subreddit archive is worth more to the account than the original post
- [ ] Watch for moderation. If it gets removed, read the removal reason and
      do not resubmit the same text; it will be removed again

---

## Timing

Post when the target subreddit is active. r/Playwright is most active on
weekday mornings in European and US working hours; r/QualityAssurance skews
to the US afternoon. Dhaka is UTC+6, so:

| Subreddit | Post from Dhaka | Reasoning |
| --- | --- | --- |
| r/Playwright | 16:00–18:00 | Overlaps European afternoon and US morning |
| r/QualityAssurance | 21:00–23:00 | Overlaps US morning and afternoon |

---

## If the post gets removed

Do not resubmit verbatim. Reddit's moderation is generally consistent, so a
second attempt with the same content gets removed too and can look like rule
circumvention.

Instead: check whether the removal reason was about self-promotion. If so,
repost with the link in a comment rather than the post body, and add a line
explaining what the project is — many subreddits treat "no link in the body"
as the actual rule and are relaxed about a link that is clearly relevant.

If it was removed for a reason you disagree with, message the mods. It is
usually a human, and the answer is usually "post it differently."
