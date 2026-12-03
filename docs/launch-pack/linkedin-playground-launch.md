# LinkedIn Post — Reporter Playground Launch

The portfolio's home page has an interactive playground: pick a CI scenario,
toggle what the reporter includes, and see the exact Markdown it writes to
`GITHUB_STEP_SUMMARY`. This post is the launch announcement for it.

**Channel:** LinkedIn personal feed
**Format:** single post, 8 lines (see the character count below)
**Link:** https://salekin-dev.vercel.app

---

## The post

```
I built a Playwright reporter with zero runtime dependencies — and a playground so you can try it before installing anything.

Pick a CI scenario, toggle what the summary includes, and see the exact Markdown it writes to GITHUB_STEP_SUMMARY: health bar, KPI table, Mermaid pie chart, classified failures, a copy-ready re-run command, and an AI debugging prompt.

Playwright Summary Reporter — v2.1.1, MIT, Node 18+, no dependencies to audit.

Try it in the playground: https://salekin-dev.vercel.app
```

*8 lines. 578 characters. Comfortably inside LinkedIn's 3,000-character post
limit, and it truncates at roughly 210 characters in the feed — the first line
carries the hook, so the fold lands well.*

---

## Why the line breaks are where they are

LinkedIn collapses a single block of text into one paragraph with a "…see
more" cut after roughly 210 characters. Forcing the line breaks means each
line is a deliberate beat rather than a wrap point, so the cut lands wherever
the reading is best:

| Line | Job |
| --- | --- |
| 1 | The hook — a zero-dependency reporter, and you can try it before installing. |
| 2 | Blank, so the post opens with air instead of a wall. |
| 3 | What the playground actually does. This is the line that earns the click. |
| 4 | The concrete feature list. This is what stops the scroll. |
| 5 | The facts, so nobody has to click to find the version or the licence. |
| 6 | Blank. |
| 7 | The link and the call to action. |

---

## Before you post

The screenshot is already taken — it is in `assets/` next to this file. Two
variants are there, because the two argue different things:

| File | What it shows | When to use it |
| --- | --- | --- |
| `assets/playground-failure-classification.png` | The "API 500 Regression" scenario: failed counts per browser, and the failed specs with their errors | **Default.** An all-passing table is what any reporter produces; the failure case is where the classification and the error detail show up, which is the thing worth a click. |
| `assets/playground-rendered-summary.png` | The "All Green" scenario: per-browser pass counts and durations | If the post should read as reassurance rather than as a debugging tool. |
| `assets/playground-in-page-context.png` | The playground as it sits in the page, with the navigation bar above it | If the post should show that this is a real page on a real site rather than a detached screenshot. |

The first two are captured on the "Rendered PR Summary" tab at 2x device
pixel ratio, with the panel cropped to the playground. The third is a
viewport shot at the same ratio, showing the playground in its section.

- [x] Open https://salekin-dev.vercel.app in a private window and confirm the playground renders and the three scenario presets switch
- [x] Toggle each of the three switches and confirm the Markdown updates
- [x] Confirm the page loads with the tab selected to "Rendered PR Summary" so the screenshot is the rendered table, not raw Markdown
- [x] Take a screenshot of the playground panel for the post image — the rendered table is the whole argument
- [ ] Optionally append the npm link to line 7: `Try it in the playground: https://salekin-dev.vercel.app · npm: https://www.npmjs.com/package/playwright-summary-reporter`
- [x] Check the link preview card renders the site's OG image rather than a blank box
- [ ] Post between 08:00 and 10:00 in the audience's timezone (Bangladesh and Norway overlap at 09:00–11:00 local Dhaka time)

**Verified 2026-12-03 against the live site.** All three presets switch
(`aria-pressed` moves correctly). All three toggles change the rendered
output. The OG image resolves — HTTP 200, 370 KB, with an OG title and
description set.

One quirk worth knowing, because it looks like a bug and is not: the
"Show AI Debug Prompt" toggle does nothing on the **All Green** scenario.
That preset has no `aiDebugPrompt` in its data — there is no failure to
prompt about — so the toggle has nothing to reveal. On the two failing
presets it works, and the rendered summary grows from 497 to 1,476
characters when it is on.

---

## Follow-up post, one week later

The launch post is a product announcement. The follow-up is the engineering
note behind it, which is the thing that actually gets shared in the feed.
Post it as a separate post, not an edit.

```
The unglamorous part of a Playwright reporter: what happens when a test retries.

My reporter counts retries once, using the test's final outcome — so Total === Passed + Failed + Flaky + Skipped always holds. I got that wrong twice before the totals reconciled.

The write-up: https://salekin-dev.vercel.app/blog/zero-dependency-playwright-summary-reporter
```

---

## Notes on what is deliberately absent

- **No "excited to share."** The audience for this post is other engineers, and
  announcement filler costs the first line. The hook is the zero-dependency
  constraint, because that is the thing that differentiates it.
- **No emoji.** The product's own UI uses them heavily; the post does not need
  to compete with it.
- **No "DM me for more."** Every version of that sentence converts a click into
  a private message, which is strictly worse than a click for this site. The
  whole point is that the portfolio is the landing page.
- **No claim of a specific user count.** 719 monthly npm downloads is not a
  number worth putting in a launch post, and a bigger-sounding one would be a
  lie. The features are the argument.
