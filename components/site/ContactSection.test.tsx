// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { ContactSection } from './ContactSection';

/**
 * The Dhaka clock's first paint.
 *
 * The clock used to render the literal `--:--:-- --` on the server and
 * only fill in the real time after the client hydrated — a visible
 * placeholder flash on the section that promises "live".
 *
 * The fix: the server passes its render time in as `initialNow`, so the
 * server-rendered HTML already carries a real clock.
 *
 * The SSR contract is asserted with `renderToString` — that is the
 * markup the browser paints first, and effects do not run there. The
 * client-side tests then cover the tick behaviour that takes over
 * after hydration.
 */

/** A fixed instant: 2026-12-01T16:20:45Z → 10:20:45 PM in Dhaka (UTC+6). */
const INITIAL_NOW = '2026-12-01T16:20:45.000Z';

beforeEach(() => {
  // Fake timers, with the system clock pinned to the same instant the
  // server would have used, so the seeded and hydrated values agree.
  vi.useFakeTimers();
  vi.setSystemTime(new Date(INITIAL_NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ContactSection — clock, server-rendered markup', () => {
  it('renders a real time in the SSR payload when given `initialNow`', () => {
    const html = renderToString(<ContactSection initialNow={INITIAL_NOW} />);

    expect(html).toContain('10:20:45');
    expect(html).not.toContain('--:--:-- --');
  });

  it('renders the Dhaka date in the SSR payload', () => {
    const html = renderToString(<ContactSection initialNow={INITIAL_NOW} />);

    expect(html).toContain('Dec 01, 2026');
    expect(html).not.toContain('Local time');
  });

  it('falls back to the placeholder when `initialNow` is absent', () => {
    const html = renderToString(<ContactSection />);

    expect(html).toContain('--:--:-- --');
    expect(html).toContain('Local time');
  });

  it('falls back to the placeholder when `initialNow` is not a valid date', () => {
    const html = renderToString(<ContactSection initialNow="not-a-date" />);

    expect(html).toContain('--:--:-- --');
  });
});

describe('ContactSection — clock, after hydration', () => {
  it('shows a live time once the client has mounted', () => {
    render(<ContactSection initialNow={INITIAL_NOW} />);

    expect(screen.getByText(/10:20:45/)).toBeInTheDocument();
    expect(screen.queryByText('--:--:-- --')).not.toBeInTheDocument();
  });

  it('adopts the browser clock on mount, so a cached page is not stale', () => {
    render(<ContactSection initialNow={INITIAL_NOW} />);

    // The page may have sat in the edge cache for a while — the client
    // must take over with the browser's own clock rather than keep
    // showing the server's render time.
    act(() => {
      vi.setSystemTime(new Date('2026-12-01T16:21:45.000Z'));
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText(/10:21:/)).toBeInTheDocument();
    expect(screen.queryByText(/10:20:/)).not.toBeInTheDocument();
  });

  it('advances the clock once a second', () => {
    render(<ContactSection initialNow={INITIAL_NOW} />);

    expect(screen.getByText(/10:20:45/)).toBeInTheDocument();

    act(() => {
      vi.setSystemTime(new Date('2026-12-01T16:21:45.000Z'));
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText(/10:21:/)).toBeInTheDocument();
    expect(screen.queryByText(/10:20:/)).not.toBeInTheDocument();
  });
});
