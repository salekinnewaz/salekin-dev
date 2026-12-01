import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

/**
 * `/contact` is a redirect to the homepage's `#contact` section.
 *
 * The contact form lives on the home page — it is the last module of
 * the one-page layout, not a separate route. This stub exists so that
 * a shared link to `/contact` still lands the reader on the form
 * rather than 404ing.
 *
 * It must not be indexed. The rendered page is an empty shell: the
 * real content is at `/#contact`. A crawler that indexed `/contact`
 * would have nothing to index but the site's own home page, which is
 * a duplicate-content signal and splits the home page's crawl equity
 * across two URLs.
 *
 * `noindex, follow` — do not index this URL, but do follow the
 * redirect. The redirect is a client-side `redirect()` call, so a
 * crawler that executes JavaScript reaches the form; one that does
 * not still sees the instruction not to index the stub.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function ContactPage() {
  redirect('/#contact');
}
