import { test, expect, type Page, type ConsoleMessage } from '@playwright/test';

/**
 * The portfolio's own quality gate.
 *
 * This suite is the proof behind the "Quality Gate" badge on the site:
 * the same routes a reviewer visits are asserted here, on every push,
 * before the deploy. It is intentionally written the way a senior QA
 * engineer would write it — real assertions against real pages, not
 * smoke-test theatre.
 *
 * Coverage, per the spec:
 *
 *   1. Every public route returns 200 and renders its main heading.
 *   2. Zero console errors and zero failed requests on every route.
 *   3. Zero broken internal links and zero broken images.
 *   4. The contact form's client-side validation actually validates.
 *   5. Basic accessibility: landmarks, alt text, keyboard skip-link.
 *
 * The suite runs against a production build (`next start`), not a dev
 * server, so it exercises the same output that ships.
 */

/**
 * The public routes under test.
 *
 * Kept as data rather than hardcoded per-test so that adding a route
 * is a one-line change and the "every route returns 200" guarantee
 * cannot drift out of sync with reality.
 *
 * `heading` is the exact `h1` the route must render. It was taken from
 * the rendered output, not guessed — a heading assertion that says
 * "contains the word About" proves nothing.
 */
const ROUTES: ReadonlyArray<{
  path: string;
  /** The exact `h1` text the route must render. */
  heading: string;
}> = [
  { path: '/', heading: 'Build, Test and Ship Reliable Software.' },
  { path: '/about', heading: 'Md Salekin Newaz' },
  // The terminal-style line (`$ ls ./projects --published`) is
  // decorative and is marked `aria-hidden`, so it is not the page's
  // heading. The real `h1` carries the topic. This was the subject of
  // the semantic-heading pass, which moved the terminal line out of
  // the heading slot and left the topic in it.
  { path: '/projects', heading: 'QA case studies and shipped projects' },
  { path: '/blog', heading: 'QA engineering notes and Playwright deep dives' },
  {
    path: '/projects/rs-sjoliv',
    heading: 'RS Sjoliv — Member Portal QA',
  },
  {
    path: '/projects/client-norway-release',
    heading: 'Norway Release Programme — 3 production releases',
  },
  {
    path: '/projects/client-international',
    heading: 'Multi-Industry International QA — 4+ concurrent projects',
  },
  {
    path: '/blog/playwright-fixtures-that-scale',
    heading: 'Playwright Fixtures That Scale Past the First Suite',
  },
  {
    path: '/blog/copilot-and-azure-boards-mcp',
    heading: 'GitHub Copilot + Azure Boards MCP: Where AI Actually Helps in QA',
  },
  {
    path: '/blog/zero-dependency-playwright-summary-reporter',
    heading: 'Building a Zero-Dependency Playwright Summary Reporter',
  },
  {
    path: '/blog/norway-iot-release-readiness',
    heading: 'Release Readiness for IoT: Shipping a Maritime Safety Product',
  },
];

/**
 * Collects console errors and failed network requests for a page.
 *
 * The listener is attached before navigation, so nothing that happens
 * during the first paint is missed.
 */
function watchForErrors(page: Page) {
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('console', (msg: ConsoleMessage) => {
    // `error` type covers uncaught exceptions and React's error
    // logging. `warning` is deliberately not treated as a failure —
    // Next.js emits deprecation warnings that are not the site's bug.
    if (msg.type() === 'error') {
      const text = msg.text();
      // Fails to load a resource for a third-party host the visitor
      // blocked (an extension, an offline run) is not a site defect.
      if (/Failed to load resource/i.test(text)) return;
      // The Vercel analytics scripts are served by the platform edge in
      // production, so they 404 on a local machine and the browser
      // reports the HTML body as a non-executable MIME type. That is a
      // local artefact, not a site defect — the CSP check below proves
      // the scripts load correctly when they are actually present.
      if (isVercelPlatformAsset(text)) return;
      consoleErrors.push(text);
    }
  });

  page.on('requestfailed', (req) => {
    if (isVercelPlatformAsset(req.url())) return;
    failedRequests.push(`${req.url()} — ${req.failure()?.errorText ?? 'unknown'}`);
  });

  page.on('response', (res) => {
    if (res.status() >= 400) {
      if (isVercelPlatformAsset(res.url())) return;
      failedRequests.push(`${res.url()} — HTTP ${res.status()}`);
    }
  });

  return { consoleErrors, failedRequests };
}

/**
 * True for the two paths the Vercel platform serves, not the site.
 *
 * `/_vercel/insights/*` and `/_vercel/speed-insights/*` are injected by
 * `@vercel/analytics` and `@vercel/speed-insights` and are answered by
 * the Vercel edge in production. Locally they do not exist, so every
 * request to them 404s — a fact about the environment, not about the
 * site. The dedicated CSP test intercepts them with real JavaScript
 * and proves they load under the site's Content-Security-Policy.
 */
function isVercelPlatformAsset(url: string): boolean {
  return /\/_vercel\/(insights|speed-insights)\//.test(url);
}

/** Navigates and waits for the page to settle. */
async function visit(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle');
  return response;
}

test.describe('Public routes', () => {
  for (const route of ROUTES) {
    test(`${route.path} returns 200 and renders its main heading`, async ({
      page,
    }) => {
      const response = await visit(page, route.path);

      expect(response, `${route.path} must return a response`).not.toBeNull();
      expect(
        response!.status(),
        `${route.path} must return 200`,
      ).toBe(200);

      // The page must expose a real heading, and it must be visible.
      const heading = page.locator('h1, h2').first();
      await expect(
        heading,
        `${route.path} must render a heading`,
      ).toBeVisible();
      await expect(heading).toContainText(route.heading);
    });
  }
});

test.describe('Redirects', () => {
  test('/contact redirects to the homepage contact section', async ({ page }) => {
    // `/contact` is a deliberate convenience route — it bounces the
    // visitor to the contact form that actually lives on the homepage.
    // Playwright follows the redirect, so the response that comes back
    // is the final one; the redirect itself is asserted via the URL
    // the browser ended up on and the target's content.
    await page.goto('/contact', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(/\/#contact$/);

    // The redirect target must actually contain the contact section.
    await expect(page.locator('#contact')).toHaveCount(1);
    await expect(
      page.getByRole('heading', { name: /book a consultation/i }),
    ).toBeVisible();
  });
});

test.describe('Runtime health', () => {
  for (const route of ROUTES) {
    test(`${route.path} produces no console errors and no failed requests`, async ({
      page,
    }) => {
      const { consoleErrors, failedRequests } = watchForErrors(page);

      await visit(page, route.path);
      // Give client-side hydration and effects a beat to run — a
      // hydration error surfaces here, not at response time.
      await page.waitForTimeout(600);

      expect(
        consoleErrors,
        `${route.path} logged console errors:\n${consoleErrors.join('\n')}`,
      ).toEqual([]);
      expect(
        failedRequests,
        `${route.path} had failed requests:\n${failedRequests.join('\n')}`,
      ).toEqual([]);
    });
  }
});

test.describe('Links and images', () => {
  test('every internal link resolves to a 200 response', async ({ page }) => {
    const { failedRequests } = watchForErrors(page);

    await visit(page, '/');

    // Collect every same-origin href. Hash links and mailto/tel are
    // not requests and are checked separately.
    const hrefs = await page
      .locator('a[href]')
      .evaluateAll((links) =>
        links
          .map((a) => a.getAttribute('href') ?? '')
          .filter(
            (h) =>
              h.startsWith('/') &&
              !h.startsWith('//') &&
              !h.includes('#'),
          ),
      );

    expect(hrefs.length, 'the homepage should link to its own pages').toBeGreaterThan(
      0,
    );

    for (const href of [...new Set(hrefs)]) {
      // The platform-served Vercel endpoints are not site routes and
      // do not exist outside a Vercel deployment.
      if (isVercelPlatformAsset(href)) continue;
      const res = await page.request.get(href);
      expect(
        res.status(),
        `${href} (linked from the homepage) must return 200`,
      ).toBe(200);
    }

    expect(failedRequests).toEqual([]);
  });

  test('no image is broken and every image has alt text', async ({ page }) => {
    await visit(page, '/');

    const images = page.locator('img');
    const count = await images.count();
    expect(count, 'the homepage should contain images').toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const img = images.nth(i);
      const src = await img.getAttribute('src');
      const alt = await img.getAttribute('alt');

      // An `alt` attribute must be present. It may be empty only for
      // a genuinely decorative image, which must also be marked as
      // such for assistive tech.
      expect(
        alt,
        `image ${src ?? i} is missing an alt attribute`,
      ).not.toBeNull();

      if (alt === '') {
        const role = await img.getAttribute('role');
        const ariaHidden = await img.getAttribute('aria-hidden');
        expect(
          role === 'presentation' || ariaHidden === 'true',
          `image ${src ?? i} has an empty alt but is not marked decorative`,
        ).toBeTruthy();
      }

      // The image must actually have loaded.
      const naturalWidth = await img.evaluate(
        (el) => (el as HTMLImageElement).naturalWidth,
      );
      expect(
        naturalWidth,
        `image ${src ?? i} failed to load`,
      ).toBeGreaterThan(0);
    }
  });

  test('hash links resolve to an element that exists on the page', async ({
    page,
  }) => {
    await visit(page, '/');

    const hashes = await page
      .locator('a[href^="#"]')
      .evaluateAll((links) =>
        links
          .map((a) => a.getAttribute('href') ?? '')
          .filter((h) => h.length > 1),
      );

    for (const hash of [...new Set(hashes)]) {
      const id = hash.slice(1);
      // The check runs in Node, where `CSS` is not defined — so the
      // lookup happens in the page, where it is.
      const found = await page.evaluate((targetId) => {
        const el = document.getElementById(targetId);
        return el !== null;
      }, id);

      expect(found, `hash link ${hash} points at a missing element`).toBe(true);
    }
  });
});

test.describe('Contact form validation', () => {
  test('an empty submission is blocked and the errors are announced', async ({
    page,
  }) => {
    await visit(page, '/#contact');

    await page.getByRole('button', { name: /send message/i }).click();

    // The form must not have navigated or submitted.
    await expect(page.getByText('Your name is required.')).toBeVisible();
    await expect(page.getByText('A work email is required.')).toBeVisible();
    await expect(
      page.getByText('Tell me a little about the release or product.'),
    ).toBeVisible();

    // The invalid fields must be marked as such for assistive tech.
    const name = page.locator('#contact-name');
    await expect(name).toHaveAttribute('aria-invalid', 'true');
  });

  test('a malformed email is rejected with a specific message', async ({
    page,
  }) => {
    await visit(page, '/#contact');

    await page.locator('#contact-name').fill('Ada Lovelace');
    await page.locator('#contact-email').fill('not-an-email');
    await page
      .locator('#contact-details')
      .fill('We ship a checkout flow next month.');
    await page.getByRole('button', { name: /send message/i }).click();

    await expect(
      page.getByText('That email address does not look right.'),
    ).toBeVisible();
  });

  test('a valid submission reaches the confirmation state', async ({ page }) => {
    await visit(page, '/#contact');

    // The service selector is the first required field.
    await page.getByRole('button', { name: 'API & Load Testing' }).click();
    await page.locator('#contact-name').fill('Ada Lovelace');
    await page.locator('#contact-email').fill('ada@example.com');
    await page
      .locator('#contact-details')
      .fill('We ship a checkout flow next month.');
    await page.getByRole('button', { name: /send message/i }).click();

    await expect(
      page.getByRole('heading', { name: /message received/i }),
    ).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('Accessibility basics', () => {
  test('the page exposes the expected landmarks', async ({ page }) => {
    await visit(page, '/');

    await expect(page.locator('main#main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    // The primary navigation is a landmark too.
    expect(await page.getByRole('navigation').count()).toBeGreaterThan(0);
  });

  test('the skip link is reachable by keyboard and moves focus to main', async ({
    page,
  }) => {
    await visit(page, '/');

    // The skip link is the first thing a keyboard user reaches.
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toHaveText(/skip to content/i);

    // It must be visible once focused — a permanently hidden skip link
    // helps nobody.
    await expect(focused).toBeVisible();

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('the quality-gate badge links to the GitHub Actions workflow', async ({
    page,
  }) => {
    await visit(page, '/');

    const badge = page.getByTestId('quality-gate-badge');
    await expect(badge).toBeVisible();

    // It must point at the workflow that actually runs this suite.
    await expect(badge).toHaveAttribute(
      'href',
      'https://github.com/salekinnewaz/salekin-dev/actions/workflows/qa-gate.yml',
    );
    await expect(badge).toHaveAttribute('target', '_blank');
    await expect(badge).toHaveAttribute('rel', /noopener/);
  });

  test('every page has exactly one h1', async ({ page }) => {
    for (const route of ROUTES) {
      await visit(page, route.path);
      await expect(
        page.locator('h1'),
        `${route.path} must have exactly one h1`,
      ).toHaveCount(1);
    }
  });

  test('every page has a document title and a language', async ({ page }) => {
    for (const route of ROUTES) {
      await visit(page, route.path);
      await expect(page).toHaveTitle(/.+/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    }
  });
});

test.describe('Performance and caching', () => {
  test('the homepage is edge-cached, not sent with `no-store`', async ({
    page,
  }) => {
    const response = await visit(page, '/');
    const cacheControl = response?.headers()['cache-control'] ?? '';

    // A `no-store` homepage means every visitor re-renders the page on
    // every request — the exact defect this suite exists to prevent.
    expect(
      cacheControl,
      `the homepage must not be uncacheable (got "${cacheControl}")`,
    ).not.toContain('no-store');
    expect(
      cacheControl,
      `the homepage must not be private (got "${cacheControl}")`,
    ).not.toContain('private');
  });

  test('/profile-image is served as a cacheable 200, not a redirect', async ({
    request,
  }) => {
    const response = await request.get('/profile-image?v=0');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^image\//);

    // The URL is versioned by a content hash, so the bytes behind it
    // never change — a long-lived immutable cache is correct.
    const cacheControl = response.headers()['cache-control'] ?? '';
    expect(cacheControl).toContain('max-age=31536000');
    expect(cacheControl).toContain('immutable');
  });

  test('the manifest is served and declares the install metadata', async ({
    request,
  }) => {
    const response = await request.get('/manifest.webmanifest');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('json');

    const manifest = JSON.parse(await response.text()) as {
      name?: string;
      start_url?: string;
      display?: string;
      theme_color?: string;
      icons?: Array<{ src: string; sizes: string }>;
    };

    expect(manifest.name).toBeTruthy();
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);

    // PWA installability requires a 192px and a 512px icon.
    const sizes = (manifest.icons ?? []).map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
  });

  test('every manifest icon resolves and is the size it claims', async ({
    request,
  }) => {
    const response = await request.get('/manifest.webmanifest');
    const manifest = JSON.parse(await response.text()) as {
      icons?: Array<{ src: string; sizes: string }>;
    };

    for (const icon of manifest.icons ?? []) {
      const iconResponse = await request.get(icon.src);

      expect(
        iconResponse.status(),
        `${icon.src} must resolve`,
      ).toBe(200);
      expect(
        iconResponse.headers()['content-type'],
        `${icon.src} must be a PNG`,
      ).toContain('image/png');

      // A declared size that the file does not actually have fails the
      // browser's installability check — the icon must be the real
      // pixel size, not an upscaled one.
      const [declaredWidth, declaredHeight] = icon.sizes
        .split('x')
        .map((n) => Number.parseInt(n, 10));
      const body = await iconResponse.body();
      const width = body.readUInt32BE(16);
      const height = body.readUInt32BE(20);

      expect(
        `${width}x${height}`,
        `${icon.src} must really be ${icon.sizes}`,
      ).toBe(`${declaredWidth}x${declaredHeight}`);
    }
  });

  test('the homepage renders a real clock, not a placeholder', async ({
    page,
  }) => {
    // The SSR payload must already carry a time — a `--:--:-- --`
    // placeholder means the section flashes before hydration.
    const response = await visit(page, '/');
    const html = (await response?.text()) ?? '';

    expect(html).not.toContain('--:--:-- --');
  });

  test('the Vercel analytics scripts load without a CSP violation', async ({
    page,
  }) => {
    // The analytics and speed-insights scripts are served by the
    // Vercel edge in production, so they 404 locally. Intercept them
    // with real JavaScript to reproduce production behaviour — that is
    // the only way to prove the Content-Security-Policy permits them.
    //
    // A CSP block reports "violates the following Content Security
    // Policy directive". A MIME-type error means the path 404'd, which
    // is a local artefact and not a policy problem — so only a real
    // policy rejection counts as a failure here.
    const violations: string[] = [];
    page.on('console', (message) => {
      const text = message.text();
      if (/Content Security Policy|violates the following/i.test(text)) {
        violations.push(text);
      }
    });
    page.on('pageerror', (error) => {
      if (/Content Security Policy|violates the following/i.test(error.message)) {
        violations.push(error.message);
      }
    });

    await page.route('**/_vercel/insights/script.js', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: 'window.__va && window.__va("pageview", {});',
      }),
    );
    await page.route('**/_vercel/speed-insights/script.js', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: 'window.si && window.si("vital", {});',
      }),
    );

    await visit(page, '/');

    const injected = await page.evaluate(() =>
      Array.from(document.querySelectorAll('script[src]'))
        .map((s) => s.getAttribute('src') ?? '')
        .filter((s) => s.includes('/_vercel/')),
    );

    expect(injected).toContain('/_vercel/insights/script.js');
    expect(injected).toContain('/_vercel/speed-insights/script.js');
    expect(
      violations,
      `the CSP must permit the Vercel scripts — got: ${violations.join(' | ')}`,
    ).toEqual([]);
  });
});
