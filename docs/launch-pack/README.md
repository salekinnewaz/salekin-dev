# Launch Pack

Ready-to-publish copy for the off-site launch of the reporter playground and
the `playwright-summary-reporter` package.

Every file here points back at `https://salekin-dev.vercel.app`. Nothing in
this directory has been posted — each one needs a human to paste it.

## Files

| File | Channel | Status |
| --- | --- | --- |
| `linkedin-playground-launch.md` | LinkedIn | 8-line launch post + a one-week-later follow-up |
| `reddit-playwright-post.md` | r/Playwright, r/QualityAssurance | Two separate posts, two different angles |
| `awesome-playwright-pr-entry.md` | GitHub | **PR #305 is already open** — this is the entry it contains, an audit against the maintainers' own review criteria, and how to amend it |

## Before anything goes out

Three things are true of this pack:

1. **The playground screenshot is done.** It is in
   [`assets/`](assets/) — two variants, because the failing scenario argues
   the feature better than the passing one. `linkedin-playground-launch.md`
   says which to use.
2. **The Reddit posts need the subreddits' rules read first.** Reddit blocks
   anonymous requests from this environment, so the rule pages could not be
   verified while writing. Both files open with the specific rules to check.
3. **The awesome-playwright PR already exists** and is waiting on a maintainer
   to approve its CI run. Do not open a second one — see the file. A follow-up
   comment was left on 2026-12-02; do not add another until there is a reply.

## Facts used across all three

Every number in this pack was measured, not estimated:

| Fact | Value | Source |
| --- | --- | --- |
| Package version | 2.1.2 | npm registry |
| Licence | MIT | npm registry |
| Runtime dependencies | none | npm registry — `dependencies` absent |
| Peer dependency | `@playwright/test >=1.40.0` | npm registry |
| Packed size | 27,786 bytes (~27 KB) | tarball download |
| Monthly npm downloads | 727 | npm downloads API, 2026-11-03 to 2026-12-02 |
| Weekly npm downloads | 80 | npm downloads API, week of 2026-11-26 |
| Node requirement | 18+ | package README |

The one number deliberately **not** used: any claim about user count or
adoption. 727 monthly downloads is not a figure worth putting in a launch
post, and inflating it would be a lie.

## Publishing order

1. **LinkedIn first.** It has the shortest shelf life and the widest
   audience, and it warms the link before the Reddit posts go out.
2. **Reddit second, on different days.** Two subreddits, two angles,
   a day or two apart. Same week looks like a campaign.
3. **The GitHub PR needs no action** beyond optionally leaving a comment.
   It has been open since 2026-11-20; the only thing blocking it is a
   maintainer clicking "Approve and run workflows".

## npm v2.1.2 — live

**v2.1.2 is published.** It went out on 2026-12-03 through npm Trusted
Publishing (OIDC), with a signed provenance statement. The Trusted
Publisher is registered on npmjs.com and npm reports it as **Valid**:

```
salekinnewaz/playwright-summary-reporter
publish.yml
Permissions: npm publish, npm stage publish
```

Two names are easy to confuse here. The **npm account** is
`md-salekin-newaz`; the **GitHub owner** entered in the trusted publisher
form is `salekinnewaz`. The form asks for the GitHub owner, so entering
the npm name produces a publisher that never matches an OIDC claim.

The publish workflow is now also dispatchable by hand:

```bash
cd ../playwright-summary-reporter
gh workflow run publish.yml --ref main
```

Use that to retry a publish — do not re-push an existing tag, because a
tag push only fires the workflow when the tag *changes*.

## Sessions needed for LinkedIn and Reddit

Both copies in this pack are ready, and neither can be posted without a
logged-in session on that platform:

- **LinkedIn** — the browser profile on this machine has a `li_at`
  cookie, but it has been revoked server-side: LinkedIn answers with
  `set-cookie: li_at=delete me` and bounces to the login page. A fresh
  `npm login`-style sign-in is needed.
- **Reddit** — there is no session at all, only a logged-out device id.
  Reddit also serves its rule pages as `403` to anything that is not a
  logged-in browser, so the rules in `reddit-playwright-post.md` have
  never been verified. Read them before posting.

## After publishing

- Re-run `npm run verify:seo` if the site changes.
- Re-run `npm run verify:launch-links` after editing this pack — it checks
  every URL in both packs, so a broken link is caught here rather than in
  public.
- The off-site copies should point back at the canonical post. Every link in
  this pack points at `https://salekin-dev.vercel.app` rather than a
  subdirectory, so the canonical is unambiguous.
- If the posts get traction, the highest-value follow-up is a reply in the
  comments with a technical detail — not a second promotional post.
