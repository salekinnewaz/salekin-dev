// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReporterPlayground } from './ReporterPlayground';

/**
 * The playground's interaction contract.
 *
 * The point of the playground is that the visitor can change what the
 * reporter produces and see the result. These assertions prove the
 * controls are wired to the output rather than being decorative.
 */
describe('ReporterPlayground', () => {
  it('renders the three CI presets', () => {
    render(<ReporterPlayground />);
    for (const label of [
      'All Green',
      'Flaky Mobile Safari Checkout',
      'API 500 Regression',
    ]) {
      expect(
        screen.getByRole('button', { name: label }),
      ).toBeInTheDocument();
    }
  });

  it('renders the three toggles', () => {
    render(<ReporterPlayground />);
    for (const label of [
      'Show AI Debug Prompt',
      'Group by Browser',
      'Include Slowest Specs',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it('switches scenarios and shows the matching failure detail', async () => {
    const user = userEvent.setup();
    render(<ReporterPlayground />);

    // The default scenario passes — no failed specs listed.
    expect(screen.queryByText('Failed specs')).toBeNull();

    await user.click(
      screen.getByRole('button', { name: 'Flaky Mobile Safari Checkout' }),
    );

    expect(screen.getByText('Failed specs')).toBeInTheDocument();
    expect(
      screen.getByText(/tests\/checkout\.spec\.ts › completes a booking/),
    ).toBeInTheDocument();
  });

  it('toggles the slowest specs on and off', async () => {
    const user = userEvent.setup();
    render(<ReporterPlayground />);

    expect(screen.queryByText('Slowest specs')).toBeNull();

    await user.click(screen.getByLabelText('Include Slowest Specs'));

    expect(screen.getByText('Slowest specs')).toBeInTheDocument();
    expect(screen.getByText(/telemetry \+ MOB alert/)).toBeInTheDocument();
  });

  it('toggles the AI debug prompt on', async () => {
    const user = userEvent.setup();
    render(<ReporterPlayground />);

    await user.click(
      screen.getByRole('button', { name: 'Flaky Mobile Safari Checkout' }),
    );
    await user.click(screen.getByLabelText('Show AI Debug Prompt'));

    expect(
      screen.getByText(/Hypotheses to check/),
    ).toBeInTheDocument();
  });

  it('switches to the raw tab and exposes the markdown source', async () => {
    const user = userEvent.setup();
    render(<ReporterPlayground />);

    await user.click(screen.getByRole('tab', { name: 'Raw Output' }));

    const raw = screen.getByTestId('playground-raw');
    expect(raw.textContent).toContain('### Playwright Results');
    expect(raw.textContent).toContain('| Browser | Passed |');
  });

  it('offers a copy control on the raw tab', async () => {
    const user = userEvent.setup();
    render(<ReporterPlayground />);

    await user.click(screen.getByRole('tab', { name: 'Raw Output' }));

    expect(
      screen.getByRole('button', { name: /copy the raw summary markdown/i }),
    ).toBeInTheDocument();
  });
});
