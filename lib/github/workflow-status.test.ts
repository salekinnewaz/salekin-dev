import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  getQaGateStatus,
  QA_GATE_URL,
  QA_GATE_WORKFLOW,
} from './workflow-status';

/**
 * The quality-gate badge must be honest.
 *
 * These tests pin the two behaviours that matter: a live run is
 * reported truthfully, and an unreachable API degrades to "unknown"
 * rather than to a fabricated pass.
 */
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

/** Builds a fetch stub returning the given workflow-runs payload. */
function stubRuns(payload: unknown, ok = true) {
  const spy = vi.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 404,
    json: async () => payload,
  });
  globalThis.fetch = spy as unknown as typeof fetch;
  return spy;
}

/**
 * Stubs both endpoints: the per-workflow one and the repo-wide
 * fallback, which is consulted when the first returns nothing.
 */
function stubBoth(
  workflowPayload: unknown,
  workflowOk: boolean,
  repoPayload: unknown,
  repoOk = true,
) {
  const spy = vi.fn().mockImplementation(async (url: string) => {
    if (url.includes(`/workflows/${QA_GATE_WORKFLOW}/runs`)) {
      return {
        ok: workflowOk,
        status: workflowOk ? 200 : 404,
        json: async () => workflowPayload,
      };
    }
    return {
      ok: repoOk,
      status: repoOk ? 200 : 404,
      json: async () => repoPayload,
    };
  });
  globalThis.fetch = spy as unknown as typeof fetch;
  return spy;
}

describe('getQaGateStatus', () => {
  it('reports a passing run', async () => {
    stubRuns({
      workflow_runs: [
        {
          conclusion: 'success',
          updated_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        },
      ],
    });

    const result = await getQaGateStatus();

    expect(result.live).toBe(true);
    expect(result.status?.passed).toBe(true);
    expect(result.status?.conclusion).toBe('success');
    expect(result.status?.label).toBe('Passing');
    expect(result.status?.updatedAt).toMatch(/hour/);
  });

  it('reports a failing run as failing', async () => {
    stubRuns({
      workflow_runs: [
        {
          conclusion: 'failure',
          updated_at: new Date().toISOString(),
        },
      ],
    });

    const result = await getQaGateStatus();

    expect(result.status?.passed).toBe(false);
    expect(result.status?.label).toBe('Failing');
  });

  it('degrades to unknown when the API returns a non-OK response', async () => {
    stubRuns({}, false);

    const result = await getQaGateStatus();

    expect(result.live).toBe(false);
    expect(result.status).toBeNull();
  });

  it('degrades to unknown when the fetch throws', async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error('network down')) as unknown as typeof fetch;

    const result = await getQaGateStatus();

    expect(result.live).toBe(false);
    expect(result.status).toBeNull();
  });

  it('degrades to unknown when there are no runs yet', async () => {
    stubRuns({ workflow_runs: [] });

    const result = await getQaGateStatus();

    expect(result.live).toBe(false);
    expect(result.status).toBeNull();
  });

  it('degrades to unknown when the payload is malformed', async () => {
    stubRuns({ workflow_runs: 'not-an-array' });

    const result = await getQaGateStatus();

    expect(result.status).toBeNull();
  });

  it('caches the GitHub API call for an hour', async () => {
    const spy = stubRuns({
      workflow_runs: [
        { conclusion: 'success', updated_at: new Date().toISOString() },
      ],
    });

    await getQaGateStatus();

    const init = spy.mock.calls[0]?.[1] as
      | { next?: { revalidate?: number } }
      | undefined;
    expect(init?.next?.revalidate).toBe(3600);
  });

  it('requests the workflow by its file name', async () => {
    const spy = stubRuns({ workflow_runs: [] });

    await getQaGateStatus();

    const url = String(spy.mock.calls[0]?.[0]);
    expect(url).toContain(`/actions/workflows/${QA_GATE_WORKFLOW}/runs`);
  });

  it('falls back to the repo-wide run list when the workflow endpoint 404s', async () => {
    // GitHub returns 404 until the workflow file has been committed and
    // registered. The badge must still find the runs.
    const spy = stubBoth(
      {},
      false,
      {
        workflow_runs: [
          {
            conclusion: 'success',
            updated_at: new Date().toISOString(),
            path: `.github/workflows/${QA_GATE_WORKFLOW}`,
          },
        ],
      },
    );

    const result = await getQaGateStatus();

    expect(result.live).toBe(true);
    expect(result.status?.passed).toBe(true);
    expect(spy.mock.calls.length).toBeGreaterThan(1);
  });

  it('ignores repo-wide runs belonging to other workflows', async () => {
    // The repo also runs CI and Pages builds. Those must not be
    // reported as the quality gate's result.
    stubBoth(
      {},
      false,
      {
        workflow_runs: [
          {
            conclusion: 'failure',
            updated_at: new Date().toISOString(),
            path: '.github/workflows/ci.yml',
          },
        ],
      },
    );

    const result = await getQaGateStatus();

    expect(result.status).toBeNull();
    expect(result.live).toBe(false);
  });
});

describe('QA_GATE_URL', () => {
  it('points at the workflow in the site repository', () => {
    expect(QA_GATE_URL).toBe(
      'https://github.com/salekinnewaz/salekin-dev/actions/workflows/qa-gate.yml',
    );
  });
});
