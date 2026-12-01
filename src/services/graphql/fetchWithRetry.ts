import type { Fetch } from './client';

const RETRY_STATUS_CODES = [429, 500, 502, 503, 504];

type RetryOptions = {
    fetch?: Fetch;
    retries?: number;
    baseDelay?: number;
    maxDelay?: number;
};

/**
 * Creates a fetch that retries rate-limited (429), failing (5xx) and network-errored requests
 * with exponential backoff (1s, 2s, 4s, 8s, 16s by default) and jitter, so concurrent renders
 * hitting the same limit don't retry in lockstep. A `Retry-After` header (in seconds) can
 * extend the delay, up to `maxDelay`. Returns the last response once retries are exhausted.
 * Retries are silent; an error is logged only once retries are exhausted.
 *
 * Retries happen inside fetch, so they cover every request made by the GraphQL client.
 */
export function createFetchWithRetry({
    fetch: baseFetch = (url, init) => fetch(url, init),
    retries = 5,
    baseDelay = 1000,
    maxDelay = 16000,
}: RetryOptions = {}): Fetch {
    const delay = (attempt: number, response?: Response) => {
        const backoff = Math.min(baseDelay * 2 ** attempt, maxDelay) * (0.5 + Math.random() / 2);
        const retryAfter = Number(response?.headers.get('retry-after')) * 1000 || 0;
        return Math.min(Math.max(backoff, retryAfter), maxDelay);
    };
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    return async (url, init) => {
        for (let attempt = 0; ; attempt++) {
            let response: Response;
            try {
                response = await baseFetch(url, init);
            } catch (error) {
                if (init?.signal?.aborted) {
                    throw error;
                }
                if (attempt >= retries) {
                    console.error(
                        `[GraphQL] Request failed after ${retries} retries:`,
                        error instanceof Error ? error.message : error
                    );
                    throw error;
                }
                await sleep(delay(attempt));
                continue;
            }
            if (!RETRY_STATUS_CODES.includes(response.status)) {
                return response;
            }
            if (attempt >= retries) {
                console.error(`[GraphQL] HTTP ${response.status} after ${retries} retries`);
                return response;
            }
            const ms = delay(attempt, response);
            await response.body?.cancel();
            await sleep(ms);
        }
    };
}
