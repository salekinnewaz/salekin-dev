/**
 * The revalidation window for the site's static pages.
 *
 * Next.js 15 defaults a statically-rendered route to revalidating
 * every 3600 seconds, so a page that omits an explicit `revalidate`
 * export already behaves this way. The value is declared explicitly on
 * every static page anyway, for two reasons:
 *
 *   1. Explicit beats implicit. A reader (or a future contributor)
 *      can see the intent without knowing the framework default, and
 *      a future Next.js release that changes the default cannot
 *      silently alter this site's caching behaviour.
 *
 *   2. One number to change. The pages are cached together, so they
 *      should expire together — five separate literals would drift.
 *
 * The window is one hour because the site's content changes rarely:
 * the database-backed copy (identity, career history, case studies)
 * is edited from an admin panel, and the repository-backed copy (blog
 * posts, resume text) only changes on deploy. An hour bounds how long
 * a crawler can see a stale page after an edit, and it costs a
 * background regeneration rather than a slow first request.
 *
 * ─── Why the pages use the literal `3600` and not this constant ───
 *
 * Next.js reads route segment config (`export const revalidate = …`)
 * through a STATIC analysis of the module, not by evaluating it. An
 * imported identifier cannot be resolved that way, and the build
 * fails with:
 *
 *   Next.js can't recognize the exported `config` field in route
 *   "/blog/page": Unknown identifier "REVALIDATE_SECONDS" at
 *   "revalidate".
 *
 * So the literal is required in the route files. This module is the
 * single documented reference for what that literal means and why it
 * is what it is, and `lib/site/route-revalidate.test.ts` asserts that
 * every static page still declares it — so the literal and this
 * documentation cannot drift apart silently.
 */
export const REVALIDATE_SECONDS = 3600;
