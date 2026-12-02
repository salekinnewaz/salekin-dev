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
| `devto-playwright-summary-reporter.md` | dev.to | Newest post. Frontmatter is `published: false` — flip it to `true` when ready. |
| `devto-zero-dependency-playwright-summary-reporter.md` | dev.to | Frontmatter is `published: false`. |
| `devto-playwright-fixtures-that-scale.md` | dev.to | Frontmatter is `published: false`. |
| `devto-copilot-and-azure-boards-mcp.md` | dev.to | Frontmatter is `published: false`. |
| `devto-norway-iot-release-readiness.md` | dev.to | Frontmatter is `published: false`. |
| `github-profile-readme.md` | GitHub profile README | For `github.com/salekinnewaz`. |
| `linkedin-seo-copy.md` | LinkedIn profile | Headline, About, Featured links, keyword table. |
| `npm-package-snippet.json` | `playwright-summary-reporter` repo | `homepage`, `author`, `keywords` fields. |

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

1. **dev.to first.** The posts reference the package and the portfolio, so
   they are the strongest internal-link sources. Publish the newest post
   first, then the others a few days apart — a burst of simultaneous posts
   looks spammy, a staggered series looks like a publication.
2. **GitHub profile README.** One edit to the profile README, so it is
   independently reachable — it is not a separate post.
3. **LinkedIn.** The Featured links can point at the blog index or the
   individual posts. Point at the index first, then rotate to the individual
   posts over the following weeks.
4. **npm.** Requires a version bump and publish, so it goes last — but it is
   the one with the longest shelf life.

## After publishing

The site's own sitemap does not list the off-site copies, and should not —
`sitemap.xml` is for canonical URLs the site owns. But the off-site copies
should be discoverable from the site. Once the dev.to posts are live, add
them to the blog article's author block or a "Further reading" section so
the link is reciprocal.

Re-run `npm run verify:seo` after any change to the site itself. The
off-site copies are outside its scope, but a broken link from one of them
back to the portfolio is not — that is what the `canonical_url` and the
author bio footer are for.
