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

- [ ] Open https://salekin-dev.vercel.app in a private window and confirm the playground renders and the three scenario presets switch
- [ ] Toggle each of the three switches and confirm the Markdown updates
- [ ] Confirm the page loads with the tab selected to "Rendered PR Summary" so the screenshot is the rendered table, not raw Markdown
- [ ] Take a screenshot of the playground panel for the post image — the rendered table is the whole argument
- [ ] Optionally append the npm link to line 7: `Try it in the playground: https://salekin-dev.vercel.app · npm: https://www.npmjs.com/package/playwright-summary-reporter`
- [ ] Check the link preview card renders the site's OG image rather than a blank box
- [ ] Post between 08:00 and 10:00 in the audience's timezone (Bangladesh and Norway overlap at 09:00–11:00 local Dhaka time)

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
- **No claim of a specific user count.** 707 monthly npm downloads is not a
  number worth putting in a launch post, and a bigger-sounding one would be a
  lie. The features are the argument.
