# Off-Site SEO Syndication Pack

Ready-to-publish copy for distributing the portfolio's content to off-site
properties that carry their own ranking weight: dev.to, GitHub, LinkedIn and
npm.

Every file here points back at `https://salekin-dev.vercel.app`. The point of
the pack is that each property becomes a citation source for the domain, and
the anchor text carries the same keywords everywhere so the signals agree.

## Files

| File | Paste into | Notes |
| --- | --- | --- |
| `devto-playwright-summary-reporter.md` | dev.to | **Live** — article 5074826. |
| `devto-zero-dependency-playwright-summary-reporter.md` | dev.to | **Live** — article 5165191. |
| `devto-playwright-fixtures-that-scale.md` | dev.to | **Live** — article 5165190. |
| `devto-copilot-and-azure-boards-mcp.md` | dev.to | **Live** — article 5165188. |
| `devto-norway-iot-release-readiness.md` | dev.to | **Live** — article 5165189. |
| `github-profile-readme.md` | GitHub profile README | **Live** — applied to `github.com/salekinnewaz`. |
| `linkedin-seo-copy.md` | LinkedIn profile | Headline, About, Featured links, keyword table. Not yet applied. |
| `npm-package-snippet.json` | `playwright-summary-reporter` repo | `homepage`, `author`, `keywords` fields. Committed in v2.1.2; live once v2.1.2 publishes. |

The `devto-*.md` files keep `published: false` in their frontmatter on
purpose. The publisher's `--publish` flag is what puts an article live; the
frontmatter stays `false` so that re-running the publisher never
unpublishes an article by accident. To see the current state of each
article, query dev.to — the file on disk is the source, not the record of
what is live.

**How to check whether an article is live.** The unauthenticated dev.to API
does not include a `published` field in its response, so a script that
tests `article.published` reads `undefined` and wrongly concludes the
article is a draft. Check `published_at` instead, or check that the public
URL returns 200 — dev.to serves drafts as 404. All five were confirmed live
on 2026-12-03 this way: `published_at` set, public URL 200, and the
`<link rel="canonical">` tag pointing at the portfolio copy.

For the launch of the reporter playground itself — the LinkedIn post, the
Reddit posts and the awesome-playwright PR entry — see
[`../launch-pack/README.md`](../launch-pack/README.md).

## Publishing the cross-posts

Two publishers read the `devto-*.md` files in this directory. Both create
drafts by default, so nothing goes live without a human reading it first.

```bash
# dev.to
DEVTO_API_KEY=xxx npm run publish:devto

# Hashnode
HASHNODE_API_KEY=xxx HASHNODE_PUBLICATION_ID=yyy npm run publish:hashnode
```

Both accept `--publish` to go live immediately and `--dry-run` to see what
would happen without writing anything.

Hashnote's GraphQL API is served from `https://gql-beta.hashnode.com` — the
older `gql.hashnode.com` no longer answers GraphQL at all. Every write
mutation is gated on the publication having an active Pro plan; on a free
publication the API returns `FORBIDDEN` with "Publication does not have an
active Pro plan", and no amount of retrying changes that. The publisher
reports it as such.

Both publishers set the canonical URL on every post to the portfolio copy,
never to the off-site copy. A self-referential canonical tells search
engines that the syndicated version is the original, and the portfolio copy
becomes the duplicate.

## dev.to frontmatter

Each dev.to file carries the frontmatter dev.to expects, plus two fields it
ignores but that matter for the canonical link:

```yaml
title: "..."
description: "..."
tags: playwright, testing, ci-cd, typescript
published: false
canonical_url: https://salekin-dev.vercel.app/blog/<slug>
```

`canonical_url` is what dev.to renders as the `<link rel="canonical">` tag. It
tells search engines the original is the site's copy, so the dev.to post
indexes without cannibalising the site's own ranking.

**Set `published: false` until you have read the file.** dev.to will publish
immediately if `published: true` is set when the draft is created.

## Publishing order

1. **dev.to — done.** All five cross-posts are live, each with a
   `canonical_url` pointing at the portfolio copy.
2. **GitHub profile README — done.** One edit to the profile README, so it is
   independently reachable — it is not a separate post.
3. **LinkedIn — next.** The Featured links can point at the blog index or the
   individual posts. Point at the index first, then rotate to the individual
   posts over the following weeks. See `linkedin-seo-copy.md`.
4. **npm — blocked on one registration.** The v2.1.2 bump carries the
   `homepage` and `keywords` changes, and the CI workflow that publishes it
   is now correct and verified — a live run confirms npm performs the OIDC
   exchange and that npm rejects it with *"package not found"*, which is
   npm's wording for "no Trusted Publisher matches this". All that is
   left is registering the Trusted Publisher on npmjs.com, which needs a
   logged-in browser session. See the launch
   pack and the repo's publish workflow.

## After publishing

The site's own sitemap does not list the off-site copies, and should not —
`sitemap.xml` is for canonical URLs the site owns. But the off-site copies
should be discoverable from the site. Now that the dev.to posts are live,
add them to the blog article's author block or a "Further reading" section
so the link is reciprocal.

Re-run `npm run verify:seo` after any change to the site itself. The
off-site copies are outside its scope, but a broken link from one of them
back to the portfolio is not — that is what the `canonical_url` and the
author bio footer are for.
